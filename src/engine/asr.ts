// Le moteur de transcription d'Ouï-dire Tiny : TinyASR (Telegram, GPL-3.0-or-later), là où Ouï-dire a Cohere
// Transcribe. Ce module garde le nom, les types et le contrat de celui qu'il remplace (Transcriber : load,
// transcribeChunk, transcribe), dont dépendent host.ts, engine.ts, live.ts et l'app.
//
// Ces types et le découpage d'un audio long (splitAudio) sont adaptés d'Earshot (Robert Wittams, licence
// Apache-2.0), fichier src/asr.ts au commit 1fae56383b5d5eb9ac553cd78278004aaefd6445, tels qu'Ouï-dire les avait
// repris ; le reste est écrit pour TinyASR. Voir NOTICE à la racine du dépôt.
//
// TinyASR a un fichier de modèle par groupe de langues. Un seul est en mémoire à la fois, celui de la langue
// demandée ; il est remplacé quand elle change. Tous sont gardés sur l'appareil dès le premier téléchargement, pour
// que changer de langue ne demande jamais le réseau.
import { SAMPLE_RATE } from "./features.ts";
import { exclusive } from "./ortlock.ts";
import { TinyAsr } from "./tinyasr.ts";
import type { Unit } from "./tinyasr.ts";
import type { ChunkResult, ChunkTranscriber, Segment, TranscribeOptions, Word } from "./types.ts";
import { ensureStored, fetchCached, pruneStore, storeName } from "./modelstore.ts";
import type { Manifest, ProgressFn, StoreSource } from "./modelstore.ts";
export type { Manifest, ProgressFn } from "./modelstore.ts";

/** Largeur de faisceau du décodage. Sur 63 extraits reconnus tels quels puis sous neuf perturbations sans importance
 * pour l'oreille (silence en tête, gain, codec avec perte), 4 fait 4 % d'erreurs de moins que le décodage glouton
 * pour 18 % de calcul en plus, et ne laisse aucun extrait français au-dessus de 15 % de mots faux, quand le
 * décodage glouton en laisse un (mesure : docs/comparaison-moteurs.md, section « Largeur de faisceau »). */
const BEAM = 4;
/** Un audio long est reconnu par tranches de cette durée au plus : celle des blocs de l'arriéré (src/catchup.ts),
 * qui arrivent donc ici entiers. Chaque tranche est remise à TinyASR d'un coup (voir transcribe). */
const CHUNK_S = 300, SEARCH_S = 5, ENERGY_WIN = 1600;
/** Fichiers du modèle téléchargés en même temps : chacun occupe sa taille en mémoire le temps d'être vérifié. */
export const DOWNLOADS_AT_ONCE = 2;
/** Un audio qui finit moins longtemps que cela après son dernier mot a été coupé en pleine parole. */
const CUT_SECONDS = 0.75;
/** Le silence au bout duquel TinyASR, en direct, tient une phrase pour finie (vendor/tinyasr/src/file.rs). */
const TURN_SECONDS = 0.48;
/** Le retard avec lequel le modèle écrit un mot après l'avoir entendu, que TinyASR retranche des temps des mots
 * (`LAG`, vendor/tinyasr/src/text.rs). */
export const LAG_SECONDS = 0.32;
/** Un morceau fini par une pause place la suite au moins 0,44 s après la fin de son dernier mot : les 0,48 s que
 * TinyASR attend, à une trame près. En deçà de ce seuil, le morceau n'a pas fini par une pause (mesuré : 0,28 à
 * 0,32 s pour un morceau écrit jusqu'à sa limite de 20 s). */
const PAUSED_SECONDS = 0.4;

/** Le modèle d'une langue de l'app : son fichier, et le code que ce fichier donne à la langue (« zh-Hans » pour « zh »). */
export interface LanguageModel { file: string; code: string }

export interface LoadOptions {
  /** l'URL de base de l'app (le binaire du moteur est dessous, dans vendor/tinyasr/) */
  base: string;
  /** l'URL du dossier des fichiers du modèle */
  dir: string;
  /** le manifeste épinglé du modèle : chaque fichier téléchargé lui est comparé */
  manifest: Manifest;
  /** fils d'exécution demandés ; plus de 1 exige un contexte isolé (crossOriginIsolated) */
  threads: number;
  onProgress?: ProgressFn;
  /** le fichier de la détection de parole (Silero VAD), commun à toutes les langues */
  vad: string;
  /** le modèle de chaque langue de l'app */
  languages: Record<string, LanguageModel>;
  /** la langue dont le modèle est chargé d'emblée, et celle d'un appel qui n'en nomme pas */
  language: string;
}

/** Millisecondes par étape d'un morceau (et son nombre de mots). TinyASR ne sépare pas ses étapes : tout son temps
 * est dans decoder, les autres restent à zéro. */
export type ChunkTiming = { features: number; encoder: number; decoder: number; tokens: number; align?: number };

export interface ChunkOptions extends TranscribeOptions {
  /** appelé avec le texte du morceau, une fois reconnu */
  onToken?: (text: string) => void;
}

export interface TranscriberResult extends ChunkResult {
  tokens: number[];
  timing: ChunkTiming;
  alignmentError?: string | null;
}

/** Une phrase transcrite d'un audio long, temps en secondes depuis le début de l'audio. */
export interface TimedSegment extends Segment { timing: ChunkTiming }

export interface TranscribeAllOptions extends TranscribeOptions {
  /** une phrase est reconnue ; les segments sont dans l'ordre du temps. Une promesse rendue suspend la suite. */
  onSegment?: (seg: TimedSegment, segments: TimedSegment[]) => void | Promise<unknown>;
  /** les segments jusqu'ici et la phrase qui vient d'être reconnue */
  onToken?: (segments: TimedSegment[], partial: Segment) => void;
}

/** Ce que le moteur a en mémoire et ce qu'il vient de faire : pour le diagnostic et les tests. */
export interface EngineState {
  /** le binaire WebAssembly qui tourne */
  binary: string;
  threads: number;
  /** le fichier du modèle chargé, et les langues que ce fichier déclare */
  model: string | null;
  modelLanguages: string[];
  /** modèles en mémoire (un au plus), et chargements faits depuis l'ouverture */
  models: number;
  loads: number;
  /** la dernière reconnaissance : la langue demandée par l'app, et le code sous lequel TinyASR l'a reconnue */
  language: string | null;
  recognized: string | null;
  /** octets de la mémoire WebAssembly du moteur */
  memoryBytes: number;
}

/** Coupe un audio long à la fenêtre de 0,1 s la plus calme des 5 dernières secondes de chaque tranche de 300 s. */
export function splitAudio(audio: Float32Array): { start: number; audio: Float32Array }[] {
  const size = CHUNK_S * SAMPLE_RATE, search = SEARCH_S * SAMPLE_RATE;
  if (audio.length <= size) return [{ start: 0, audio }];
  const chunks: [number, number][] = [];
  let idx = 0;
  while (idx < audio.length) {
    if (idx + size >= audio.length) { chunks.push([idx, audio.length]); break; }
    const s = idx + size - search, e = idx + size;
    let split = Math.floor((s + e) / 2);
    let best = Infinity;
    for (let i = s; i < e - ENERGY_WIN; i += ENERGY_WIN) {
      let en = 0;
      for (let j = i; j < i + ENERGY_WIN; j++) en += audio[j] * audio[j];
      if (en < best) { best = en; split = i; }
    }
    chunks.push([idx, split]);
    idx = split;
  }
  return chunks.map(([a, b]) => ({ start: a, audio: audio.subarray(a, b) }));
}

/**
 * Les mots d'une phrase reconnue, décalés de `offset` secondes. TinyASR rend une unité par mot, mais une par
 * caractère dans une écriture sans espaces, chacune marquée « collée à la précédente » : elles sont réunies en un
 * mot horodaté. Le texte, lui, s'écrit en joignant les mots par une espace : il a ainsi autant de mots séparés par
 * des espaces que de mots horodatés, ce sur quoi l'app s'appuie pour le découper aux pauses (src/catchup.ts).
 *
 * Les modèles japonais et chinois écrivent leur propre point (« 。 »), que la bibliothèque ne tient pas pour une fin
 * de phrase : elle en ajoute un autre, « . » ou « ... ». Celui-là est retiré.
 */
export function wordsOf(units: Unit[], offset = 0): Word[] {
  const words: Word[] = [];
  for (const { text, start, end, join } of units) {
    const last = words.at(-1);
    if (join && last) {
      last.text += text;
      last.end = end + offset;
    } else words.push({ text, start: start + offset, end: end + offset });
  }
  const last = words.at(-1);
  if (last) last.text = last.text.replace(/([。！？])\.+$/, "$1");
  return words;
}

/** Le texte d'une suite de mots. */
export const textOf = (words: Word[]): string => words.map((word) => word.text).join(" ");

/**
 * Quand l'audio s'arrête en pleine phrase, TinyASR ferme le dernier mot : un point s'il juge la phrase finie,
 * « ... » sinon. Après une vraie pause, ces marques disent ce qu'a fait la personne. Mais l'app coupe aussi l'audio
 * en pleine parole (relectures du texte provisoire, énoncé coupé d'office à 20 s, arrêt, limite d'une tranche) :
 * la suite arrive, et ces marques seraient de trop au milieu d'une phrase.
 * - « ... » est retiré quand l'audio finit moins de CUT_SECONDS après le dernier mot.
 * - Le point est retiré quand l'audio finit moins de TURN_SECONDS après le dernier mot. En direct, la bibliothèque
 *   ne tient une phrase pour finie qu'après ce silence ; sur un audio coupé plus tôt, elle en juge sur un silence
 *   qu'elle ajoute elle-même, et pose alors un point après sept coupes sur dix faites en milieu de phrase (mesure
 *   dans docs/comparaison-moteurs.md). Les modèles chinois et japonais écrivent eux-mêmes le leur (« 。 ») sur tout
 *   audio coupé en pleine phrase : il suit la même règle. Le point reste à la fin d'un audio remis en entier
 *   (`ended`) : le moteur ne sait pas si l'appelant en a une suite.
 */
export function closeCut(words: Word[], audioSeconds: number, ended = false): void {
  const last = words.at(-1);
  if (!last) return;
  const quiet = audioSeconds - last.end;
  if (last.text.endsWith("...")) {
    if (last.text.length > 3 && quiet < CUT_SECONDS) last.text = last.text.slice(0, -3);
  } else if (!ended && quiet < TURN_SECONDS && /[^.][.。]$/.test(last.text)) last.text = last.text.slice(0, -1);
}

const endsSentence = (text: string) => /[.!?。！？]["'”’)\]]*$/.test(text.trim());
const decapitalize = (text: string) => text.replace(/^(\P{L}*)(\p{Lu})(\p{Ll})/u, (_, before: string, upper: string, lower: string) => before + upper.toLowerCase() + lower);

/** Exécute `work` sur chaque élément, `limit` à la fois au plus ; après une erreur, plus aucun n'est commencé. */
export async function pooled<T>(items: T[], limit: number, work: (item: T) => Promise<void>): Promise<void> {
  let next = 0, failed = false;
  const lane = async (): Promise<void> => {
    while (next < items.length && !failed) {
      try {
        await work(items[next++]);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
}

/** Le contenu décompressé d'un fichier .gz, en flux, et sa taille, écrite dans les quatre derniers octets du format. */
function gunzipped(gz: Uint8Array<ArrayBuffer>): { stream: ReadableStream<Uint8Array>; size: number } {
  const size = new DataView(gz.buffer, gz.byteOffset + gz.length - 4, 4).getUint32(0, true);
  let at = 0;
  // par tranches, à la demande : la mémoire ne porte jamais tout le contenu décompressé en attente
  const source = new ReadableStream<Uint8Array<ArrayBuffer>>({
    pull(controller) {
      if (at >= gz.length) controller.close();
      else controller.enqueue(gz.subarray(at, (at += 1 << 20)));
    },
  });
  return { stream: source.pipeThrough(new DecompressionStream("gzip")), size };
}

/** Rend la main à la boucle d'événements : un appel arrivé entre-temps (un énoncé du direct) passe avant la suite. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve));

/** Une reconnaissance d'audio long en cours. Elle rend la main entre deux phrases : le modèle peut changer alors. */
interface Reading {
  /** la reconnaissance ouverte dans TinyASR ; 0 quand elle a été fermée pour qu'un autre modèle soit chargé */
  file: number;
  /** où commence, dans l'audio, ce que la reconnaissance ouverte a reçu (s) */
  origin: number;
  /** jusqu'où l'audio est lu (s) : une reconnaissance fermée repart de là (voir resumePoint) */
  decoded: number;
}

/**
 * D'où une reconnaissance fermée après ce morceau doit repartir, en secondes depuis le début de l'audio qu'elle a reçu.
 *
 * TinyASR place la suite (`position`) au milieu entre l'instant où le modèle écrit le dernier mot gardé et celui où
 * il écrit le suivant. Or un mot est écrit environ 0,32 s après avoir été dit. La bibliothèque, qui redonne au
 * morceau suivant l'audio d'avant, n'en perd rien ; une reconnaissance neuve, qui n'a rien avant, perdrait l'attaque
 * du mot suivant. Elle repart donc 0,32 s plus tôt, sans remonter avant la fin du dernier mot, déjà rendu.
 *
 * Exception : TinyASR ne coupe qu'entre deux mots. Un morceau d'un seul mot (une parole chinoise ou japonaise, sans
 * espaces) qui ne finit pas par une pause est écrit jusqu'à sa limite de 20 s : rien n'y est à relire, la suite est
 * à `position`. Mesure : docs/comparaison-moteurs.md, « Reprise d'une reconnaissance ».
 */
export function resumePoint(units: Unit[], position: number): number {
  const end = units.at(-1)!.end;
  const written = position - end < PAUSED_SECONDS && units.slice(1).every((unit) => unit.join);
  return written ? position : Math.min(position, Math.max(end, position - LAG_SECONDS));
}

export class Transcriber implements ChunkTranscriber {
  /** le moteur CPU (WebAssembly), le seul */
  readonly device = "wasm";
  threads!: number;
  manifest!: Manifest;
  /** d'où viennent les fichiers du modèle, par exemple "opfs" ou "opfs+network" */
  source!: string;
  /** ms pour avoir les fichiers du modèle sur l'appareil, puis pour ouvrir le moteur et charger le modèle de la langue */
  loadMs!: number;
  initMs!: number;
  runtime!: TinyAsr;
  /** le dossier des binaires du moteur et les fils demandés : de quoi rouvrir un moteur qui s'est arrêté */
  binaries!: string;
  threadsAsked!: number;
  dir!: string;
  languages!: Record<string, LanguageModel>;
  language!: string;
  /** le fichier de détection de parole, décompressé : il sert à chaque chargement de modèle */
  vad!: Uint8Array<ArrayBuffer>;
  /** le fichier du modèle en mémoire */
  model: string | null = null;
  /** la dernière reconnaissance ouverte */
  last: { language: string; code: string } | null = null;
  /** les reconnaissances d'audio long ouvertes */
  readings = new Set<Reading>();
  /** appels de transcribeChunk reçus : une reconnaissance d'audio long voit ainsi que le direct a besoin du moteur */
  chunkCalls = 0;

  static async load({ base, dir, manifest, threads, onProgress, vad, languages, language }: LoadOptions): Promise<Transcriber> {
    const t = new Transcriber();
    Object.assign(t, { manifest, dir, languages, language, binaries: `${base}vendor/tinyasr/`, threadsAsked: threads });
    const first = languages[language];
    if (!first) throw new Error(`langue inconnue du moteur : ${language}`);
    for (const file of [vad, ...Object.values(languages).map((model) => model.file)]) {
      if (!manifest.files[file]) throw new Error(`fichier absent du manifeste du modèle : ${file}`);
    }
    const files = Object.keys(manifest.files);
    const total = files.reduce((a, f) => a + manifest.files[f].size, 0);
    const progress: Record<string, number> = Object.fromEntries(files.map((f) => [f, 0]));
    const report = () => onProgress?.(files.reduce((a, f) => a + progress[f], 0), total);
    let t0 = performance.now();
    // Les deux fichiers qui servent tout de suite sont lus ; les autres sont seulement mis sur l'appareil, sans être
    // gardés en mémoire, quelques-uns à la fois.
    const needed = [vad, first.file];
    const read: Record<string, Uint8Array<ArrayBuffer>> = {};
    const sources = new Set<StoreSource>();
    await pooled([...needed, ...files.filter((f) => !needed.includes(f))], DOWNLOADS_AT_ONCE, async (f) => {
      const url = `${dir}${f}`;
      const onFile: ProgressFn = (got) => { progress[f] = got; report(); };
      if (needed.includes(f)) {
        const { buf, source } = await fetchCached(url, manifest.files[f], onFile);
        read[f] = buf;
        sources.add(source);
      } else sources.add(await ensureStored(url, manifest.files[f], onFile));
    });
    // garder les fichiers stockés de ce modèle ; supprimer ceux d'une version précédente
    pruneStore(new Set(files.map((f) => storeName(`${dir}${f}`, manifest.files[f].sha256))), dir);
    t.source = (["opfs", "cache", "network"] as const).filter((source) => sources.has(source)).join("+");
    t.loadMs = performance.now() - t0;
    t0 = performance.now();
    t.runtime = await TinyAsr.open(t.binaries, threads);
    t.threads = t.runtime.threads;
    t.vad = new Uint8Array(await new Response(gunzipped(read[vad]).stream).arrayBuffer());
    const { stream, size } = gunzipped(read[first.file]);
    await t.runtime.load(stream, size, t.vad);
    t.model = first.file;
    t.initMs = performance.now() - t0;
    return t;
  }

  /** L'état du moteur. */
  state(): EngineState {
    return {
      binary: this.runtime.binary,
      threads: this.threads,
      model: this.model,
      modelLanguages: this.runtime.alive && !this.runtime.stopped ? this.runtime.languages() : [],
      models: this.runtime.alive,
      loads: this.runtime.loads,
      language: this.last?.language ?? null,
      recognized: this.last?.code ?? null,
      memoryBytes: this.runtime.memoryBytes,
    };
  }

  /**
   * Le modèle de `language`, chargé. S'il ne l'est pas, son fichier est relu du stockage de l'appareil, les
   * reconnaissances d'audio long ouvertes sont fermées (elles reprendront où elles en étaient) et il remplace le
   * modèle en mémoire. À appeler dans la file exclusive.
   */
  async use(language: string): Promise<LanguageModel> {
    const wanted = this.languages[language];
    if (!wanted) throw new Error(`langue inconnue du moteur : ${language}`);
    await this.revive();
    if (this.model === wanted.file) return wanted;
    // le fichier d'abord : s'il manque et que le réseau aussi, rien n'a encore changé
    const { buf } = await fetchCached(`${this.dir}${wanted.file}`, this.manifest.files[wanted.file]);
    for (const reading of this.readings) this.suspend(reading);
    this.model = null;
    const { stream, size } = gunzipped(buf);
    await this.runtime.load(stream, size, this.vad);
    this.model = wanted.file;
    return wanted;
  }

  /**
   * Remplace par un neuf un binaire qui s'est arrêté (à court de mémoire, le plus souvent) : son état n'est plus
   * sûr, et il refuse tout. Ses reconnaissances sont perdues avec lui ; celles d'un audio long repartiront d'où
   * elles en étaient, et le modèle sera rechargé. À appeler dans la file exclusive.
   */
  async revive(): Promise<void> {
    if (!this.runtime.stopped) return;
    this.runtime.dispose();
    for (const reading of this.readings) reading.file = 0;
    this.model = null;
    this.runtime = await TinyAsr.open(this.binaries, this.threadsAsked);
    this.threads = this.runtime.threads;
  }

  /** Ferme une reconnaissance d'audio long : elle repartira d'où elle en était (voir resumePoint). */
  suspend(reading: Reading): void {
    if (!reading.file) return;
    this.runtime.close(reading.file);
    reading.file = 0;
  }

  /** Ouvre une reconnaissance dans la langue `asked` de l'app, et vérifie que TinyASR a pris la bonne. */
  begin(asked: string, model: LanguageModel): number {
    const file = this.runtime.open(model.code, BEAM);
    const code = this.runtime.languageOf(file);
    if (code !== model.code) {
      this.runtime.close(file);
      throw new Error(`TinyASR reconnaît en ${code} au lieu de ${model.code}`);
    }
    this.last = { language: asked, code };
    return file;
  }

  /**
   * Transcrit un morceau (un énoncé du direct). Avec timestamps, le résultat a aussi words : [{ text, start, end }]
   * en secondes depuis le début du morceau.
   */
  transcribeChunk(audio: Float32Array, opts?: ChunkOptions): Promise<TranscriberResult> {
    this.chunkCalls++;
    return exclusive(() => this.transcribeChunkNow(audio, opts));
  }

  async transcribeChunkNow(audio: Float32Array, { language = null, onToken, timestamps = false }: ChunkOptions = {}): Promise<TranscriberResult> {
    const asked = language ?? this.language;
    const model = await this.use(asked);
    const t0 = performance.now();
    const file = this.begin(asked, model);
    const words: Word[] = [];
    try {
      this.runtime.push(file, audio);
      this.runtime.finish(file);
      for (let units: Unit[] | null; (units = this.runtime.next(file)); ) words.push(...wordsOf(units));
    } finally {
      this.runtime.close(file);
    }
    closeCut(words, audio.length / SAMPLE_RATE);
    const text = textOf(words);
    onToken?.(text);
    const timing: ChunkTiming = { features: 0, encoder: 0, decoder: performance.now() - t0, tokens: words.length };
    return { text, tokens: [], timing, language: asked, ...(timestamps ? { words } : {}) };
  }

  /**
   * Transcrit un audio de n'importe quelle longueur. Rend un segment par phrase, avec début et fin en secondes :
   * les segments se suivent sans trou, du début à la fin de l'audio. Le début de chacun est la fin du précédent, et
   * le dernier d'une tranche va jusqu'à la fin de celle-ci, silence compris : la fin d'un segment dit à l'appelant
   * jusqu'où l'audio est entendu. Une tranche sans parole rend un segment sans texte.
   *
   * Chaque tranche est remise entière à TinyASR, puis déclarée finie, avant la première phrase lue : quand les
   * phrases sont lues au fil des envois, la bibliothèque écarte le silence déjà reçu avant d'y avoir reconnu le
   * début d'une phrase, et ce début est perdu. Les phrases sont ensuite lues une à une, la main rendue entre deux : un énoncé du direct passe
   * avant la suivante, et un segment vide prévient alors l'appelant, qui peut suspendre la suite (voir onSegment).
   * Chaque phrase attend la lecture de la suivante avant d'être rendue : c'est ainsi que la dernière est connue.
   */
  async transcribe(audio: Float32Array, { language = null, onSegment, onToken, timestamps = true }: TranscribeAllOptions = {}): Promise<TimedSegment[]> {
    const asked = language ?? this.language;
    const segments: TimedSegment[] = [];
    const emit = async (seg: TimedSegment): Promise<void> => {
      segments.push(seg);
      await onSegment?.(seg, segments);
    };
    const idle = (): ChunkTiming => ({ features: 0, encoder: 0, decoder: 0, tokens: 0 });
    let seen = this.chunkCalls;
    let open = false; // la dernière phrase rendue ne finit pas la phrase dite
    const chunks = splitAudio(audio);
    for (const [index, chunk] of chunks.entries()) {
      const start = chunk.start / SAMPLE_RATE;
      const end = start + chunk.audio.length / SAMPLE_RATE;
      const ended = index === chunks.length - 1; // la fin de cette tranche est celle de l'audio, pas une coupure
      const reading: Reading = { file: 0, origin: start, decoded: start };
      let done = start; // la fin du dernier segment construit
      // la reconnaissance ne part pas du début de l'audio (tranche suivante, reprise après un changement de modèle) :
      // sa première phrase n'ouvre pas forcément une phrase
      let resumed = index > 0;
      let ms = 0;
      const next = () => exclusive(async (): Promise<Unit[] | null> => {
        const model = await this.use(asked);
        if (!reading.file) {
          if (reading.decoded > start) resumed = true;
          reading.origin = reading.decoded;
          reading.file = this.begin(asked, model);
          this.runtime.push(reading.file, chunk.audio.subarray(Math.round((reading.origin - start) * SAMPLE_RATE)));
          this.runtime.finish(reading.file);
        }
        const t0 = performance.now();
        const units = this.runtime.next(reading.file);
        ms = performance.now() - t0;
        if (units?.length) reading.decoded = Math.min(end, Math.max(reading.decoded, reading.origin + resumePoint(units, this.runtime.position(reading.file))));
        return units;
      });
      let held: TimedSegment | null = null; // la phrase lue, qui attend la suivante
      const release = async (last: boolean): Promise<void> => {
        const seg = held;
        held = null;
        if (!seg) return;
        if (last) seg.end = end;
        onToken?.(segments, { start: seg.start, end: seg.end, text: seg.text });
        await emit(seg);
        await breathe();
        if (this.chunkCalls !== seen) {
          // le direct s'est servi du moteur : le dire à l'appelant par un segment sans texte, pour qu'il puisse
          // suspendre la suite plutôt que de disputer le moteur (et son modèle) au direct
          seen = this.chunkCalls;
          await emit({ start: seg.end, end: seg.end, text: "", timing: idle(), language: asked });
        }
      };
      this.readings.add(reading);
      try {
        let spoken = false;
        for (let units: Unit[] | null; (units = await next()); ) {
          const words = wordsOf(units, reading.origin);
          closeCut(words, end, ended);
          if (resumed && open && words[0]) words[0].text = decapitalize(words[0].text);
          resumed = false;
          const text = textOf(words);
          open = !endsSentence(text);
          const seg: TimedSegment = { start: done, end: Math.max(done, reading.decoded), text, timing: { ...idle(), decoder: ms, tokens: words.length }, language: asked };
          if (timestamps) seg.words = words;
          done = seg.end;
          await release(false);
          held = seg;
          spoken = true;
        }
        if (spoken) await release(true);
        // une tranche sans parole rend quand même un segment : l'appelant sait qu'elle a été entendue en entier
        else await emit({ start, end, text: "", timing: idle(), language: asked });
      } finally {
        this.readings.delete(reading);
        if (reading.file) this.runtime.close(reading.file);
      }
    }
    return segments;
  }
}
