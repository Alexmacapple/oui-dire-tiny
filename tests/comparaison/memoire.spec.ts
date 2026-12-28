// Mémoire WebAssembly du moteur TinyASR au pire cas de l'app : la plus longue tranche qu'elle confie au moteur
// (300 s, celle du rattrapage et de l'import), pleine de parole, pour chaque fichier de modèle, moteur dans un
// worker puis replié sur la page, aux fils par défaut puis à tous les cœurs. C'est sur ce relevé qu'est fixé le
// plafond de la mémoire partagée (SHARED_MEMORY_PAGES, src/engine/tinyasr_shared.ts). Ce que fait l'app sous un
// plafond trop bas est vérifié par la suite (tests/e2e/moteur.spec.ts).
// Hors de « npm test ». Le serveur de l'app doit tourner (npm run serve) :
//   COMPARAISON_SORTIE=/dossier npx playwright test -c tests/comparaison/playwright.config.ts memoire
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { engineState, expectReady, ISOLATED } from "../support/app.ts";
import { SHARED_MEMORY_PAGES, WASM_PAGE_BYTES } from "../../src/engine/tinyasr_shared.ts";

type Model = { languages: Record<string, { file: string }> };
const MODEL = JSON.parse(readFileSync(new URL("../../app/assets/model.json", import.meta.url), "utf8")) as Model;
const OUT = process.env.COMPARAISON_SORTIE ?? "test-results/comparaison";
const BLOCK_SECONDS = 300;
const MIB = 1_048_576;

/** Une langue par fichier de modèle, et son extrait de parole servi par le serveur de test. */
const CLIPS = Object.entries(MODEL.languages)
  .filter(([language, { file }], _, all) => all.find(([, other]) => other.file === file)?.[0] === language)
  .map(([language, { file }]) => ({ language, file, audio: language === "fr" ? "fr-une-voix.wav" : `langues/${language}.wav` }));

test.use({ serviceWorkers: "block" }); // l'origine isolée envoie elle-même ses en-têtes : les routes posées ici s'appliquent

/** Fait reconnaître 300 s de l'extrait, répété, et rend le temps passé, le texte obtenu et la mémoire du moteur. */
async function fill(page: Page, audio: string, language: string): Promise<{ milliseconds: number; letters: number; memoryBytes: number }> {
  const { milliseconds, letters } = await page.evaluate(async ({ url, code, seconds }) => {
    type Engine = { transcribe(audio: Float32Array, options: { language: string }): Promise<{ text: string }[]> };
    const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
    const view = new DataView(bytes.buffer);
    let at = 12;
    while (String.fromCharCode(...bytes.subarray(at, at + 4)) !== "data") at += 8 + view.getUint32(at + 4, true);
    const clip = Float32Array.from(new Int16Array(bytes.buffer.slice(at + 8, at + 8 + (view.getUint32(at + 4, true) & ~1))), (sample) => sample / 32768);
    const block = new Float32Array(seconds * 16000);
    for (let filled = 0; filled < block.length; filled += clip.length) block.set(clip.subarray(0, Math.min(clip.length, block.length - filled)), filled);
    const started = performance.now();
    const segments = await (globalThis as unknown as { ouiDire: { speech: Engine } }).ouiDire.speech.transcribe(block, { language: code });
    return { milliseconds: performance.now() - started, letters: segments.map((segment) => segment.text).join("").length };
  }, { url: `/test-audio/${audio}`, code: language, seconds: BLOCK_SECONDS });
  return { milliseconds, letters, memoryBytes: (await engineState(page)).memoryBytes };
}

const CASES = [
  { name: "worker, fils par défaut", query: "", onPage: false },
  { name: "worker, tous les cœurs", query: "?threads=64", onPage: false },
  { name: "page, fils par défaut", query: "", onPage: true },
  { name: "page, tous les cœurs", query: "?threads=64", onPage: true },
];

for (const { name, query, onPage } of CASES) {
  test(`mémoire après 300 s de parole par modèle : ${name}`, async ({ page }, testInfo) => {
    test.setTimeout(30 * 60_000);
    // Arrange
    if (onPage) await page.route("**/js/engine/engine_worker.js", (route) => route.abort());
    await page.goto(`${ISOLATED}${query}`);
    await expectReady(page);
    const opened = await engineState(page);
    const rows: { language: string; file: string; seconds: number; milliseconds: number; memoryMio: number }[] = [];

    // Act : chaque modèle, l'un après l'autre, dans le même moteur
    for (const { language, file, audio } of CLIPS) {
      const { milliseconds, letters, memoryBytes } = await fill(page, audio, language);
      expect(letters, `${language} : un texte est rendu`).toBeGreaterThan(100);
      rows.push({ language, file, seconds: BLOCK_SECONDS, milliseconds: Math.round(milliseconds), memoryMio: Math.round(memoryBytes / MIB * 10) / 10 });
    }

    // Assert : le relevé, et le plafond de la mémoire partagée au-dessus du besoin
    const state = await engineState(page);
    const peak = Math.max(...rows.map((row) => row.memoryMio));
    const ceiling = SHARED_MEMORY_PAGES.maximum * WASM_PAGE_BYTES / MIB;
    console.log(`[${testInfo.project.name}] ${name} : ${state.binary}, ${state.threads} fils, ${Math.round(opened.memoryBytes / MIB)} Mio à l'ouverture, ${peak} Mio au plus (plafond ${ceiling} Mio)\n`
      + rows.map((row) => `    ${row.language} (${row.file}) : ${row.memoryMio} Mio, ${(row.milliseconds / 1000).toFixed(1)} s de calcul`).join("\n"));
    mkdirSync(OUT, { recursive: true });
    writeFileSync(`${OUT}/memoire-${testInfo.project.name}-${name.replace(/[^a-z]+/g, "-")}.json`, JSON.stringify({ name, binary: state.binary, threads: state.threads, openedMio: opened.memoryBytes / MIB, peakMio: peak, ceilingMio: ceiling, rows }, null, 2));
    expect(state.binary).toMatch(/^tinyasr-mt/);
    expect(peak).toBeLessThanOrEqual(ceiling);
  });
}
