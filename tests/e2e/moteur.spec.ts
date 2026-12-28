// Le moteur TinyASR dans le navigateur : le binaire qui tourne et ses fils, le repli sur la page, les modèles en
// mémoire, ce qui est lu et téléchargé, et le garde réseau vu depuis un worker du moteur.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  chooseImportFile, chooseLanguage, engine, engineState, expectNoOffsiteRequests, forbidOffsiteRequests, ISOLATED, MAX_WER, openReady, PLAIN,
  recognize, references, sequenceWav, serverJournal, withholdFile,
} from "../support/app.ts";
import { wavSamples } from "../support/wav.ts";
import { wer, words } from "../support/wer.ts";
import { SHARED_MEMORY_PAGES, WASM_PAGE_BYTES } from "../../src/engine/tinyasr_shared.ts";

type Model = { vad: string; languages: Record<string, { file: string; code: string }>; files: Record<string, { size: number }> };
const MODEL = JSON.parse(readFileSync(new URL("../../app/assets/model.json", import.meta.url), "utf8")) as Model;
const CLIP = "fr-courte.wav";

/** Où tourne le moteur : dans un worker, ou sur la page. */
const engineWhere = (page: Page): Promise<string> => page.evaluate(() => (globalThis as unknown as { ouiDire: { speech: { where: string } } }).ouiDire.speech.where);

/** Empêche le worker du moteur de démarrer : le moteur se replie sur la page. */
async function withoutWorker(page: Page): Promise<void> {
  await page.route("**/js/engine/engine_worker.js", (route) => route.abort());
}

test.describe("binaire et fils", () => {
  // sans en-têtes du serveur, c'est le service worker qui isole la page : bloqué, la page de l'origine simple n'est pas isolée
  test.use({ serviceWorkers: "block" });

  const CASES = [
    { name: "page isolée, moteur dans un worker", origin: ISOLATED, where: "worker", threaded: true },
    { name: "page sans isolation, moteur dans un worker", origin: PLAIN, where: "worker", threaded: false },
    { name: "page isolée, moteur replié sur la page", origin: ISOLATED, where: "page", threaded: true },
    { name: "page sans isolation, moteur replié sur la page", origin: PLAIN, where: "page", threaded: false },
  ];

  for (const { name, origin, where, threaded } of CASES) {
    test(`${name} : le binaire et les fils annoncés sont ceux qui calculent`, async ({ page }, testInfo) => {
      // Arrange
      if (where === "page") await withoutWorker(page);
      await openReady(page, origin);

      // Act
      const { text, milliseconds } = await recognize(page, CLIP, "fr");

      // Assert : plusieurs fils et le binaire à mémoire partagée en page isolée, un fil et le binaire simple sinon
      const state = await engineState(page);
      console.log(`[${testInfo.project.name}] ${name} : ${state.binary}, ${state.threads} fil(s), ${Math.round(milliseconds)} ms pour 10,5 s, mémoire ${Math.round(state.memoryBytes / 1048576)} Mio`);
      expect(await engineWhere(page)).toBe(where);
      expect(await page.evaluate(() => crossOriginIsolated)).toBe(threaded);
      expect(state.binary).toMatch(threaded ? /^tinyasr-mt(-relaxed)?\.wasm$/ : /^tinyasr(-relaxed)?\.wasm$/);
      if (threaded) expect(state.threads, "aucun repli silencieux sur un seul fil").toBeGreaterThan(1);
      else expect(state.threads).toBe(1);
      expect((await engine(page)).threads, "l'app annonce les fils qui calculent").toBe(state.threads);
      expect(wer(references[CLIP].text, text), `texte obtenu : ${text}`).toBeLessThanOrEqual(MAX_WER);
    });
  }

  test("replié sur une page isolée, où dormir est interdit, le moteur garde la vitesse de ses fils", async ({ page, context }, testInfo) => {
    // Arrange : le même extrait, moteur dans un worker
    await openReady(page, ISOLATED);
    await recognize(page, CLIP, "fr");
    const inWorker = (await recognize(page, CLIP, "fr")).milliseconds;

    // Act : puis moteur sur la page
    const fallback = await context.newPage();
    await withoutWorker(fallback);
    await openReady(fallback, ISOLATED);
    await recognize(fallback, CLIP, "fr");
    const onPage = (await recognize(fallback, CLIP, "fr")).milliseconds;

    // Assert : une page qui attend ses fils sans relâche les ralentit vingt fois dans WebKit ; ici, le même ordre de grandeur
    console.log(`[${testInfo.project.name}] 10,5 s d'audio : ${Math.round(inWorker)} ms dans un worker, ${Math.round(onPage)} ms sur la page`);
    expect(await engineWhere(fallback)).toBe("page");
    expect(onPage).toBeLessThan(Math.max(4 * inWorker, 1000));
  });

  test.describe("fils auxiliaires en panne", () => {
    test.afterEach(({ request }) => withholdFile(request, ""));

    for (const where of ["worker", "page"]) {
      test(`si les fils auxiliaires ne démarrent pas, le moteur (${where}) tourne sur un fil et le dit`, async ({ page, request }) => {
        // Arrange : le script des fils auxiliaires est introuvable
        const errors: string[] = [];
        page.on("console", (message) => {
          if (message.type() === "error") errors.push(message.text());
        });
        if (where === "page") await withoutWorker(page);
        await withholdFile(request, "/js/engine/tinyasr_thread.js");

        // Act
        await openReady(page, ISOLATED);
        const { text } = await recognize(page, CLIP, "fr");

        // Assert : un fil, annoncé comme tel, et l'échec écrit dans la console
        const state = await engineState(page);
        expect(await engineWhere(page)).toBe(where);
        expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);
        expect([state.threads, (await engine(page)).threads]).toEqual([1, 1]);
        expect(state.binary).toMatch(/^tinyasr(-relaxed)?\.wasm$/);
        expect(errors.join("\n")).toContain("les fils auxiliaires n'ont pas démarré");
        expect(wer(references[CLIP].text, text), `texte obtenu : ${text}`).toBeLessThanOrEqual(MAX_WER);
      });
    }
  });

  test("sous un plafond de mémoire inférieur au besoin, le moteur s'arrête et l'app en donne la raison, sans rester en chargement", async ({ page }) => {
    // Arrange : la mémoire partagée est créée avec un plafond de 80 Mio ; le binaire l'accepte, il ne fixe qu'un maximum
    await page.route("**/js/engine/tinyasr_shared.js", async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replace(/maximum: \d+/, "maximum: 1280") });
    });

    // Act
    await page.goto(ISOLATED);

    // Assert
    await expect(page.locator("#status")).toHaveText("Le modèle n'a pas pu être chargé.", { timeout: 120_000 });
    await expect(page.locator("#failure")).toContainText("mémoire insuffisante");
  });

  test("après un arrêt du binaire en pleine transcription, faute de mémoire, l'appel suivant rouvre un moteur et transcrit", async ({ page }, testInfo) => {
    // Arrange : un plafond de 96 Mio laisse ouvrir le moteur et reconnaître un extrait court (89 Mio), mais pas
    // recevoir une tranche de 300 s d'audio, remise d'un bloc : 18 Mio de plus
    await page.route("**/js/engine/tinyasr_shared.js", async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replace(/maximum: \d+/, "maximum: 1536") });
    });
    const clip = wavSamples(readFileSync(new URL("../fixtures/audio/fr-deux-voix.wav", import.meta.url)));
    await openReady(page, ISOLATED);
    const opened = await engineState(page);

    // Act : un audio de 323 s est confié au moteur, puis l'extrait court
    const failure = await page.evaluate(async (encoded) => {
      type Engine = { transcribe(audio: Float32Array, options: { language: string }): Promise<unknown> };
      const { speech } = (globalThis as unknown as { ouiDire: { speech: Engine } }).ouiDire;
      const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
      const once = Float32Array.from(new Int16Array(bytes.buffer), (sample) => sample / 32768);
      const audio = new Float32Array(once.length * 9);
      for (let turn = 0; turn < 9; turn++) audio.set(once, turn * once.length);
      try {
        await speech.transcribe(audio, { language: "fr" });
        return "aucune erreur";
      } catch (error) {
        return error instanceof Error ? error.message : String(error);
      }
    }, clip.toString("base64"));
    const { text } = await recognize(page, CLIP, "fr");

    // Assert : l'arrêt est dit en clair ; le binaire arrêté refuse tout appel, le texte vient donc d'un moteur rouvert
    const state = await engineState(page);
    console.log(`[${testInfo.project.name}] arrêt puis réouverture : « ${failure} » ; mémoire ${Math.round(opened.memoryBytes / 1048576)} Mio à l'ouverture, ${Math.round(state.memoryBytes / 1048576)} Mio dans le moteur rouvert ; ${state.threads} fil(s)`);
    expect(failure).toContain("le moteur de transcription s'est arrêté");
    expect(wer(references[CLIP].text, text), `texte obtenu : ${text}`).toBeLessThanOrEqual(MAX_WER);
    expect([state.binary, state.threads, state.model]).toEqual([opened.binary, opened.threads, opened.model]);
    expect(state.memoryBytes).toBeLessThanOrEqual(1536 * WASM_PAGE_BYTES);
  });

  test("le diagnostic affiche les fils réellement utilisés", async ({ page, context }) => {
    // deux fils demandés en page isolée : deux utilisés
    await page.goto(`${ISOLATED}diagnostic.html?threads=2`);
    await expect(page.getByRole("status")).toHaveText("Prêt pour la mesure", { timeout: 120_000 });
    await expect(page.locator("#diag-threads-requested")).toHaveText("2");
    await expect(page.locator("#diag-threads")).toHaveText("2");

    // les mêmes demandés sans isolation : un seul utilisé, et la page le dit
    const plain = await context.newPage();
    await plain.goto(`${PLAIN}diagnostic.html?threads=2`);
    await expect(plain.getByRole("status")).toHaveText("Prêt pour la mesure", { timeout: 120_000 });
    await expect(plain.locator("#diag-isolated")).toHaveText("non");
    await expect(plain.locator("#diag-threads-requested")).toHaveText("2");
    await expect(plain.locator("#diag-threads")).toHaveText("1");
  });

  test("le garde réseau des tests voit une requête partie d'un worker du moteur", async ({ page, context }) => {
    // Arrange : le garde, puis l'app et une transcription, sans rien qui sorte du poste
    const offsite = await forbidOffsiteRequests(context);
    await openReady(page, ISOLATED);
    await recognize(page, CLIP, "fr");

    // Act, Assert : les deux témoins, celui de la page et celui d'un worker du moteur, sont les seuls consignés
    await expectNoOffsiteRequests(page, offsite);
    expect(offsite.map((url) => new URL(url).hostname)).toEqual(["temoin.hf.co", "temoin-moteur.hf.co"]);
  });
});

for (const { name, origin } of [{ name: "à plusieurs fils", origin: ISOLATED }, { name: "à un fil", origin: PLAIN }]) {
  test.describe(`modèles en mémoire, ${name}`, () => {
    test.use({ serviceWorkers: "block" });

    test("tous les modèles chargés tour à tour dans le même worker : un seul reste en mémoire, et la mémoire se stabilise", async ({ page }, testInfo) => {
      // Arrange
      await openReady(page, origin);
      const silence = (language: string) => page.evaluate(async (code) => {
        type Engine = { transcribeChunk(audio: Float32Array, options: { language: string }): Promise<{ text: string }> };
        await (globalThis as unknown as { ouiDire: { speech: Engine } }).ouiDire.speech.transcribeChunk(new Float32Array(16000), { language: code });
      }, language);
      const memory: number[] = [];
      let loads = (await engineState(page)).loads;
      let loaded = (await engineState(page)).model;

      // Act : trois tours des quatorze langues
      for (let round = 0; round < 3; round++) {
        for (const [language, { file, code }] of Object.entries(MODEL.languages)) {
          await silence(language);
          const state = await engineState(page);
          // Assert : le modèle de la langue, lui seul ; un chargement seulement quand le fichier change
          if (file !== loaded) loads++;
          loaded = file;
          expect([state.model, state.models, state.loads], language).toEqual([file, 1, loads]);
          expect(state.modelLanguages, language).toContain(code);
          expect(state.recognized, language).toBe(code);
        }
        memory.push((await engineState(page)).memoryBytes);
      }

      // Assert : la mémoire WebAssembly n'a pas grandi après le premier tour, et reste sous le plafond du binaire à plusieurs fils
      console.log(`[${testInfo.project.name}] ${name} : mémoire du moteur après chaque tour : ${memory.map((bytes) => `${Math.round(bytes / 1048576)} Mio`).join(", ")} ; ${loads} chargements`);
      expect(await engineWhere(page)).toBe("worker");
      expect(memory[2], "la mémoire ne grandit plus d'un tour à l'autre").toBe(memory[1]);
      expect(memory[1]).toBe(memory[0]);
      expect(memory[2]).toBeLessThanOrEqual(SHARED_MEMORY_PAGES.maximum * WASM_PAGE_BYTES);
    });
  });
}

test.describe("ce qui est lu et téléchargé", () => {
  test.use({ serviceWorkers: "block" });

  test("au premier lancement, deux fichiers du modèle au plus sont téléchargés à la fois, et ceux qui servent tout de suite d'abord", async ({ page }) => {
    // Arrange : compter les téléchargements du modèle en cours
    let active = 0, most = 0;
    const asked: string[] = [];
    const isModel = (url: string) => url.includes("/models/tinyasr/");
    page.on("request", (request) => {
      if (!isModel(request.url())) return;
      asked.push(request.url().slice(request.url().indexOf("/models/tinyasr/") + "/models/tinyasr/".length));
      most = Math.max(most, ++active);
    });
    const done = (request: { url(): string }) => void (isModel(request.url()) && active--);
    page.on("requestfinished", done);
    page.on("requestfailed", done);

    // Act
    await openReady(page, ISOLATED);

    // Assert
    expect(most, "téléchargements simultanés").toBe(2);
    expect(asked.slice(0, 2).sort()).toEqual([MODEL.vad, MODEL.languages.fr.file].sort());
    expect([...asked].sort(), "chaque fichier une fois").toEqual(Object.keys(MODEL.files).sort());
    expect(active).toBe(0);
  });

  test("à l'ouverture comme au changement de langue, seuls la détection de parole et le modèle de la langue sont lus", async ({ page, context }) => {
    // Arrange : un premier lancement met les douze fichiers sur l'appareil. Puis une seconde page, moteur sur la page,
    // où la lecture du stockage se voit : chaque fichier du modèle a sa taille. (Pas de rechargement : service worker
    // bloqué, le WebKit de Playwright vide la Cache API quand la page se recharge.)
    const sizes = Object.fromEntries(Object.entries(MODEL.files).map(([file, { size }]) => [size, file]));
    await openReady(page, ISOLATED);
    const opened = await context.newPage();
    await withoutWorker(opened);
    await opened.addInitScript(() => {
      const read: number[] = [];
      Object.assign(window, { bytesRead: read });
      for (const owner of [Blob.prototype, Response.prototype]) {
        const original = owner.arrayBuffer;
        owner.arrayBuffer = async function (this: Blob & Response) {
          const buffer = await original.call(this);
          read.push(buffer.byteLength);
          return buffer;
        };
      }
    });
    const modelFilesRead = async (): Promise<string[]> => {
      const read = await opened.evaluate(() => (window as unknown as { bytesRead: number[] }).bytesRead.splice(0));
      return read.map((bytes) => sizes[bytes]).filter(Boolean).sort();
    };

    // Act, Assert : à l'ouverture, deux fichiers lus sur douze, et aucun retéléchargé
    await openReady(opened, ISOLATED);
    expect(await engineWhere(opened)).toBe("page");
    expect((await engine(opened)).source).toMatch(/^(opfs|cache)$/);
    expect(await modelFilesRead()).toEqual([MODEL.languages.fr.file, MODEL.vad].sort());

    // Act, Assert : au changement de langue, le seul modèle de la nouvelle langue ; la détection de parole n'est pas relue
    await chooseLanguage(opened, "ja");
    await recognize(opened, "langues/ja.wav", "ja");
    expect(await modelFilesRead()).toEqual([MODEL.languages.ja.file]);
    expect((await engineState(opened)).models, "le modèle précédent est libéré").toBe(1);
    await recognize(opened, "langues/de.wav", "de");
    expect(await modelFilesRead()).toEqual([MODEL.languages.de.file]);
    await recognize(opened, CLIP, "fr");
    expect(await modelFilesRead(), "le français est dans le fichier de l'allemand, déjà chargé").toEqual([]);
  });
});

test("le précache du service worker ne contient aucun fichier de modèle, et le modèle n'est téléchargé qu'une fois", async ({ page, request }) => {
  // Arrange : l'app servie sans en-têtes, comme sur GitHub Pages ; le service worker la garde en cache
  const before = (await serverJournal(request)).length;
  await openReady(page, PLAIN);
  await expect(page.locator("#status")).toHaveText("Prête, hors connexion.");

  // Act : ce que le service worker a gardé
  const kept = await page.evaluate(async () => {
    const names = (await caches.keys()).filter((name) => name.startsWith("oui-dire-tiny-app-"));
    return (await Promise.all(names.map(async (name) => (await (await caches.open(name)).keys()).map((entry) => new URL(entry.url).pathname)))).flat();
  });

  // Assert : l'app et le binaire du moteur y sont, aucun modèle
  const state = await engineState(page);
  expect(kept.length).toBeGreaterThan(20);
  expect(kept.filter((path) => /\/models\/|\.tzf|\.onnx|\.gz$/.test(path))).toEqual([]);
  expect(kept, "le binaire qui tourne est gardé pour le hors connexion").toContain(`/oui-dire-tiny/vendor/tinyasr/${state.binary}`);
  const served = (await serverJournal(request)).slice(before).map(({ path }) => path).filter((path) => path.includes("/models/tinyasr/"));
  expect(served.length, "chaque fichier du modèle servi une seule fois").toBe(Object.keys(MODEL.files).length);
  expect(new Set(served).size).toBe(served.length);
});

test("un fichier importé donne le même texte que la dictée directe du moteur, et le moteur reste celui du français", async ({ page }) => {
  await openReady(page, ISOLATED);

  await chooseImportFile(page, `audio/${CLIP}`);
  await expect(page.locator("#view-session")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("#session-catch-up")).toBeHidden({ timeout: 120_000 });
  const imported = await page.locator("#session-text").innerText();
  const { text } = await recognize(page, CLIP, "fr");

  expect(imported).toBe(text);
  expect((await engineState(page)).model).toBe(MODEL.languages.fr.file);
});

test("une reconnaissance fermée par un changement de langue reprend avant la coupe de TinyASR : le mot commencé avant cette coupe n'est pas perdu", async ({ page }, testInfo) => {
  // Arrange : trois phrases. La troisième suit la deuxième à 0,1 s : TinyASR coupe d'office entre les deux, et sa
  // coupe tombe après le début de « Maintenant », premier mot de la troisième
  const long = sequenceWav([CLIP, { file: CLIP, from: 0.5, to: 7 }, { file: "fr-une-voix.wav", from: 0.6, to: 17.36 }], 0.1);
  const english = readFileSync(new URL("../fixtures/audio/langues/en.wav", import.meta.url));
  await openReady(page, ISOLATED);

  // Act : le même audio, d'un seul tenant, puis interrompu par un énoncé anglais quand la première phrase est rendue.
  // La deuxième est alors déjà lue : la reconnaissance, fermée par le changement de modèle, reprend à la troisième
  const { whole, resumed, loads } = await page.evaluate(async ([audio, other]) => {
    type Segment = { start: number; end: number; text: string };
    type Engine = {
      transcribe(audio: Float32Array, options: { language: string; onSegment?: (segment: Segment) => Promise<void> }): Promise<Segment[]>;
      transcribeChunk(audio: Float32Array, options: { language: string }): Promise<{ text: string }>;
      state(): Promise<{ loads: number }>;
    };
    const { speech } = (globalThis as unknown as { ouiDire: { speech: Engine } }).ouiDire;
    const samples = (encoded: string): Float32Array => {
      const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
      return Float32Array.from(new Int16Array(bytes.buffer), (sample) => sample / 32768);
    };
    const plain = ({ start, end, text }: Segment): Segment => ({ start, end, text });
    const whole = await speech.transcribe(samples(audio), { language: "fr" });
    const before = (await speech.state()).loads;
    let interrupted = false;
    const resumed = await speech.transcribe(samples(audio), {
      language: "fr",
      onSegment: async (segment) => {
        if (interrupted || !segment.text) return;
        interrupted = true;
        await speech.transcribeChunk(samples(other), { language: "en" });
      },
    });
    return { whole: whole.map(plain), resumed: resumed.map(plain), loads: (await speech.state()).loads - before };
  }, [wavSamples(long.buffer).toString("base64"), wavSamples(english).toString("base64")] as const);

  // Assert : le modèle anglais a remplacé le français, qui a été rechargé pour la suite
  const spoken = resumed.filter((segment) => segment.text);
  console.log(`[${testInfo.project.name}] reprise après un changement de langue : ${spoken.map((segment) => `${segment.start.toFixed(2)}-${segment.end.toFixed(2)} s « ${segment.text} »`).join(" | ")}`);
  expect(loads).toBe(2);
  expect(whole.length).toBe(3);
  expect(spoken.length).toBe(3);
  // la troisième phrase commence par les mêmes mots que sans interruption, « Maintenant » compris
  expect(words(whole[2].text).slice(0, 3)).toEqual(["maintenant", "largement", "disponible"]);
  expect(words(spoken[2].text).slice(0, 3)).toEqual(words(whole[2].text).slice(0, 3));
  // rien n'est perdu ni doublé ailleurs : les deux premières phrases sont les mêmes, la troisième a autant de mots
  expect(spoken.slice(0, 2).map((segment) => segment.text)).toEqual(whole.slice(0, 2).map((segment) => segment.text));
  expect(words(spoken[2].text).length).toBe(words(whole[2].text).length);
  // les segments se suivent sans trou, jusqu'à la fin de l'audio
  for (const [index, segment] of resumed.entries()) if (index) expect(segment.start, segment.text).toBe(resumed[index - 1].end);
  expect(resumed.at(-1)!.end).toBeCloseTo(long.seconds, 2);
});
