// TinyASR (Telegram, GPL-3.0-or-later) dans le navigateur : son binaire WebAssembly, compilé depuis vendor/tinyasr
// par scripts/build-wasm.mjs, sa mémoire, ses fils, et la partie de son API C dont l'app se sert
// (vendor/tinyasr/include/tinyasr.h, vendor/tinyasr/web/wasm/src/lib.rs). Rien ici ne connaît l'app : le choix des
// modèles et des langues, et la mise en forme du texte, sont dans asr.ts.
//
// Un seul appelant à la fois : la bibliothèque n'est pas faite pour des appels simultanés sur le même objet, et
// load() rend la main pendant qu'il remplit la mémoire. asr.ts met tous ses appels en file.
import { CONTROL, CONTROL_BYTES, SHARED_MEMORY_PAGES, SPIN } from "./tinyasr_shared.ts";
import type { ThreadStart } from "./tinyasr_thread.ts";

/** Une unité reconnue, temps en secondes depuis le début de l'audio remis : un mot, ou un caractère d'une écriture
 * sans espaces (join : écrit collé à l'unité qui précède). */
export interface Unit { text: string; start: number; end: number; join?: boolean }

/** La version de l'API de TinyASR que ce module pilote, et celle des fichiers de modèle qu'elle lit. */
const API_VERSION = 10;
/** Pile de chaque fil auxiliaire. */
const STACK_BYTES = 1 << 20;
/** Délai pour que tous les fils auxiliaires soient prêts. */
const THREAD_START_TIMEOUT_MS = 10_000;
/** Tampon où la bibliothèque écrit la raison d'un refus. */
const ERROR_BYTES = 512;
/** L'audio est copié dans la mémoire du binaire par tranches de cette taille (10 s). */
const PUSH_SAMPLES = 160_000;

/** Sur la page, et non dans un worker : Atomics.wait y est interdit. */
const ON_PAGE = typeof document !== "undefined";
/** Tours de calcul à vide de la page entre deux regards sur l'avancement d'une étape (quelques microsecondes). */
const PAGE_PAUSE_TURNS = 2000;
const STOPPED = "le moteur de transcription s'est arrêté (mémoire insuffisante, le plus souvent)";

let idle = 0;
/** Occupe le fil un court instant sans rien lire de partagé. */
function pause(): void {
  for (let turn = 0; turn < PAGE_PAUSE_TURNS; turn++) idle = (Math.imul(idle, 31) + turn) | 0;
}

/** Les fonctions du binaire. Les adresses sont des entiers : des positions dans sa mémoire. */
interface Exports {
  /** absente du binaire à plusieurs fils, qui reçoit sa mémoire */
  memory?: WebAssembly.Memory;
  tinyasr_version(): number;
  tinyasr_alloc(bytes: number): number;
  tinyasr_dealloc(address: number, bytes: number): void;
  tinyasr_load(asr: number, asrBytes: number, vad: number, vadBytes: number, error: number, errorBytes: number): number;
  tinyasr_free(models: number): void;
  tinyasr_lang_count(models: number): number;
  tinyasr_lang(models: number, index: number): number;
  tinyasr_set_parallel_for(models: number, parallelFor: number, user: number, threads: number): void;
  tinyasr_file_new(models: number, language: number, beam: number, error: number, errorBytes: number): number;
  tinyasr_file_push(file: number, pcm: number, samples: number): void;
  tinyasr_file_finish(file: number): void;
  tinyasr_file_next(file: number): number;
  tinyasr_file_position(file: number): number;
  tinyasr_file_lang(file: number): number;
  tinyasr_file_free(file: number): void;
  // binaire à plusieurs fils seulement
  tinyasr_web_parallel_for?(): number;
  tinyasr_web_task?(task: number, context: number, index: number): void;
  __tls_size?: WebAssembly.Global;
}

const now = () => performance.now() / 1000;

/**
 * Les fonctions du binaire, dont l'arrêt se dit en clair et se retient dans `state`. À court de mémoire, la
 * bibliothèque ne rend pas d'erreur : elle s'arrête sur une instruction interdite, que le navigateur rapporte par un
 * mot du binaire (« unreachable »). Rien n'est alors défait dans sa mémoire, dont l'état n'est plus sûr. Après un
 * arrêt, ou toute erreur qui a traversé le binaire, plus rien ne lui est demandé : chaque appel rend cette erreur.
 */
export function guarded(x: Exports, state: { stopped: Error | null }): Exports {
  const safe: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(x)) {
    safe[name] = typeof value !== "function" ? value : (...args: number[]): unknown => {
      if (state.stopped) throw state.stopped;
      try {
        return (value as (...args: number[]) => unknown)(...args);
      } catch (error) {
        state.stopped = error instanceof WebAssembly.RuntimeError ? new Error(STOPPED, { cause: error }) : error instanceof Error ? error : new Error(String(error));
        throw state.stopped;
      }
    };
  }
  return safe as unknown as Exports;
}

/** Le binaire `name` : sa variante relaxed-SIMD là où le navigateur la valide (plus rapide), sinon SIMD128. */
async function compile(dir: string, name: string): Promise<{ file: string; module: WebAssembly.Module }> {
  for (const file of [`${name}-relaxed.wasm`, `${name}.wasm`]) {
    const response = await fetch(`${dir}${file}`);
    if (!response.ok) throw new Error(`binaire du moteur introuvable : ${file} (HTTP ${response.status})`);
    const bytes = await response.arrayBuffer();
    if (WebAssembly.validate(bytes)) return { file, module: await WebAssembly.compile(bytes) };
  }
  throw new Error(`ce navigateur ne sait pas exécuter le moteur de transcription (${name}.wasm)`);
}

export class TinyAsr {
  /** le binaire servi qui tourne : tinyasr.wasm, tinyasr-mt.wasm, ou leur variante -relaxed */
  readonly binary: string;
  /** fils qui calculent : 1, ou le nombre demandé quand les fils auxiliaires ont démarré */
  readonly threads: number;
  /** modèles en mémoire en ce moment (0 ou 1), et chargements faits depuis l'ouverture */
  alive = 0;
  loads = 0;
  /** l'erreur qui a arrêté le binaire, s'il s'est arrêté : il refuse alors tout (voir guarded), il faut en ouvrir un neuf */
  stopped: Error | null = null;
  private readonly x: Exports;
  private readonly memory: WebAssembly.Memory;
  /** la fonction du binaire qui confie une étape aux fils (0 : binaire à un fil) */
  private readonly parallel: number;
  private readonly workers: Worker[];
  /** le modèle chargé (0 : aucun) */
  private models = 0;

  private constructor(binary: string, threads: number, x: Exports, memory: WebAssembly.Memory, workers: Worker[] = []) {
    if (x.tinyasr_version() !== API_VERSION) throw new Error(`${binary} : version ${x.tinyasr_version()} de TinyASR au lieu de ${API_VERSION}`);
    this.binary = binary;
    this.threads = threads;
    this.x = guarded(x, this);
    this.memory = memory;
    this.parallel = threads > 1 ? x.tinyasr_web_parallel_for!() : 0;
    this.workers = workers;
  }

  /** Arrête les fils auxiliaires d'un moteur qui ne servira plus. Sa mémoire est rendue quand plus rien ne la tient. */
  dispose(): void {
    for (const worker of this.workers) worker.terminate();
  }

  /**
   * Ouvre le moteur depuis le dossier `dir` du site. Plusieurs fils exigent un contexte isolé (mémoire partagée) :
   * sans lui, ou si `threads` vaut 1, c'est le binaire à un fil. Si les fils auxiliaires ne démarrent pas, le moteur
   * tourne sur un seul fil et le dit : `threads` rapporte toujours ce qui calcule vraiment.
   */
  static async open(dir: string, threads: number): Promise<TinyAsr> {
    if (threads > 1 && globalThis.crossOriginIsolated === true && typeof SharedArrayBuffer === "function") {
      try {
        return await TinyAsr.openThreaded(dir, threads);
      } catch (error) {
        console.error("TinyASR : les fils auxiliaires n'ont pas démarré, le moteur tourne sur un seul fil.", error);
      }
    }
    const { file, module } = await compile(dir, "tinyasr");
    const x = (await WebAssembly.instantiate(module, { env: { now } })).exports as unknown as Exports;
    return new TinyAsr(file, 1, x, x.memory!);
  }

  private static async openThreaded(dir: string, threads: number): Promise<TinyAsr> {
    const { file, module } = await compile(dir, "tinyasr-mt");
    const memory = new WebAssembly.Memory({ ...SHARED_MEMORY_PAGES, shared: true });
    const control = new Int32Array(new SharedArrayBuffer(CONTROL_BYTES));
    // Dans un worker, le fil du moteur prend sa part de chaque étape, puis dort jusqu'à ce que les auxiliaires aient
    // fini la leur. Sur la page, dormir est interdit, et un verrou de la bibliothèque disputé à un auxiliaire y
    // ferait dormir de la même façon : la page ne prend donc aucune tâche, elle annonce l'étape et guette sa fin,
    // et autant d'auxiliaires que de fils demandés font tout le calcul.
    const helpers = ON_PAGE ? threads : threads - 1;
    let runTask: NonNullable<Exports["tinyasr_web_task"]> = () => { throw new Error("étape parallèle avant le démarrage du moteur"); };
    const parallelFor = (count: number, task: number, context: number): void => {
      // après un échec, l'état de la bibliothèque n'est plus sûr : chaque reconnaissance le dit au lieu de mal finir
      if (Atomics.load(control, CONTROL.failed)) throw new Error(STOPPED);
      control[CONTROL.count] = count;
      control[CONTROL.task] = task;
      control[CONTROL.context] = context;
      Atomics.store(control, CONTROL.next, 0);
      Atomics.store(control, CONTROL.done, 0);
      Atomics.add(control, CONTROL.step, 1);
      Atomics.notify(control, CONTROL.step);
      let failure: unknown;
      if (!ON_PAGE) {
        try {
          while (!Atomics.load(control, CONTROL.failed)) {
            const index = Atomics.add(control, CONTROL.next, 1);
            if (index >= count) break;
            runTask(task, context, index);
          }
        } catch (error) {
          failure = error;
          Atomics.store(control, CONTROL.failed, 1);
        }
      }
      // Chaque auxiliaire rend compte une fois par étape : le contexte de l'étape ne sert plus après ce retour.
      // La page espace ses regards : relu sans relâche, le compteur ralentit dans WebKit les auxiliaires eux-mêmes,
      // dont les propres accès au bloc de contrôle attendent alors (vingt fois plus lent, mesuré).
      for (let turn = 0, done; (done = Atomics.load(control, CONTROL.done)) < helpers; turn++) {
        if (ON_PAGE) pause();
        else if (turn > SPIN) Atomics.wait(control, CONTROL.done, done, 1);
      }
      if (Atomics.load(control, CONTROL.failed)) throw failure ?? new Error(STOPPED);
    };
    const x = (await WebAssembly.instantiate(module, { env: { memory, now, parallel_for: parallelFor } })).exports as unknown as Exports;
    if (!x.tinyasr_web_task || !x.tinyasr_web_parallel_for || !x.__tls_size) throw new Error(`${file} n'est pas un binaire à plusieurs fils`);
    runTask = x.tinyasr_web_task;
    const tlsBytes = x.__tls_size.value as number;
    const workers: Worker[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await new Promise<void>((resolve, reject) => {
        let ready = 0;
        timer = setTimeout(() => reject(new Error(`pas de réponse des fils auxiliaires en ${THREAD_START_TIMEOUT_MS / 1000} s`)), THREAD_START_TIMEOUT_MS);
        for (let k = 0; k < helpers; k++) {
          const worker = new Worker(new URL("./tinyasr_thread.js", import.meta.url), { type: "module" });
          workers.push(worker);
          worker.onerror = (event) => reject(new Error(event.message || "un fil auxiliaire n'a pas démarré"));
          worker.onmessageerror = () => reject(new Error("un fil auxiliaire n'a pas pu lire son message de démarrage"));
          worker.onmessage = () => { if (++ready === helpers) resolve(); };
          const start: ThreadStart = { module, memory, control, layout: CONTROL, spin: SPIN, stackTop: x.tinyasr_alloc(STACK_BYTES) + STACK_BYTES, tls: x.tinyasr_alloc(tlsBytes) };
          worker.postMessage(start);
        }
      });
    } catch (error) {
      for (const worker of workers) worker.terminate();
      throw error;
    } finally {
      clearTimeout(timer);
    }
    // Un auxiliaire qui meurt sans rendre compte laisserait le moteur attendre sa part sans fin. Ce message ne
    // s'écrit que si le fil du moteur est libre à ce moment-là : pendant une étape, il n'écoute rien.
    for (const worker of workers) worker.onerror = (event) => console.error("TinyASR : un fil auxiliaire s'est arrêté.", event.message);
    return new TinyAsr(file, threads, x, memory, workers);
  }

  /** Octets de la mémoire WebAssembly du moteur. */
  get memoryBytes(): number { return this.memory.buffer.byteLength; }

  /** La mémoire, relue à chaque usage : son tampon change quand elle grandit. */
  private bytes(): Uint8Array { return new Uint8Array(this.memory.buffer); }

  private alloc(bytes: number): number {
    const address = this.x.tinyasr_alloc(bytes);
    if (!address) throw new Error(`mémoire du moteur insuffisante pour ${bytes} octets`);
    return address;
  }

  /** Une chaîne de la bibliothèque (UTF-8, terminée par un zéro). */
  private text(address: number): string {
    const memory = this.bytes();
    let end = address;
    while (memory[end]) end++;
    return new TextDecoder().decode(memory.slice(address, end)); // une copie : TextDecoder refuse une mémoire partagée
  }

  /** Appelle une fonction qui rend un objet de la bibliothèque, ou 0 après avoir écrit pourquoi elle refuse. */
  private orFail(what: string, call: (error: number, errorBytes: number) => number): number {
    const error = this.alloc(ERROR_BYTES);
    try {
      this.bytes()[error] = 0;
      const made = call(error, ERROR_BYTES);
      if (!made) throw new Error(`${what} : ${this.text(error) || "raison inconnue"}`);
      return made;
    } finally {
      this.x.tinyasr_dealloc(error, ERROR_BYTES);
    }
  }

  /**
   * Charge un modèle : les octets du fichier .tzf, lus dans `asr` (`asrBytes` en tout), et le fichier de détection de
   * parole. Le modèle déjà chargé est libéré d'abord : deux modèles ne sont jamais en mémoire ensemble. Aucune
   * reconnaissance ne doit être ouverte.
   */
  async load(asr: ReadableStream<Uint8Array>, asrBytes: number, vad: Uint8Array): Promise<void> {
    this.free();
    const { x } = this;
    const address = this.alloc(asrBytes);
    try {
      let at = 0;
      const reader = asr.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (at + value.length > asrBytes) {
          await reader.cancel().catch(() => {});
          throw new Error(`modèle plus gros qu'annoncé (${asrBytes} octets)`);
        }
        this.bytes().set(value, address + at);
        at += value.length;
      }
      if (at !== asrBytes) throw new Error(`modèle de ${at} octets au lieu de ${asrBytes}`);
      const vadAddress = this.alloc(vad.length);
      try {
        this.bytes().set(vad, vadAddress);
        this.models = this.orFail("modèle refusé", (error, errorBytes) => x.tinyasr_load(address, asrBytes, vadAddress, vad.length, error, errorBytes));
      } finally {
        x.tinyasr_dealloc(vadAddress, vad.length);
      }
    } finally {
      x.tinyasr_dealloc(address, asrBytes);
    }
    this.alive++;
    this.loads++;
    if (this.parallel) x.tinyasr_set_parallel_for(this.models, this.parallel, 0, this.threads);
  }

  /** Libère le modèle chargé, s'il y en a un. */
  free(): void {
    if (!this.models) return;
    this.x.tinyasr_free(this.models);
    this.models = 0;
    this.alive--;
  }

  /** Les langues du modèle chargé, telles que son fichier les nomme (« fr », « zh-Hans »…). */
  languages(): string[] {
    const { x, models } = this;
    return Array.from({ length: x.tinyasr_lang_count(models) }, (_, index) => this.text(x.tinyasr_lang(models, index)));
  }

  /** Ouvre la reconnaissance d'un audio dans `language`, une langue du modèle chargé. Rend sa poignée. */
  open(language: string, beam: number): number {
    const code = new TextEncoder().encode(`${language}\0`);
    const address = this.alloc(code.length);
    try {
      this.bytes().set(code, address);
      return this.orFail("reconnaissance refusée", (error, errorBytes) => this.x.tinyasr_file_new(this.models, address, beam, error, errorBytes));
    } finally {
      this.x.tinyasr_dealloc(address, code.length);
    }
  }

  /** Le code que le modèle donne à la langue d'une reconnaissance. */
  languageOf(file: number): string { return this.text(this.x.tinyasr_file_lang(file)); }

  /** Remet de l'audio (16 kHz mono) à une reconnaissance. */
  push(file: number, audio: Float32Array): void {
    if (!audio.length) return;
    const bytes = Math.min(audio.length, PUSH_SAMPLES) * 4;
    const address = this.alloc(bytes);
    try {
      for (let at = 0; at < audio.length; at += PUSH_SAMPLES) {
        const part = audio.subarray(at, at + PUSH_SAMPLES);
        new Float32Array(this.memory.buffer, address, part.length).set(part);
        this.x.tinyasr_file_push(file, address, part.length);
      }
    } finally {
      this.x.tinyasr_dealloc(address, bytes);
    }
  }

  /** Dit qu'il n'y aura plus d'audio : les dernières phrases peuvent sortir. */
  finish(file: number): void { this.x.tinyasr_file_finish(file); }

  /** La phrase suivante, ou null : il faut plus d'audio, ou tout est sorti (après finish). */
  next(file: number): Unit[] | null {
    const json = this.x.tinyasr_file_next(file);
    return json ? (JSON.parse(this.text(json)) as Unit[]) : null;
  }

  /** Où commence la phrase suivante, en secondes : tout ce qui précède est rendu. */
  position(file: number): number { return this.x.tinyasr_file_position(file); }

  close(file: number): void { this.x.tinyasr_file_free(file); }
}
