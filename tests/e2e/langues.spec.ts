// Les quatorze langues de l'app, chacune sur un extrait de parole réelle au texte connu (FLEURS, CC BY 4.0 : voir
// tests/fixtures/audio/LICENCES.md). TinyASR a un fichier de modèle par groupe de langues : chaque test vérifie le
// fichier réellement chargé, la langue dans laquelle TinyASR a reconnu, et le texte obtenu. Un moteur qui garderait
// le modèle ou la langue d'avant échoue ici : l'état du moteur le dit, et le texte d'une autre langue est faux.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { APIRequestContext, Page, TestInfo } from "@playwright/test";
import {
  chooseImportFile, chooseLanguage, dictate, engineState, expectReady, fakeMicDone, ISOLATED, MAX_WER, openReady, PLAIN, putStoredAudio, putStoredSession,
  references, repeatedWav, serverJournal, startRecording, stopRecording, storedSessions, useFakeMic,
} from "../support/app.ts";
import { cer, wer } from "../support/wer.ts";

type Clip = { config: string; split: string; id: number; text: string; seconds: number };
const CLIPS: Record<string, Clip> = JSON.parse(readFileSync(new URL("../fixtures/audio/langues/references.json", import.meta.url), "utf8"));
const MODEL = JSON.parse(readFileSync(new URL("../../app/assets/model.json", import.meta.url), "utf8")) as { languages: Record<string, { file: string; code: string }> };

/**
 * Le taux d'erreur admis hors du français, dont les extraits gardent le seuil de l'app (15 %). Ce seuil ne juge pas la
 * qualité d'un modèle, mesurée et publiée dans docs/comparaison-moteurs.md : il sépare une langue reconnue par son
 * modèle (0 à 33 % d'erreurs sur ces extraits) d'une langue reconnue par un autre (voir le test témoin).
 */
const MAX_LANGUAGE_ERROR = 0.5;

/** L'extrait d'une langue et son texte de référence ; le français a ses extraits propres. */
const clipOf = (code: string): { file: string; text: string } =>
  code === "fr" ? { file: "fr-courte.wav", text: references["fr-courte.wav"].text } : { file: `langues/${code}.wav`, text: CLIPS[code].text };

/** Le taux d'erreur : par caractère pour les écritures sans espaces entre les mots, par mot sinon. */
const errorRate = (code: string, text: string): number => (["zh", "ja"].includes(code) ? cer : wer)(clipOf(code).text, text);

/** Importe l'extrait d'une langue et attend la fin de sa transcription. Rend le texte de la séance. */
async function importClip(page: Page, code: string): Promise<string> {
  await chooseImportFile(page, `audio/${clipOf(code).file}`);
  await expect(page.locator("#view-session")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("#session-catch-up")).toBeHidden({ timeout: 120_000 });
  const text = await page.locator("#session-text").innerText();
  await page.getByRole("link", { name: "Séances" }).click();
  return text;
}

/** Dicte l'extrait d'une langue au faux micro. Rend le texte de la séance. */
async function dictateClip(page: Page, code: string): Promise<string> {
  await useFakeMic(page, clipOf(code).file);
  const text = await dictate(page);
  await page.getByRole("link", { name: "Séances" }).click();
  return text;
}

/** Vérifie le texte obtenu et ce que le moteur dit avoir chargé et reconnu. */
async function expectRecognized(page: Page, code: string, text: string, testInfo: TestInfo, how: string): Promise<void> {
  const { file, code: tinyCode } = MODEL.languages[code];
  const rate = errorRate(code, text);
  const state = await engineState(page);
  const unit = ["zh", "ja"].includes(code) ? "CER" : "WER";
  testInfo.annotations.push({ type: `${unit} ${code} (${how})`, description: `${(rate * 100).toFixed(1)} %` });
  console.log(`[${testInfo.project.name}] ${code}, ${how} : ${unit} ${(rate * 100).toFixed(1)} %, modèle ${state.model}, reconnu en ${state.recognized}\n  texte : ${text}`);
  expect(state.model, "le fichier de modèle chargé").toBe(file);
  expect([state.language, state.recognized], "la langue demandée par l'app, et celle où TinyASR a reconnu").toEqual([code, tinyCode]);
  expect(state.modelLanguages, "le fichier chargé porte cette langue").toContain(tinyCode);
  expect(state.models, "un seul modèle en mémoire").toBe(1);
  expect(rate, `texte obtenu : ${text}`).toBeLessThanOrEqual(code === "fr" ? MAX_WER : MAX_LANGUAGE_ERROR);
}

/** Les fichiers du modèle servis depuis `from` (rang dans le journal du serveur). */
const modelFilesServed = async (request: APIRequestContext, from: number): Promise<string[]> =>
  (await serverJournal(request)).slice(from).map(({ path }) => path).filter((path) => path.includes("/models/"));

for (const code of Object.keys(MODEL.languages)) {
  test(`${code} : un extrait de parole réelle importé est transcrit par le modèle de cette langue`, async ({ page }, testInfo) => {
    // Arrange : l'app s'ouvre en français, puis la langue est choisie dans les réglages
    await openReady(page, ISOLATED);
    await chooseLanguage(page, code);

    // Act
    const text = await importClip(page, code);

    // Assert
    await expectRecognized(page, code, text, testInfo, "import");
    expect((await storedSessions(page))[0].language, "la séance garde le code de langue de l'app").toBe(code);
    // une écriture sans espaces entre les mots n'en reçoit pas à l'intérieur d'une phrase, ni de second point final
    if (["zh", "ja"].includes(code)) for (const { text: sentence } of (await storedSessions(page))[0].pieces[0].segments) expect(sentence).not.toMatch(/\s|。\./);
  });
}

test("témoin : un extrait allemand reconnu en français donne un texte sans rapport, que le seuil refuse", async ({ page }, testInfo) => {
  // Arrange : la langue choisie reste le français
  await openReady(page, ISOLATED);

  // Act
  const text = await importClip(page, "de");

  // Assert : c'est ce que donnerait un moteur resté sur la langue d'avant
  const rate = errorRate("de", text);
  console.log(`[${testInfo.project.name}] témoin, allemand reconnu en français : WER ${(rate * 100).toFixed(1)} %\n  texte : ${text}`);
  expect((await engineState(page)).recognized).toBe("fr");
  expect(rate, `texte obtenu : ${text}`).toBeGreaterThan(MAX_LANGUAGE_ERROR);
});

for (const [how, run] of [["import", importClip], ["dictée", dictateClip]] as const) {
  test(`français, allemand, français en ${how} : la langue suit le choix, sans recharger le modèle ni retélécharger de fichier`, async ({ page, request }, testInfo) => {
    // Arrange
    await openReady(page, ISOLATED);
    const ready = (await serverJournal(request)).length;

    // Act, Assert : les deux langues sont dans le même fichier de modèle
    for (const code of ["fr", "de", "fr"]) {
      await chooseLanguage(page, code);
      await expectRecognized(page, code, await run(page, code), testInfo, how);
    }
    expect((await engineState(page)).loads, "le modèle chargé à l'ouverture a servi aux trois").toBe(1);
    expect(await modelFilesServed(request, ready)).toEqual([]);
  });

  test(`espagnol, italien, portugais en ${how} : un seul chargement pour les trois, sans retélécharger de fichier`, async ({ page, request }, testInfo) => {
    // Arrange : l'app s'ouvre avec le modèle du français
    await openReady(page, ISOLATED);
    const ready = (await serverJournal(request)).length;

    // Act, Assert : les trois langues sont dans le même fichier, chargé une fois à la place de celui du français
    for (const code of ["es", "it", "pt"]) {
      await chooseLanguage(page, code);
      await expectRecognized(page, code, await run(page, code), testInfo, how);
    }
    expect((await engineState(page)).loads, "le moteur n'a pas été relancé : un chargement à l'ouverture, un pour ces trois langues").toBe(2);
    expect(await modelFilesServed(request, ready)).toEqual([]);
  });
}

test("français, japonais, français : rien n'est retéléchargé, y compris après un redémarrage hors connexion", async ({ page, context, request }, testInfo) => {
  // Arrange : un premier lancement avec réseau, servi sans en-têtes comme sur GitHub Pages
  await openReady(page, PLAIN);
  await expect(page.locator("#status")).toHaveText("Prête, hors connexion.");
  const ready = (await serverJournal(request)).length;

  // Act, Assert : avec réseau, le japonais puis le français viennent du stockage de l'appareil
  await chooseLanguage(page, "ja");
  await expectRecognized(page, "ja", await importClip(page, "ja"), testInfo, "import");
  await chooseLanguage(page, "fr");
  await expectRecognized(page, "fr", await importClip(page, "fr"), testInfo, "import");
  expect(await modelFilesServed(request, ready)).toEqual([]);

  // Act : réseau coupé, l'app redémarre ; la langue choisie avant la coupure est le japonais
  await chooseLanguage(page, "ja");
  await context.setOffline(true);
  expect(await page.evaluate(() => fetch("/__test/journal").then(() => "joint", () => "injoignable")), "le réseau doit être réellement coupé").toBe("injoignable");
  await page.reload();
  await expectReady(page);

  // Assert : le modèle du japonais est chargé d'emblée, puis celui du français, sans réseau
  expect((await engineState(page)).model, "à l'ouverture, le modèle de la langue choisie").toBe(MODEL.languages.ja.file);
  await expectRecognized(page, "ja", await importClip(page, "ja"), testInfo, "import hors connexion");
  await chooseLanguage(page, "fr");
  await expectRecognized(page, "fr", await importClip(page, "fr"), testInfo, "import hors connexion");
  expect((await engineState(page)).loads, "un chargement à l'ouverture, un pour le français").toBe(2);
  await context.setOffline(false);
  expect(await modelFilesServed(request, ready)).toEqual([]);
});

test("une séance française interrompue, une dictée anglaise, le rattrapage français puis le diagnostic : chacun a son modèle", async ({ page, context }, testInfo) => {
  // Arrange : une séance française coupée, dont 108 s d'audio restent à transcrire, et l'anglais choisi depuis
  await openReady(page, ISOLATED);
  const audio = repeatedWav("fr-deux-voix.wav", 3).buffer;
  const { savedSeconds, slices } = await putStoredAudio(page, "coupee", "a", audio);
  const at = new Date(2026, 11, 10, 9, 0).getTime();
  await putStoredSession(page, {
    schema: 1, id: "coupee", createdAt: at, language: "fr", speakers: false, speakerNames: {},
    pieces: [{ id: "a", startedAt: at, endedAt: at + 108_000, state: "interrupted", savedSeconds, slices, audioDeleted: false, transcribedSeconds: 0, segments: [] }],
  });
  await chooseLanguage(page, "en");
  // le rattrapage est retenu jusqu'à ce que la dictée ait démarré : l'ordre voulu ne dépend pas de la vitesse du moteur
  await page.evaluate(() => {
    type Engine = { transcribe: (...args: unknown[]) => Promise<unknown> };
    const { speech } = (globalThis as unknown as { ouiDire: { speech: Engine } }).ouiDire;
    const real = speech.transcribe.bind(speech);
    const gate: { open?: () => void } = {};
    const opened = new Promise<void>((resolve) => (gate.open = resolve));
    Object.assign(window, { catchUpGate: gate });
    speech.transcribe = async (...args) => {
      await opened;
      return real(...args);
    };
  });

  // Act : la séance coupée s'ouvre (son rattrapage attend), puis une dictée anglaise démarre
  await page.evaluate(() => (location.hash = "#seance/coupee"));
  await expect(page.locator("#session-catch-up")).toBeVisible();
  await page.evaluate(() => (location.hash = "#"));
  await useFakeMic(page, clipOf("en").file);
  await startRecording(page);
  await page.evaluate(() => (window as unknown as { catchUpGate: { open: () => void } }).catchUpGate.open());
  await fakeMicDone(page);
  await page.waitForTimeout(1500);
  const english = await stopRecording(page);

  // Assert : la dictée a été reconnue en anglais, par le modèle de l'anglais
  await expectRecognized(page, "en", english, testInfo, "dictée");

  // Act : le rattrapage de la séance française reprend et va au bout
  await expect.poll(async () => (await storedSessions(page)).find((session) => session.id === "coupee")?.pieces[0].transcribedSeconds, { timeout: 120_000 }).toBe(savedSeconds);

  // Assert : il a été reconnu en français, par le modèle du français, alors que la langue choisie est l'anglais
  const french = (await storedSessions(page)).find((session) => session.id === "coupee")!.pieces[0].segments.map((segment) => segment.text).join(" ");
  const state = await engineState(page);
  const rate = wer(Array(3).fill(references["fr-deux-voix.wav"].text).join(" "), french);
  console.log(`[${testInfo.project.name}] rattrapage français après une dictée anglaise : WER ${(rate * 100).toFixed(1)} %, modèle ${state.model}, ${state.loads} chargements`);
  expect([state.model, state.language, state.recognized]).toEqual([MODEL.languages.fr.file, "fr", "fr"]);
  expect(state.models).toBe(1);
  expect(rate, `texte obtenu : ${french}`).toBeLessThanOrEqual(MAX_WER);

  // Act : la page de diagnostic, qui transcrit son extrait français
  const diagnostic = await context.newPage();
  await diagnostic.goto(`${ISOLATED}diagnostic.html`);
  await expect(diagnostic.getByRole("status")).toHaveText("Prêt pour la mesure", { timeout: 120_000 });
  await diagnostic.getByRole("button", { name: "Lancer la mesure" }).click();
  await expect(diagnostic.getByRole("status")).toHaveText("Mesure terminée", { timeout: 120_000 });

  // Assert : son texte est le bon, bien que la langue choisie dans l'app soit l'anglais
  const measured = await diagnostic.locator("#diag-text").innerText();
  expect(wer(references["fr-courte.wav"].text, measured), `texte du diagnostic : ${measured}`).toBeLessThanOrEqual(MAX_WER);
});
