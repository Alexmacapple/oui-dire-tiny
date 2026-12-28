// Le transcripteur (src/engine/asr.ts) sur une doublure du binaire de TinyASR : ce qu'il fait des phrases que la
// bibliothèque rend (segments d'un audio long, priorité au direct, reprise après un changement de modèle), ce qu'il
// télécharge au premier lancement, et l'accord entre les langues de l'app et le manifeste du modèle.
// Le binaire réel est éprouvé par les tests de bout en bout (tests/e2e/moteur.spec.ts, tests/e2e/langues.spec.ts).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, test } from "node:test";
import { gzipSync } from "node:zlib";

Object.defineProperty(globalThis, "location", { value: new URL("https://exemple.test/oui-dire-tiny/"), configurable: true });
const { DOWNLOADS_AT_ONCE, pooled, Transcriber } = await import("../../src/engine/asr.ts");
const { TinyAsr } = await import("../../src/engine/tinyasr.ts");
const { LANGUAGES } = await import("../../src/languages.ts");
type Transcriber = InstanceType<typeof Transcriber>;
type TimedSegment = Awaited<ReturnType<Transcriber["transcribe"]>>[number];

const SAMPLE_RATE = 16000;
const DIR = "https://exemple.test/modele/";
const BINARIES = "https://exemple.test/oui-dire-tiny/vendor/tinyasr/";
type Unit = { text: string; start: number; end: number; join?: boolean };
/** Une phrase écrite d'avance : ses mots et leurs temps, puis là où commence la phrase suivante (secondes de l'audio). */
type Piece = { units: Unit[]; until: number };

/** Une phrase dont les mots se partagent également l'intervalle [from, to]. */
function piece(text: string, from: number, to: number, until: number): Piece {
  const words = text.split(" ");
  const step = (to - from) / words.length;
  return { units: words.map((word, index) => ({ text: word, start: from + index * step, end: from + (index + 1) * step })), until };
}

/** Un audio dont chaque échantillon vaut son rang depuis `from` secondes : la doublure y lit d'où part ce qu'elle reçoit. */
function ramp(seconds: number, from = 0): Float32Array {
  const audio = new Float32Array(Math.round(seconds * SAMPLE_RATE));
  const first = Math.round(from * SAMPLE_RATE);
  for (let i = 0; i < audio.length; i++) audio[i] = first + i;
  return audio;
}

// Les fichiers de modèle de la doublure : leur taille décompressée dit quelles langues ils portent.
const MODELS = [
  { file: "models/fr-de.tzf.gz", bytes: 11, codes: ["fr", "de"] },
  { file: "models/en-ru-uk.tzf.gz", bytes: 12, codes: ["en", "ru", "uk"] },
  { file: "models/ja.tzf.gz", bytes: 13, codes: ["ja"] },
];
const VAD = "models/silero_vad.onnx.gz";
const BODIES: Record<string, Buffer> = Object.fromEntries([
  [VAD, gzipSync(Buffer.from("vad"))],
  ...MODELS.map(({ file, bytes }) => [file, gzipSync(Buffer.alloc(bytes, 1))] as const),
]);
const MANIFEST = { files: Object.fromEntries(Object.entries(BODIES).map(([file, body]) => [file, { size: body.length, sha256: createHash("sha256").update(body).digest("hex") }])) };
const APP_LANGUAGES = {
  fr: { file: "models/fr-de.tzf.gz", code: "fr" },
  de: { file: "models/fr-de.tzf.gz", code: "de" },
  en: { file: "models/en-ru-uk.tzf.gz", code: "en" },
  ja: { file: "models/ja.tzf.gz", code: "ja" },
};

/**
 * Une doublure du binaire de TinyASR. Elle rend les phrases écrites d'avance pour la langue demandée, à la façon de
 * la bibliothèque : temps comptés depuis le début de l'audio reçu, majuscule au premier mot d'une reconnaissance,
 * position à la fin de la dernière phrase rendue, donc jamais à la fin d'un audio qui finit par du silence.
 */
class FakeTinyAsr {
  binary = "doublure.wasm";
  threads = 1;
  alive = 1;
  loads = 1;
  memoryBytes = 0;
  codes = ["fr", "de"];
  /** ce que le transcripteur a demandé, dans l'ordre */
  journal: string[] = [];
  /** le code que la doublure donne à la reconnaissance ouverte, s'il doit différer de celui demandé */
  recognizedAs: string | null = null;
  /** le début de la ligne de journal où le binaire s'arrête, comme à court de mémoire ; puis l'erreur de cet arrêt */
  stopOn: string | null = null;
  stopped: Error | null = null;
  disposed = false;
  private files = new Map<number, { code: string; origin: number; rest: Piece[]; position: number; first: boolean }>();
  private handles = 0;
  private readonly script: Record<string, Piece[]>;
  constructor(script: Record<string, Piece[]>) { this.script = script; }

  /** Note ce qui est demandé. Un binaire arrêté refuse tout, par l'erreur de son arrêt. */
  private note(line: string): void {
    if (!this.stopped && this.stopOn && line.startsWith(this.stopOn)) this.stopped = new Error("le moteur de transcription s'est arrêté");
    if (this.stopped) throw this.stopped;
    this.journal.push(line);
  }
  dispose(): void { this.disposed = true; }

  async load(asr: ReadableStream<Uint8Array>, asrBytes: number): Promise<void> {
    assert.equal(this.files.size, 0, "aucune reconnaissance n'est ouverte quand un modèle est chargé");
    let got = 0;
    for await (const part of asr) got += part.length;
    assert.equal(got, asrBytes, "la taille annoncée est celle du modèle décompressé");
    this.codes = MODELS.find((model) => model.bytes === asrBytes)!.codes;
    this.loads++;
    this.note(`charge ${this.codes.join("+")}`);
  }
  languages(): string[] { return this.codes; }
  open(code: string): number {
    assert.ok(this.codes.includes(code), `le modèle chargé (${this.codes.join("+")}) ne connaît pas ${code}`);
    this.note(`ouvre ${code}`);
    this.files.set(++this.handles, { code, origin: 0, rest: [], position: 0, first: true });
    return this.handles;
  }
  languageOf(file: number): string { return this.recognizedAs ?? this.files.get(file)!.code; }
  push(file: number, audio: Float32Array): void {
    const state = this.files.get(file)!;
    state.origin = audio.length ? audio[0] / SAMPLE_RATE : 0;
    const end = state.origin + audio.length / SAMPLE_RATE;
    state.rest = (this.script[state.code] ?? []).filter(({ units }) => units[0].start >= state.origin - 1e-6 && units[0].start < end);
    this.note(`reçoit ${state.origin} s`);
  }
  finish(): void {}
  next(file: number): Unit[] | null {
    const state = this.files.get(file)!;
    const found = state.rest.shift();
    this.note(`lit ${found ? found.units.map((unit) => unit.text).join(" ") : "rien"}`);
    if (!found) return null;
    state.position = found.until - state.origin;
    const units = found.units.map((unit) => ({ ...unit, start: unit.start - state.origin, end: unit.end - state.origin }));
    if (state.first) units[0].text = units[0].text[0].toUpperCase() + units[0].text.slice(1);
    state.first = false;
    return units;
  }
  position(file: number): number { return this.files.get(file)!.position; }
  close(file: number): void {
    this.note("ferme");
    assert.ok(this.files.delete(file), "une reconnaissance n'est fermée qu'une fois");
  }
  get open_(): number { return this.files.size; }
}

/** Un transcripteur prêt, modèle français chargé, sur la doublure. */
function transcriber(script: Record<string, Piece[]>): { t: Transcriber; fake: FakeTinyAsr } {
  const fake = new FakeTinyAsr(script);
  const t = new Transcriber();
  Object.assign(t, { runtime: fake, threads: 1, binaries: BINARIES, threadsAsked: 4, dir: DIR, languages: APP_LANGUAGES, language: "fr", vad: new Uint8Array(3), manifest: MANIFEST, model: "models/fr-de.tzf.gz" });
  return { t, fake };
}

const realFetch = globalThis.fetch;
const realOpen = TinyAsr.open;
afterEach(() => {
  globalThis.fetch = realFetch;
  TinyAsr.open = realOpen;
});

/** Sert les fichiers du modèle de la doublure ; rend la liste des fichiers demandés, dans l'ordre. */
function serveModel(delayMs = 0): { asked: string[]; atOnce: () => number } {
  const asked: string[] = [];
  let active = 0, most = 0;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const file = String(input).slice(DIR.length);
    asked.push(file);
    most = Math.max(most, ++active);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    active--;
    return new Response(new Uint8Array(BODIES[file]));
  }) as typeof fetch;
  return { asked, atOnce: () => most };
}

/** Au millième de seconde : la reprise retranche 0,32 s, qui n'a pas d'écriture binaire exacte. */
const rounded = (seconds: number): number => Math.round(seconds * 1000) / 1000;
const shape = (segments: TimedSegment[]) => segments.map(({ start, end, text }) => [rounded(start), rounded(end), text]);

test("un audio long rend un segment par phrase, sans trou, et le dernier va jusqu'à la fin de l'audio, silence final compris", async () => {
  // Arrange : deux phrases, puis six secondes de silence ; la bibliothèque place la suite à 2,5 s puis à 4 s, pas
  // à la fin de l'audio
  const { t, fake } = transcriber({ fr: [piece("bonjour à tous.", 0.5, 2, 2.5), piece("Merci.", 3, 3.5, 4)] });
  const seen: [number, number][] = [];

  // Act
  const segments = await t.transcribe(ramp(10), { language: "fr", onSegment: (segment, all) => void seen.push([rounded(segment.end), all.length]) });

  // Assert : la progression que l'app sauvegarde (la fin de chaque segment) couvre tout l'audio entendu. Avant la
  // fin, c'est 0,32 s avant le point où la bibliothèque place la suite : d'où reprendre sans entamer le mot suivant
  assert.deepEqual(shape(segments), [[0, 2.18, "Bonjour à tous."], [2.18, 10, "Merci."]]);
  assert.deepEqual(seen, [[2.18, 1], [10, 2]], "chaque phrase est annoncée une fois, dans l'ordre, avec les segments jusqu'à elle");
  assert.deepEqual(segments[0].words, [{ text: "Bonjour", start: 0.5, end: 1 }, { text: "à", start: 1, end: 1.5 }, { text: "tous.", start: 1.5, end: 2 }]);
  assert.deepEqual(segments.map((segment) => segment.language), ["fr", "fr"]);
  assert.equal(fake.open_, 0, "la reconnaissance est fermée");
  assert.deepEqual(t.state().recognized, "fr");
});

test("un audio sans parole rend un segment vide qui le couvre en entier, et un audio vide un segment vide", async () => {
  const { t } = transcriber({});

  assert.deepEqual(shape(await t.transcribe(ramp(10), { language: "fr" })), [[0, 10, ""]]);
  assert.deepEqual(shape(await t.transcribe(new Float32Array(0), { language: "fr" })), [[0, 0, ""]]);
});

test("au-delà de 300 s, l'audio est reconnu par tranches : chacune est couverte jusqu'à sa fin, même sans parole", async () => {
  // Arrange : 620 s, coupés à 295 s puis 590 s (la fenêtre la plus calme des 5 dernières secondes de chaque tranche)
  const { t, fake } = transcriber({ fr: [piece("un.", 10, 11, 12), piece("deux.", 600, 601, 602)] });

  // Act
  const segments = await t.transcribe(ramp(620), { language: "fr" });

  // Assert : la tranche du milieu, sans parole, est rendue par un segment vide ; les temps restent ceux de l'audio
  assert.deepEqual(shape(segments), [[0, 295, "Un."], [295, 590, ""], [590, 620, "Deux."]]);
  assert.deepEqual(segments[2].words, [{ text: "Deux.", start: 600, end: 601 }]);
  assert.deepEqual(fake.journal.filter((line) => line.startsWith("reçoit")), ["reçoit 0 s", "reçoit 295 s", "reçoit 590 s"]);
});

test("une phrase coupée par la limite d'une tranche s'enchaîne avec la suite, sans point ni majuscule parasites", async () => {
  // Arrange : la limite, à 295 s, tombe 0,1 s après « continue », que la bibliothèque ferme d'un point ; la suite,
  // première phrase d'une nouvelle reconnaissance, reçoit une majuscule. Plus loin, une phrase finit vraiment à la limite.
  const { t } = transcriber({
    fr: [piece("la phrase continue.", 290, 294.9, 294.95), piece("et finit ici.", 295.2, 297, 298), piece("la dernière finit là.", 585, 589.9, 589.95), piece("autre phrase.", 591, 592, 593)],
  });

  // Act
  const segments = await t.transcribe(ramp(600), { language: "fr" });

  // Assert : le point posé à une coupure sans pause tombe, et la suite ne prend pas de majuscule. À la fin de
  // l'audio (600 s), 7 s après le dernier mot, le point reste.
  assert.deepEqual(shape(segments), [[0, 295, "La phrase continue"], [295, 297.68, "et finit ici."], [297.68, 590, "la dernière finit là"], [590, 600, "autre phrase."]]);
});

test("un fichier qui finit juste après son dernier mot garde son point final", async () => {
  // Arrange : le dernier mot finit 0,1 s avant la fin de l'audio
  const { t } = transcriber({ fr: [piece("tout est dit.", 1, 9.9, 9.95)] });

  // Act, Assert
  assert.deepEqual(shape(await t.transcribe(ramp(10), { language: "fr" })), [[0, 10, "Tout est dit."]]);
});

test("un énoncé du direct arrivé pendant un audio long passe avant la suite, et l'appelant, prévenu par un segment sans texte, peut la suspendre", async () => {
  // Arrange : trois phrases à rattraper ; pendant la première, le direct demande un énoncé
  const { t, fake } = transcriber({ fr: [piece("un.", 0.5, 1, 2), piece("Deux.", 3, 4, 4.5), piece("Trois.", 5, 6, 6.5), piece("direct.", 1000.5, 1001, 1001.5)] });
  let live: Promise<{ text: string }> | undefined;
  let heldAt = -1;

  // Act
  const segments = await t.transcribe(ramp(10), {
    language: "fr",
    onSegment: async (segment) => {
      if (segment.text === "Un.") live = t.transcribeChunk(ramp(2, 1000), { language: "fr" });
      if (segment.text) return;
      // le segment sans texte : l'appelant retient le moteur, qui ne lit rien de plus tant que la promesse court
      heldAt = fake.journal.length;
      await new Promise((resolve) => setTimeout(resolve, 30));
      assert.equal(fake.journal.length, heldAt, "aucune phrase n'est lue pendant la suspension");
    },
  });

  // Assert
  assert.equal((await live!).text, "Direct.");
  assert.deepEqual(shape(segments), [[0, 1.68, "Un."], [1.68, 1.68, ""], [1.68, 4.18, "Deux."], [4.18, 10, "Trois."]]);
  assert.ok(heldAt > 0, "l'appelant a été prévenu");
  assert.ok(fake.journal.indexOf("lit direct.") < fake.journal.indexOf("lit Trois."), fake.journal.join(" ; "));
});

test("un énoncé du direct arrivé comme un message, pendant un audio long que personne ne suspend, est servi avant la dernière phrase", async () => {
  // Arrange : trois phrases à rattraper ; l'énoncé du direct arrive par la boucle d'événements, comme le message de
  // la page au worker du moteur : il n'est reçu que si l'audio long rend la main entre deux phrases
  const { t, fake } = transcriber({ fr: [piece("un.", 0.5, 1, 2), piece("Deux.", 3, 4, 4.5), piece("Trois.", 5, 6, 6.5), piece("direct.", 1000.5, 1001, 1001.5)] });
  let live: Promise<{ text: string }> | undefined;
  setTimeout(() => { live = t.transcribeChunk(ramp(2, 1000), { language: "fr" }); });

  // Act : l'appelant ne retient pas le moteur
  const segments = await t.transcribe(ramp(10), { language: "fr" });

  // Assert
  assert.ok(live, "l'énoncé du direct a été reçu avant la fin de l'audio long");
  assert.equal((await live).text, "Direct.");
  assert.ok(fake.journal.indexOf("lit direct.") < fake.journal.indexOf("lit Trois."), fake.journal.join(" ; "));
  assert.deepEqual(segments.filter((segment) => segment.text).map((segment) => segment.text), ["Un.", "Deux.", "Trois."]);
  assert.equal(segments.filter((segment) => !segment.text).length, 1, "l'appelant est prévenu une fois du passage du direct");
});

test("quand le direct change de modèle au milieu d'un audio long, la reconnaissance reprend à la phrase suivante : ni perte, ni doublon, ni majuscule parasite", async () => {
  // Arrange : la deuxième phrase reste ouverte (« nous avons »), la troisième la finit ; le direct dicte en anglais
  const { t, fake } = transcriber({
    fr: [piece("bonjour.", 0.5, 1, 2), piece("Nous avons", 3, 4, 4.5), piece("mangé des pommes.", 5, 6, 6.5), piece("Voilà.", 7, 7.5, 8)],
    en: [piece("hello.", 1000.5, 1001, 1001.5)],
  });
  const { asked } = serveModel();
  let live: Promise<{ text: string; language?: string | null }> | undefined;

  // Act
  const segments = await t.transcribe(ramp(10), {
    language: "fr",
    onSegment: (segment) => {
      if (segment.text === "Bonjour.") live = t.transcribeChunk(ramp(2, 1000), { language: "en" });
    },
  });

  // Assert : chaque phrase une fois ; la suite d'une phrase ouverte ne prend pas la majuscule d'un début de reconnaissance
  const spoken = await live!;
  assert.deepEqual([spoken.text, spoken.language], ["Hello.", "en"]);
  assert.deepEqual(segments.map((segment) => segment.text).filter(Boolean), ["Bonjour.", "Nous avons", "mangé des pommes.", "Voilà."]);
  assert.equal(segments.at(-1)!.end, 10);
  assert.deepEqual(segments.find((segment) => segment.text.startsWith("mangé"))!.words!.map((word) => Math.round(word.start * 1000)), [5000, 5333, 5667]);
  // le modèle anglais a remplacé le français, puis l'inverse : deux fichiers relus, un seul modèle à la fois
  assert.deepEqual(asked, ["models/en-ru-uk.tzf.gz", "models/fr-de.tzf.gz"]);
  assert.deepEqual(fake.journal.filter((line) => /^(charge|reçoit)/.test(line)), ["reçoit 0 s", "charge en+ru+uk", "reçoit 1000 s", "charge fr+de", "reçoit 4.18 s"]);
  assert.deepEqual([t.state().model, t.state().language, t.state().recognized], ["models/fr-de.tzf.gz", "fr", "fr"]);
  assert.equal(fake.open_, 0);
});

/** Transcrit `seconds` d'audio long en `language` ; le direct dicte en anglais dès la première phrase rendue. */
async function interruptedByEnglish(t: Transcriber, seconds: number, language = "fr"): Promise<string[]> {
  let first = true;
  const segments = await t.transcribe(ramp(seconds), {
    language,
    onSegment: (segment) => {
      if (first && segment.text) void t.transcribeChunk(ramp(2, 1000), { language: "en" });
      first = false;
    },
  });
  return segments.map((segment) => segment.text).filter(Boolean);
}

test("une reconnaissance rouverte repart 0,32 s avant le point où la bibliothèque a coupé : le mot commencé avant ce point n'est pas perdu", async () => {
  // Arrange : la bibliothèque coupe d'office à 17,4 s, alors que « mangé » a commencé à 17,24 s (elle date ses coupes
  // de l'instant où le modèle écrit un mot, après son début). Le direct dicte en anglais juste après.
  const { t, fake } = transcriber({
    fr: [piece("bonjour.", 0.5, 1, 2), piece("Nous avons", 16, 16.88, 17.4), piece("mangé des pommes.", 17.24, 19, 20)],
    en: [piece("hello.", 1000.5, 1001, 1001.5)],
  });
  serveModel();

  // Act
  const texts = await interruptedByEnglish(t, 30);

  // Assert
  assert.deepEqual(texts, ["Bonjour.", "Nous avons", "mangé des pommes."]);
  assert.deepEqual(fake.journal.filter((line) => line.startsWith("reçoit")), ["reçoit 0 s", "reçoit 1000 s", "reçoit 17.08 s"]);
});

test("une reconnaissance rouverte ne remonte pas avant la fin du dernier mot lu, même coupée moins de 0,32 s après lui", async () => {
  // Arrange : la bibliothèque coupe à 20,3 s, 0,3 s après « avons » ; « mangé » a commencé à 20,1 s
  const { t, fake } = transcriber({
    fr: [piece("bonjour.", 0.5, 1, 2), piece("Nous avons", 19, 20, 20.3), piece("mangé des pommes.", 20.1, 22, 23)],
    en: [piece("hello.", 1000.5, 1001, 1001.5)],
  });
  serveModel();

  // Act
  const texts = await interruptedByEnglish(t, 30);

  // Assert
  assert.deepEqual(texts, ["Bonjour.", "Nous avons", "mangé des pommes."]);
  assert.deepEqual(fake.journal.filter((line) => line.startsWith("reçoit")), ["reçoit 0 s", "reçoit 1000 s", "reçoit 20 s"]);
});

test("en japonais, une reconnaissance rouverte après un morceau écrit jusqu'à sa limite de 20 s repart de cette limite", async () => {
  // Arrange : la deuxième phrase, un seul mot pour la bibliothèque (unités collées), est écrite jusqu'à 23 s, sa
  // limite ; le temps de sa dernière unité finit 0,28 s plus tôt, comme tous ceux d'un morceau coupé là
  const { t, fake } = transcriber({
    ja: [
      piece("一。", 0.5, 1, 2),
      { units: [{ text: "二", start: 3, end: 12 }, { text: "三", start: 12, end: 22.72, join: true }], until: 23 },
      { units: [{ text: "四", start: 23, end: 24 }, { text: "五。", start: 24, end: 25, join: true }], until: 26 },
    ],
    en: [piece("hello.", 1000.5, 1001, 1001.5)],
  });
  serveModel();

  // Act
  const texts = await interruptedByEnglish(t, 30, "ja");

  // Assert : rien de ce qui est écrit n'est relu
  assert.deepEqual(texts, ["一。", "二三", "四五。"]);
  assert.deepEqual(fake.journal.filter((line) => line.startsWith("reçoit")), ["reçoit 0 s", "reçoit 1000 s", "reçoit 23 s"]);
});

test("après un arrêt du binaire, l'appel suivant rouvre un moteur neuf, y recharge le modèle et transcrit", async () => {
  // Arrange : le binaire s'arrête à la première lecture, comme à court de mémoire
  const script = { fr: [piece("direct.", 1000.5, 1001, 1001.5)] };
  const { t, fake } = transcriber(script);
  const fresh = new FakeTinyAsr(script);
  fresh.threads = 4;
  const opened: [string, number][] = [];
  TinyAsr.open = (async (dir: string, threads: number) => {
    opened.push([dir, threads]);
    return fresh;
  }) as unknown as typeof TinyAsr.open;
  serveModel();
  fake.stopOn = "lit";

  // Act
  const failed = t.transcribeChunk(ramp(2, 1000), { language: "fr" });
  await assert.rejects(failed, /s'est arrêté/);
  const { text } = await t.transcribeChunk(ramp(2, 1000), { language: "fr" });

  // Assert : le binaire arrêté n'est plus rappelé ; le neuf est ouvert comme le premier, et son modèle rechargé
  assert.equal(text, "Direct.");
  assert.equal(fake.disposed, true, "le binaire arrêté est lâché");
  assert.deepEqual(opened, [[BINARIES, 4]]);
  assert.deepEqual(fresh.journal, ["charge fr+de", "ouvre fr", "reçoit 1000 s", "lit direct.", "lit rien", "ferme"]);
  assert.deepEqual([t.threads, t.state().model, t.state().binary], [4, "models/fr-de.tzf.gz", "doublure.wasm"]);
});

test("un audio long dont le binaire s'arrête pendant un énoncé du direct reprend dans le moteur rouvert, sans perte ni doublon", async () => {
  // Arrange : trois phrases à rattraper ; le binaire s'arrête en recevant l'énoncé du direct, après la première
  const script = { fr: [piece("un.", 0.5, 1, 2), piece("Deux.", 3, 4, 4.5), piece("Trois.", 5, 6, 6.5), piece("direct.", 1000.5, 1001, 1001.5)] };
  const { t, fake } = transcriber(script);
  const fresh = new FakeTinyAsr(script);
  TinyAsr.open = (async () => fresh) as unknown as typeof TinyAsr.open;
  serveModel();
  let live: Promise<unknown> | undefined;

  // Act
  const segments = await t.transcribe(ramp(10), {
    language: "fr",
    onSegment: (segment) => {
      if (segment.text !== "Un.") return;
      fake.stopOn = "reçoit";
      live = t.transcribeChunk(ramp(2, 1000), { language: "fr" });
      live.catch(() => {});
    },
  });

  // Assert : l'énoncé du direct échoue ; l'audio long, lui, repart dans le moteur neuf d'où il en était
  await assert.rejects(live!, /s'est arrêté/);
  assert.deepEqual(segments.map((segment) => segment.text).filter(Boolean), ["Un.", "Deux.", "Trois."]);
  assert.equal(segments.at(-1)!.end, 10);
  assert.deepEqual(fresh.journal.filter((line) => /^(charge|reçoit)/.test(line)), ["charge fr+de", "reçoit 4.18 s"]);
  assert.equal(fresh.open_, 0);
});

test("après une phrase finie, la reprise garde la majuscule du début de phrase", async () => {
  const { t } = transcriber({
    fr: [piece("bonjour.", 0.5, 1, 2), piece("Merci.", 3, 4, 4.5), piece("voilà.", 5, 6, 6.5)],
    en: [piece("hello.", 1000.5, 1001, 1001.5)],
  });
  serveModel();

  const segments = await t.transcribe(ramp(10), {
    language: "fr",
    onSegment: (segment) => {
      if (segment.text === "Bonjour.") void t.transcribeChunk(ramp(2, 1000), { language: "en" });
    },
  });

  assert.deepEqual(segments.map((segment) => segment.text).filter(Boolean), ["Bonjour.", "Merci.", "Voilà."]);
});

test("changer de langue dans le même fichier de modèle ne recharge rien ; la langue reconnue suit la langue demandée", async () => {
  // Arrange : le français et l'allemand sont dans le même fichier
  const { t, fake } = transcriber({ fr: [piece("bonjour.", 0.5, 1, 2)], de: [piece("guten Tag.", 0.5, 1, 2)] });
  const { asked } = serveModel();

  // Act
  const german = await t.transcribeChunk(ramp(3), { language: "de" });
  const afterGerman = t.state();
  const french = await t.transcribeChunk(ramp(3), { language: "fr" });

  // Assert
  assert.deepEqual([german.text, german.language, afterGerman.language, afterGerman.recognized], ["Guten Tag.", "de", "de", "de"]);
  assert.deepEqual([french.text, t.state().recognized], ["Bonjour.", "fr"]);
  assert.deepEqual(asked, [], "aucun fichier relu");
  assert.equal(fake.loads, 1, "aucun rechargement");
});

test("si TinyASR ouvre la reconnaissance dans une autre langue que celle demandée, l'énoncé est refusé", async () => {
  // Arrange : le moteur garderait la langue précédente
  const { t, fake } = transcriber({ fr: [piece("bonjour.", 0.5, 1, 2)], de: [piece("guten Tag.", 0.5, 1, 2)] });
  fake.recognizedAs = "fr";

  // Act, Assert
  await assert.rejects(t.transcribeChunk(ramp(3), { language: "de" }), /TinyASR reconnaît en fr au lieu de de/);
  assert.equal(fake.open_, 0, "la reconnaissance ouverte à tort est fermée");
  await assert.rejects(t.transcribeChunk(ramp(3), { language: "xx" }), /langue inconnue du moteur : xx/);
});

test("sans mots horodatés demandés, un énoncé du direct ne les rend pas ; le temps passé est compté d'un bloc", async () => {
  const { t } = transcriber({ fr: [piece("bonjour à tous.", 0.5, 2, 2.5)] });

  const plain = await t.transcribeChunk(ramp(3), { language: "fr" });
  const timed = await t.transcribeChunk(ramp(3), { language: "fr", timestamps: true });

  assert.equal("words" in plain, false);
  assert.equal(timed.words!.length, 3);
  assert.deepEqual([plain.timing.features, plain.timing.encoder, plain.timing.tokens, plain.tokens.length], [0, 0, 3, 0]);
});

test("pooled exécute au plus N travaux à la fois, et n'en commence plus après une erreur", async () => {
  // Arrange
  let active = 0, most = 0;
  const started: number[] = [];
  const work = async (item: number) => {
    started.push(item);
    most = Math.max(most, ++active);
    await new Promise((resolve) => setTimeout(resolve, 5));
    active--;
    if (item === 3) throw new Error("panne");
  };

  // Act
  await pooled([1, 2], 2, work);
  await assert.rejects(pooled([3, 4, 5, 6, 7], 2, work), /panne/);
  await new Promise((resolve) => setTimeout(resolve, 20));

  // Assert
  assert.equal(most, 2);
  assert.deepEqual(started, [1, 2, 3, 4], "les travaux 5, 6 et 7 ne sont jamais commencés");
});

test("le premier chargement télécharge deux fichiers à la fois au plus, ne lit que la détection de parole et le modèle de la langue, et garde les autres sur l'appareil", async () => {
  // Arrange : rien n'est stocké ; le binaire est la doublure
  const fake = new FakeTinyAsr({});
  fake.loads = 0;
  TinyAsr.open = (async () => fake) as unknown as typeof TinyAsr.open;
  const { asked, atOnce } = serveModel(5);
  const steps: [number, number][] = [];

  // Act
  const t = await Transcriber.load({
    base: "https://exemple.test/oui-dire-tiny/", dir: DIR, manifest: MANIFEST, threads: 1, vad: VAD, languages: APP_LANGUAGES, language: "ja",
    onProgress: (got, total) => void steps.push([got, total]),
  });

  // Assert
  assert.equal(DOWNLOADS_AT_ONCE, 2);
  assert.equal(atOnce(), 2, "deux téléchargements à la fois, jamais plus");
  assert.deepEqual(asked.slice(0, 2), [VAD, "models/ja.tzf.gz"], "ce qui sert tout de suite passe d'abord");
  assert.deepEqual([...asked].sort(), Object.keys(BODIES).sort(), "tous les fichiers du modèle sont téléchargés, chacun une fois");
  assert.deepEqual(fake.journal, ["charge ja"], "seul le modèle de la langue demandée est chargé");
  assert.deepEqual(new TextDecoder().decode(t.vad), "vad", "la détection de parole est gardée décompressée");
  const total = Object.values(MANIFEST.files).reduce((sum, file) => sum + file.size, 0);
  assert.deepEqual(steps.at(-1), [total, total], "la progression finit au total du manifeste");
  assert.deepEqual([t.model, t.source, t.state().models], ["models/ja.tzf.gz", "network", 1]);
});

test("un fichier de langue ou de détection de parole absent du manifeste est refusé avant tout téléchargement", async () => {
  const { asked } = serveModel();
  const languages = { ...APP_LANGUAGES, ko: { file: "models/ko.tzf.gz", code: "ko" } };

  await assert.rejects(Transcriber.load({ base: "/", dir: DIR, manifest: MANIFEST, threads: 1, vad: VAD, languages, language: "fr" }), /fichier absent du manifeste du modèle : models\/ko\.tzf\.gz/);
  await assert.rejects(Transcriber.load({ base: "/", dir: DIR, manifest: MANIFEST, threads: 1, vad: VAD, languages: APP_LANGUAGES, language: "xx" }), /langue inconnue du moteur : xx/);
  assert.deepEqual(asked, []);
});

test("chaque langue de l'app a son modèle dans app/assets/model.json, et chaque fichier du manifeste sert", () => {
  // Arrange
  const model = JSON.parse(readFileSync(new URL("../../app/assets/model.json", import.meta.url), "utf8")) as {
    vad: string; languages: Record<string, { file: string; code: string }>; files: Record<string, { size: number; sha256: string }>;
  };
  const page = readFileSync(new URL("../../app/index.html", import.meta.url), "utf8");

  // Assert : le français et l'anglais, sans une langue de plus, chacun par son propre fichier
  assert.deepEqual(Object.keys(model.languages).sort(), Object.keys(LANGUAGES).sort());
  assert.deepEqual(Object.keys(LANGUAGES).sort(), ["en", "fr"]);
  assert.deepEqual([model.languages.fr.file, model.languages.en.file], ["models/fr-de.tzf.gz", "models/en-ru-uk.tzf.gz"]);
  for (const [language, { file }] of Object.entries(model.languages)) assert.ok(model.files[file], `${language} : ${file} absent du manifeste`);
  const used = new Set([model.vad, ...Object.values(model.languages).map(({ file }) => file)]);
  assert.deepEqual(Object.keys(model.files).sort(), [...used].sort(), "aucun fichier téléchargé pour rien");
  assert.equal(used.size, 3);
  for (const [file, { sha256 }] of Object.entries(model.files)) assert.match(sha256, /^[0-9a-f]{64}$/, file);
  // la taille annoncée avant tout téléchargement est celle du manifeste
  const megabytes = Math.round(Object.values(model.files).reduce((sum, file) => sum + file.size, 0) / 1e6);
  assert.match(page, new RegExp(`id="first-size">${megabytes} Mo<`));
});
