// Le transcripteur (src/engine/asr.ts) et ses fichiers annexes, sans ONNX Runtime ni binaire de TinyASR : ort.ts est
// remplacé par une doublure minimale, le temps de ces tests (r1-z01-005, r1-z01-012).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { afterEach, test } from "node:test";

const ORT_STUB = `data:text/javascript,${encodeURIComponent(`
export class Tensor { constructor(type, data, dims) { this.type = type; this.data = data; this.dims = dims; } dispose() {} }
export const env = { wasm: {} };
export const ORT_DIR = "/vendor/ort/";
`)}`;
registerHooks({
  resolve(specifier, context, next) {
    const resolved = next(specifier, context);
    return /\/src\/engine\/ort\.ts$/.test(resolved.url) ? { url: ORT_STUB, shortCircuit: true } : resolved;
  },
});
const { closeCut, LAG_SECONDS, resumePoint, textOf, wordsOf } = await import("../../src/engine/asr.ts");
const { guarded, TinyAsr } = await import("../../src/engine/tinyasr.ts");

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("r1-z01-005 : le texte et les temps des mots sortent des mêmes unités, même dans une écriture sans espaces", () => {
  // Arrange : ce que TinyASR rend d'une phrase française, puis chinoise (une unité par caractère, collée à la précédente)
  const french = [{ text: "Bonjour", start: 0.25, end: 0.5 }, { text: "à", start: 0.75, end: 1 }, { text: "tous.", start: 1, end: 1.5 }];
  const chinese = [{ text: "你", start: 0.25, end: 0.5 }, { text: "好", start: 0.5, end: 0.75, join: true }, { text: "。", start: 0.75, end: 0.75, join: true }];

  // Act
  const words = wordsOf(french, 10);
  const joined = wordsOf(chinese);

  // Assert : le texte a autant de mots séparés par des espaces que de mots horodatés, sur quoi compte le découpage aux pauses
  assert.equal(textOf(words), "Bonjour à tous.");
  assert.deepEqual(words.map((word) => [word.start, word.end]), [[10.25, 10.5], [10.75, 11], [11, 11.5]]);
  assert.deepEqual(joined, [{ text: "你好。", start: 0.25, end: 0.75 }]);
  assert.equal(textOf(joined).split(/\s+/).length, joined.length);
  assert.deepEqual(wordsOf([]), []);
  assert.equal(textOf([]), "");
});

test("un audio coupé en pleine parole ne garde pas les points de suspension de TinyASR ; une vraie pause les garde", () => {
  // Arrange : le dernier mot finit à 19,7 s
  const cut = () => [{ text: "nous", start: 19, end: 19.25 }, { text: "avons...", start: 19.25, end: 19.75 }];
  const coupe = cut(), pause = cut(), fini = cut(), seul = [{ text: "...", start: 1, end: 1.25 }];
  fini[1].text = "avons.";

  // Act : l'audio s'arrête à 20 s (0,25 s après le mot), puis à 21 s (1,25 s après)
  closeCut(coupe, 20);
  closeCut(pause, 21);
  closeCut(fini, 21);
  closeCut(seul, 1.5);
  closeCut([], 20);

  // Assert
  assert.equal(textOf(coupe), "nous avons");
  assert.equal(textOf(pause), "nous avons...");
  assert.equal(textOf(fini), "nous avons.", "le point d'une phrase finie reste");
  assert.equal(textOf(seul), "...", "un mot fait des seuls points n'est pas vidé");
});

test("un audio coupé avant 0,48 s de silence ne garde pas le point de TinyASR ; après ce silence, ou à la fin d'un fichier, il reste", () => {
  // Arrange : le dernier mot finit à 17,75 s
  const said = () => [{ text: "coco", start: 17, end: 17.25 }, { text: "javanais.", start: 17.25, end: 17.75 }];
  const cut = said(), breath = said(), paused = said(), whole = said(), asked = said(), figure = [{ text: "3.5.", start: 17, end: 17.75 }];
  asked[1].text = "javanais ?";

  // Act : l'audio s'arrête 0,1 s après le mot, 0,3 s après, 0,5 s après ; puis 0,1 s après, à la fin d'un fichier
  closeCut(cut, 17.85);
  closeCut(breath, 18.05);
  closeCut(paused, 18.25);
  closeCut(whole, 17.85, true);
  closeCut(asked, 17.85);
  closeCut(figure, 17.85);

  // Assert
  assert.equal(textOf(cut), "coco javanais", "sans pause, la phrase n'est pas finie : la suite arrive");
  assert.equal(textOf(breath), "coco javanais", "une respiration n'est pas une fin de phrase");
  assert.equal(textOf(paused), "coco javanais.");
  assert.equal(textOf(whole), "coco javanais.", "un fichier qui finit là finit sa phrase");
  assert.equal(textOf(asked), "coco javanais ?", "seul le point est posé par la bibliothèque");
  assert.equal(textOf(figure), "3.5", "le point d'un nombre n'est pas celui qui ferme");
});

test("le point que TinyASR ajoute après un point japonais ou chinois est retiré ; les autres fins de phrase restent", () => {
  // Arrange : le modèle japonais écrit « 。 », que la bibliothèque ne tient pas pour une fin de phrase : elle ajoute « . »,
  // ou « ... » quand l'audio s'arrête en pleine phrase
  const japanese = [{ text: "価値があります。.", start: 2.5, end: 5.5 }];
  const cut = [{ text: "価値があります。...", start: 2.5, end: 5.5 }];
  const chinese = [{ text: "你", start: 0.25, end: 0.5 }, { text: "好", start: 0.5, end: 0.75, join: true }, { text: "！.", start: 0.75, end: 0.75, join: true }];

  // Act, Assert
  assert.equal(textOf(wordsOf(japanese)), "価値があります。");
  assert.equal(textOf(wordsOf(cut)), "価値があります。");
  assert.equal(textOf(wordsOf(chinese)), "你好！");
  assert.equal(textOf(wordsOf([{ text: "Fin.", start: 0, end: 1 }])), "Fin.");
  assert.equal(textOf(wordsOf([{ text: "Et...", start: 0, end: 1 }])), "Et...");
  assert.equal(textOf(wordsOf([{ text: "3.5.", start: 0, end: 1 }])), "3.5.");
});

test("le point japonais ou chinois d'un audio coupé avant 0,48 s de silence est retiré ; après ce silence, ou à la fin d'un fichier, il reste", () => {
  // Arrange : sur un audio coupé en pleine phrase, ces modèles écrivent eux-mêmes « 。 » ; le dernier mot finit à 5,5 s
  const said = () => [{ text: "散策する。", start: 2.5, end: 5.5 }];
  const cut = said(), paused = said(), whole = said(), asked = [{ text: "散策する？", start: 2.5, end: 5.5 }], alone = [{ text: "。", start: 5.25, end: 5.5 }];

  // Act : l'audio s'arrête 0,3 s après le mot, 0,5 s après ; puis 0,3 s après, à la fin d'un fichier
  closeCut(cut, 5.8);
  closeCut(paused, 6);
  closeCut(whole, 5.8, true);
  closeCut(asked, 5.8);
  closeCut(alone, 5.8);

  // Assert
  assert.equal(textOf(cut), "散策する", "sans pause, la phrase n'est pas finie : la suite arrive");
  assert.equal(textOf(paused), "散策する。");
  assert.equal(textOf(whole), "散策する。", "un fichier qui finit là finit sa phrase");
  assert.equal(textOf(asked), "散策する？", "seul le point est retiré");
  assert.equal(textOf(alone), "。", "un mot fait du seul point n'est pas vidé");
});

const milliseconds = (seconds: number): number => Math.round(seconds * 1000);

test("une reconnaissance fermée repart 0,32 s avant le point où TinyASR place la suite, sans remonter avant la fin du dernier mot lu", () => {
  // Arrange : deux mots, dont le dernier finit à `end`
  const units = (end: number) => [{ text: "nous", start: end - 1, end: end - 0.5 }, { text: "avons", start: end - 0.5, end }];

  // Act, Assert : la suite est placée 0,52 s après le dernier mot ; le mot suivant a pu commencer 0,32 s avant ce point
  assert.equal(milliseconds(resumePoint(units(16.88), 17.4)), 17_080);
  // placée 0,28 s après le dernier mot : ce mot, déjà rendu, n'est pas relu
  assert.equal(resumePoint(units(20), 20.28), 20);
  // placée après une pause de 3 s : la reprise reste dans la pause
  assert.equal(milliseconds(resumePoint(units(6.76), 9.76)), 9_440);
});

test("un morceau d'un seul mot écrit jusqu'à sa limite, comme 20 s de parole chinoise ou japonaise sans pause, reprend à cette limite", () => {
  // Arrange : une unité par caractère, collée à la précédente ; la dernière finit 0,28 s avant la limite du morceau
  const units = [{ text: "神", start: 0.5, end: 10 }, { text: "医", start: 10, end: 19.72, join: true }];

  // Act, Assert : TinyASR, qui ne coupe qu'entre deux mots, a écrit ce morceau jusqu'au bout ; rien n'est à relire
  assert.equal(resumePoint(units, 20), 20);
  // de même quand la dernière unité finit 0,32 s avant la limite, l'autre écart mesuré sur un tel morceau
  assert.equal(resumePoint(units, 20.04), 20.04);
  // le même morceau fini par une pause, que TinyASR attend 0,48 s (0,44 s à une trame près) : la reprise est dans la pause
  assert.equal(milliseconds(resumePoint(units, 20.16)), 19_840);
  assert.equal(milliseconds(resumePoint(units, 20.25)), 19_930);
  // deux mots : TinyASR a pu couper entre eux, la reprise ne dépasse pas la fin du dernier
  assert.equal(resumePoint([units[0], { ...units[1], join: false }], 20), 19.72);
});

test("le retard d'écriture retranché à la reprise est celui que la bibliothèque intégrée retranche des temps des mots", () => {
  const source = readFileSync(new URL("../../vendor/tinyasr/src/text.rs", import.meta.url), "utf8");

  assert.match(source, new RegExp(`^const LAG: f64 = ${LAG_SECONDS};$`, "m"));
});

test("un binaire qui s'est arrêté n'est plus rappelé : chaque appel suivant rend l'erreur de cet arrêt", () => {
  // Arrange : une fonction du binaire s'arrête sur une instruction interdite, comme à court de mémoire
  let calls = 0;
  const state: { stopped: Error | null } = { stopped: null };
  const stopped = (): Error | null => state.stopped;
  const binary = {
    tinyasr_version: () => { calls++; return 10; },
    tinyasr_file_next: () => { calls++; throw new WebAssembly.RuntimeError("unreachable"); },
  };
  const x = guarded(binary as unknown as Parameters<typeof guarded>[0], state);

  // Act, Assert : avant l'arrêt, les appels passent
  assert.equal(x.tinyasr_version(), 10);
  assert.equal(stopped(), null);
  assert.throws(() => x.tinyasr_file_next(1), /le moteur de transcription s'est arrêté/);
  assert.ok(stopped()?.cause instanceof WebAssembly.RuntimeError, "l'erreur dit en clair l'arrêt, et garde sa cause");
  // après : l'état du binaire n'est plus sûr, plus rien ne lui est demandé
  assert.throws(() => x.tinyasr_version(), (error) => error === stopped());
  assert.equal(calls, 2);
});

test("r1-z01-012 : le binaire du moteur absent (404) donne une erreur qui nomme le fichier et le statut", async () => {
  globalThis.fetch = async () => new Response("<html>introuvable</html>", { status: 404, statusText: "Not Found" });
  await assert.rejects(TinyAsr.open("/vendor/tinyasr/", 1), (e: Error) => e.message.includes("tinyasr-relaxed.wasm") && e.message.includes("404"));
});

test("r1-z02-010 : deux chargements simultanés du modèle de voix n'en créent qu'un", async () => {
  // Arrange : un VoiceModel.load lent, compté
  const { ModelHost } = await import("../../src/engine/host.ts");
  const { VoiceModel } = await import("../../src/engine/speaker.ts");
  const realLoad = VoiceModel.load;
  let loads = 0;
  VoiceModel.load = (async () => {
    loads++;
    await new Promise((resolve) => setTimeout(resolve, 10));
    return { source: "opfs", loadMs: 1, initMs: 1 };
  }) as never;
  try {
    const host = new ModelHost();
    const options = { dir: "/m/", manifest: { files: {} }, threads: 1 } as never;

    // Act
    await Promise.all([host.loadVoice(options), host.loadVoice(options)]);

    // Assert
    assert.equal(loads, 1);
  } finally {
    VoiceModel.load = realLoad;
  }
});

test("r1-z02-013 : un worker qui démarre sans jamais répondre ne bloque pas le chargement", async (context) => {
  // Arrange : un worker muet, ni réponse ni erreur
  const { openModels, WORKER_START_TIMEOUT_MS } = await import("../../src/engine/engine.ts");
  let terminated = false;
  class MuteWorker extends EventTarget {
    postMessage(): void {}
    terminate(): void { terminated = true; }
  }
  const realWorker = globalThis.Worker;
  Object.defineProperty(globalThis, "Worker", { value: MuteWorker, configurable: true, writable: true });
  context.mock.timers.enable({ apis: ["setTimeout"] });
  try {
    // Act
    let outcome = "pending";
    void openModels("worker").then(() => (outcome = "resolved"), (e: Error) => (outcome = `rejected: ${e.message}`));
    for (let i = 0; i < 20; i++) await Promise.resolve();
    context.mock.timers.tick((WORKER_START_TIMEOUT_MS ?? 0) + 1);
    for (let i = 0; i < 20; i++) await Promise.resolve();

    // Assert
    assert.match(outcome, /^rejected: .*n'a pas démarré/);
    assert.equal(terminated, true, "le worker muet est arrêté");
  } finally {
    context.mock.timers.reset();
    Object.defineProperty(globalThis, "Worker", { value: realWorker, configurable: true, writable: true });
  }
});
