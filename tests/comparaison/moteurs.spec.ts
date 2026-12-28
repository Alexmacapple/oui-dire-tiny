// Mesure d'une app sur un corpus : premier lancement, lancement à chaud, diagnostic, puis chaque extrait importé
// comme un fichier et dicté par un faux micro, dans sa langue. Le texte de référence n'entre jamais dans la page : ce
// fichier ne lit du corpus que le nom, l'audio et la langue de chaque extrait, et le bilan (tests/comparaison/bilan.ts)
// joint les textes obtenus aux références par le nom.
//   COMPARAISON_APP      nom de l'app mesurée, repris dans le fichier de résultats
//   COMPARAISON_ORIGINE  adresse de l'app, servie avec isolation (http://127.0.0.1:port/chemin/)
//   COMPARAISON_RACINE   dossier du dépôt servi : la taille des fichiers demandés y est lue
//   COMPARAISON_CORPUS   liste JSON des extraits (tests/comparaison/corpus.ts) : [{ corpus, nom, audio, langue }],
//                        audio en WAV 16 kHz mono ; sans langue, le français
//   COMPARAISON_SORTIE   dossier des résultats, hors Git
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { chooseImportFile, chooseLanguage, confirmStop, engine, expectReady, fakeMicDone, startRecording, useFakeMic, type ServedRequest } from "../support/app.ts";

const required = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`variable ${name} absente`);
  return value;
};
const APP = required("COMPARAISON_APP"), ORIGIN = required("COMPARAISON_ORIGINE"), ROOT = required("COMPARAISON_RACINE");
const CORPUS: { corpus: string; nom: string; audio: string; langue?: string }[] = JSON.parse(readFileSync(required("COMPARAISON_CORPUS"), "utf8"));
const OUT = required("COMPARAISON_SORTIE");

type Pass = { kind: "transcribe" | "transcribeChunk"; milliseconds: number; seconds: number };

/** Chronomètre chaque appel au moteur, sans rien changer à ce qu'il rend. */
async function watchEngine(page: Page): Promise<void> {
  await page.evaluate(() => {
    type Call = (audio: Float32Array, options?: unknown) => Promise<unknown>;
    const { speech } = (globalThis as unknown as { ouiDire: { speech: Record<"transcribe" | "transcribeChunk", Call> } }).ouiDire;
    const state = { passes: [] as { kind: string; milliseconds: number; seconds: number }[], pending: 0 };
    Object.assign(window, { engineWatch: state });
    for (const kind of ["transcribe", "transcribeChunk"] as const) {
      const real = speech[kind].bind(speech);
      speech[kind] = async (audio, options) => {
        const start = performance.now();
        state.pending++;
        try {
          return await real(audio, options);
        } finally {
          state.pending--;
          state.passes.push({ kind, milliseconds: performance.now() - start, seconds: audio.length / 16000 });
        }
      };
    }
  });
}

const watched = (page: Page): Promise<{ passes: Pass[]; pending: number }> =>
  page.evaluate(() => {
    const { passes, pending } = (window as unknown as { engineWatch: { passes: Pass[]; pending: number } }).engineWatch;
    return { passes: passes.slice(), pending };
  });
const engineMs = (passes: Pass[], kind: Pass["kind"]) => Math.round(passes.filter((pass) => pass.kind === kind).reduce((sum, pass) => sum + pass.milliseconds, 0));
const home = (page: Page) => page.evaluate(() => (location.hash = "#"));

/** Les octets des fichiers que le serveur a servis à cette origine depuis l'entrée `from` de son journal. */
async function servedBytes(page: Page, from: number): Promise<{ requests: number; bytes: number; modelBytes: number }> {
  const journal = (await (await page.request.get(new URL("/__test/journal", ORIGIN).href)).json()) as ServedRequest[];
  const base = new URL(ORIGIN).pathname;
  let bytes = 0, modelBytes = 0, requests = 0;
  for (const { port, path } of journal.slice(from)) {
    if (port !== Number(new URL(ORIGIN).port) || !path.startsWith(base)) continue;
    const rest = decodeURIComponent(path.slice(base.length));
    const model = rest.startsWith("models/");
    const file = model ? join(ROOT, rest) : join(ROOT, "site", rest === "" || rest.endsWith("/") ? `${rest}index.html` : rest);
    if (!existsSync(file) || !statSync(file).isFile()) continue;
    requests++;
    bytes += statSync(file).size;
    if (model) modelBytes += statSync(file).size;
  }
  return { requests, bytes, modelBytes };
}

/** Durée d'un WAV 16 kHz mono 16 bits, d'après la taille de son bloc « data ». */
function wavSeconds(wav: Buffer): number {
  for (let at = 12; at + 8 <= wav.length; at += 8 + wav.readUInt32LE(at + 4) + (wav.readUInt32LE(at + 4) % 2)) {
    if (wav.toString("latin1", at, at + 4) === "data") return wav.readUInt32LE(at + 4) / 2 / 16000;
  }
  throw new Error("bloc « data » introuvable");
}

const journalLength = async (page: Page) => ((await (await page.request.get(new URL("/__test/journal", ORIGIN).href)).json()) as unknown[]).length;

test(`mesure de ${APP}`, async ({ page }, info) => {
  mkdirSync(OUT, { recursive: true });
  const target = join(OUT, `${APP}-${info.project.name}.json`);
  const result: Record<string, unknown> = { app: APP, browser: info.project.name, origin: ORIGIN, startedAt: new Date().toISOString() };
  const save = () => writeFileSync(target, JSON.stringify(result, null, 1));

  // premier lancement : rien en cache, tout vient du serveur
  const from = await journalLength(page);
  let start = Date.now();
  await page.goto(ORIGIN);
  await expectReady(page);
  result.firstLaunchMs = Date.now() - start;
  await page.waitForTimeout(3000); // le service worker finit de garder l'app hors connexion
  result.firstLaunch = await servedBytes(page, from);

  // lancement à chaud : le modèle vient du stockage de l'appareil
  const warmFrom = await journalLength(page);
  start = Date.now();
  await page.reload();
  await expectReady(page);
  result.warmLaunchMs = Date.now() - start;
  result.warmLaunch = await servedBytes(page, warmFrom);
  result.engine = await engine(page);
  save();

  // diagnostic : trois mesures, la première inclut la mise en route du moteur
  await page.goto(new URL("diagnostic.html", ORIGIN).href);
  await expect(page.getByRole("status")).toHaveText("Prêt pour la mesure", { timeout: 120_000 });
  const diagnostic: Record<string, string>[] = [];
  for (let run = 0; run < 3; run++) {
    await page.getByRole("button", { name: "Lancer la mesure" }).click();
    await expect(page.getByRole("status")).toHaveText("Mesure terminée", { timeout: 120_000 });
    const read = async (id: string) => (await page.locator(`#${id}`).innerText()).trim();
    diagnostic.push({ time: await read("diag-time"), ratio: await read("diag-ratio"), threads: await read("diag-threads"), requested: await read("diag-threads-requested"), where: await read("diag-where"), load: await read("diag-load"), init: await read("diag-init"), text: await read("diag-text") });
  }
  result.diagnostic = diagnostic;
  save();

  await page.goto(ORIGIN);
  await expectReady(page);
  await watchEngine(page);
  const clips: Record<string, unknown>[] = [];
  result.clips = clips;
  let language = "fr"; // la langue de l'app à son premier lancement
  for (const { corpus, nom, audio, langue = "fr" } of CORPUS) {
    const buffer = readFileSync(audio);
    const seconds = wavSeconds(buffer);
    if (langue !== language) {
      await chooseLanguage(page, langue);
      language = langue;
    }

    // import du fichier
    let before = (await watched(page)).passes.length;
    start = Date.now();
    await chooseImportFile(page, { name: `${nom}.wav`, mimeType: "audio/wav", buffer });
    await expect(page.locator("#view-session")).toBeVisible({ timeout: 60_000 });
    await expect.poll(async () => {
      const { passes, pending } = await watched(page);
      return passes.length > before && pending === 0 && (await page.locator("#session-catch-up").isHidden());
    }, { timeout: 30 * 60 * 1000 }).toBe(true);
    const imported = { text: await page.locator("#session-text").innerText(), wallMs: Date.now() - start, engineMs: engineMs((await watched(page)).passes.slice(before), "transcribe") };
    await home(page);

    // dictée par le faux micro
    await page.evaluate(async () => {
      const nodes = (window as unknown as { fakeMicNodes?: [AudioContext] }).fakeMicNodes;
      if (nodes) await nodes[0].close();
      (window as unknown as { fakeMicDone?: Promise<unknown> }).fakeMicDone = undefined;
    });
    await useFakeMic(page, buffer);
    before = (await watched(page)).passes.length;
    await startRecording(page);
    await fakeMicDone(page);
    await page.waitForTimeout(1500); // le silence de fin du fichier clôt le dernier énoncé
    start = Date.now();
    await confirmStop(page);
    await expect(page.locator("#view-session")).toBeVisible({ timeout: 10 * 60 * 1000 });
    const stopMs = Date.now() - start;
    const passes = (await watched(page)).passes.slice(before);
    const dictated = { text: await page.locator("#session-text").innerText(), stopMs, engineMs: engineMs(passes, "transcribeChunk"), passes: passes.filter((pass) => pass.kind === "transcribeChunk").length };
    await home(page);

    clips.push({ corpus, name: nom, language, seconds: Math.round(seconds * 100) / 100, import: imported, dictation: dictated });
    save();
    console.log(`[${APP} ${info.project.name}] ${nom} (${seconds.toFixed(1)} s) : import ${imported.engineMs} ms, dictée ${dictated.engineMs} ms`);
  }
  result.finishedAt = new Date().toISOString();
  save();
});
