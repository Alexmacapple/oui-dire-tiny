// Le rattrapage et l'import sur une transcription réelle de TinyASR : le texte découpé aux pauses de 2 s d'après les
// temps des mots, le silence final couvert, la reprise au-delà de cinq minutes, les écritures sans espaces, et la
// priorité au direct pendant un rattrapage long, fermeture de l'app comprise.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  chooseImportFile, chooseLanguage, expectReady, fakeMicDone, ISOLATED, MAX_WER, openReady, putStoredAudio, putStoredSession, references, repeatedWav, sequenceWav,
  slowEngine, startRecording, stopRecording, storedSessions, useFakeMic,
} from "../support/app.ts";
import { cer, wer, words } from "../support/wer.ts";

const ONE_VOICE = "fr-une-voix.wav";
const TWO_VOICES = "fr-deux-voix.wav";
const SHORT = "fr-courte.wav";
const at = new Date(2026, 11, 10, 9, 0).getTime();
const LANGUAGE_TEXTS = JSON.parse(readFileSync(new URL("../fixtures/audio/langues/references.json", import.meta.url), "utf8")) as Record<string, { text: string }>;
/** Un mot de chacune des phrases de l'extrait à deux voix, tel que TinyASR l'écrit. */
const MARKERS = ["espagnols", "noël", "jésus", "moldavie", "frottement"];

type EngineSegment = { start: number; end: number; text: string; words?: { text: string; start: number; end: number }[] };
type EnginePass = { seconds: number; segments: EngineSegment[] };

/** Consigne chaque audio que le rattrapage confie au moteur, et les segments que le moteur en rend. */
async function watchPasses(page: Page): Promise<void> {
  await page.evaluate(() => {
    type Segment = { start: number; end: number; text: string; words?: { text: string; start: number; end: number }[] };
    type Engine = { transcribe: (audio: Float32Array, options?: unknown) => Promise<Segment[]> };
    const { speech } = (globalThis as unknown as { ouiDire: { speech: Engine } }).ouiDire;
    const real = speech.transcribe.bind(speech);
    const passes: { seconds: number; segments: Segment[] }[] = [];
    Object.assign(window, { enginePasses: passes });
    speech.transcribe = async (audio, options) => {
      const segments = await real(audio, options);
      passes.push({ seconds: audio.length / 16000, segments });
      return segments;
    };
  });
}

const enginePasses = (page: Page): Promise<EnginePass[]> => page.evaluate(() => (window as unknown as { enginePasses: EnginePass[] }).enginePasses.slice());
const pieceOf = async (page: Page, id: string) => (await storedSessions(page)).find((session) => session.id === id)!.pieces[0];
const count = (text: string, word: string) => words(text).filter((found) => found === word).length;

/** Une séance interrompue dont tout l'audio reste à transcrire. Rend la durée de cet audio. */
async function putBacklog(page: Page, id: string, wav: Buffer): Promise<number> {
  const { savedSeconds, slices } = await putStoredAudio(page, id, "a", wav);
  await putStoredSession(page, {
    schema: 1, id, createdAt: at, language: "fr", speakers: false, speakerNames: {},
    pieces: [{ id: "a", startedAt: at, endedAt: at + savedSeconds * 1000, state: "interrupted", savedSeconds, slices, audioDeleted: false, transcribedSeconds: 0, segments: [] }],
  });
  return savedSeconds;
}

/** Importe un fichier et attend la fin de sa transcription. */
async function importAll(page: Page, file: Parameters<typeof chooseImportFile>[1]): Promise<void> {
  await chooseImportFile(page, file);
  await expect(page.locator("#view-session")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("#session-catch-up")).toBeHidden({ timeout: 180_000 });
}

test("un fichier importé est découpé aux pauses de 2 s d'après les temps des mots, mots liés compris", async ({ page }, testInfo) => {
  // Arrange : une phrase suspendue 2,5 s après « la cuisine », reprise jusqu'à « privilégie, », puis 5,3 s de
  // silence avant une autre phrase. TinyASR garde la phrase suspendue en un seul segment : c'est l'app qui la découpe.
  const file = sequenceWav([{ file: ONE_VOICE, from: 0.4, to: 3.74 }, { file: ONE_VOICE, from: 3.74, to: 9.64 }, SHORT], 2.2);
  await openReady(page, ISOLATED);
  await watchPasses(page);

  // Act
  await importAll(page, file);

  // Assert : chaque segment du moteur a autant de mots horodatés que de mots séparés par des espaces, sans quoi le
  // découpage aux pauses n'aurait pas lieu ; un mot fait d'unités liées (« l'archipel ») n'en est qu'un
  const engine = (await enginePasses(page)).flatMap((pass) => pass.segments).filter((segment) => segment.text.trim());
  for (const segment of engine) {
    expect(segment.words!.length, segment.text).toBe(segment.text.trim().split(/\s+/).length);
    for (const word of segment.words!) expect(word.end, word.text).toBeGreaterThanOrEqual(word.start);
  }
  const linked = engine.flatMap((segment) => segment.words!).find((word) => /^l['’]archipel/i.test(word.text));
  expect(linked, "« l'archipel » est un seul mot horodaté").toBeDefined();
  expect(linked!.end - linked!.start).toBeGreaterThan(0.2);

  // Assert : dans le stockage, un segment finit avant chaque pause et le suivant commence après elle
  const { segments } = (await storedSessions(page))[0].pieces[0];
  const pauses = segments.slice(1).map((segment, index) => ({ from: segments[index].end, to: segment.start })).filter(({ from, to }) => to - from >= 2);
  console.log(`[${testInfo.project.name}] pauses de 2 s : ${engine.length} segments rendus par le moteur, ${segments.length} dans le stockage ; pauses ${pauses.map(({ from, to }) => `${from.toFixed(1)}-${to.toFixed(1)} s`).join(", ")}\n  ${segments.map((segment) => `[${segment.start.toFixed(1)}-${segment.end.toFixed(1)}] ${segment.text}`).join("\n  ")}`);
  expect(pauses.length).toBe(2);
  expect(segments.length, "la phrase suspendue, un seul segment du moteur, est découpée par l'app").toBeGreaterThan(engine.length);
  // la première pause va de la fin de « cuisine » (3,2 s) à « javanaise » (5,7 s) ; la seconde, de « privilégie, »
  // (11,3 s) à l'autre phrase (16,6 s)
  expect(pauses[0].from).toBeGreaterThan(2.8);
  expect(pauses[0].from).toBeLessThan(3.6);
  expect(pauses[0].to).toBeGreaterThan(5.3);
  expect(pauses[0].to).toBeLessThan(6.1);
  expect(pauses[1].from).toBeGreaterThan(10.9);
  expect(pauses[1].from).toBeLessThan(11.7);
  expect(pauses[1].to).toBeGreaterThan(file.starts[2] + 2.4);
  expect(segments[0].start, "le premier segment commence à son premier mot, pas au début du fichier").toBeGreaterThan(0.05);

  // Assert : l'écran montre trois paragraphes, coupés aux mêmes endroits
  const paragraphs = await page.locator("#session-text p").allInnerTexts();
  expect(paragraphs.length).toBe(3);
  expect(paragraphs[0]).toMatch(/cuisine$/);
  expect(paragraphs[1]).toMatch(/^javanaise/i);
  expect(wer(references[SHORT].text, paragraphs[2]), paragraphs[2]).toBeLessThanOrEqual(MAX_WER);
  const suspended = `${paragraphs[0]} ${paragraphs[1]}`;
  expect(wer(words(references[ONE_VOICE].text).slice(0, words(suspended).length).join(" "), suspended), suspended).toBeLessThanOrEqual(0.25);
});

for (const [language, clip] of [["zh", "langues/zh.wav"], ["ja", "langues/ja.wav"]] as const) {
  test(`${language} : deux phrases séparées par 3 s de silence font deux paragraphes, sans espace dans une phrase`, async ({ page }, testInfo) => {
    // Arrange : l'extrait deux fois ; son silence de fin, 1 s ajoutée et son silence de début font la pause
    const file = sequenceWav([clip, clip], 1);
    await openReady(page, ISOLATED);
    await chooseLanguage(page, language);
    await watchPasses(page);

    // Act
    await importAll(page, file);

    // Assert : dans une écriture sans espaces, la phrase est un seul mot horodaté ; le découpage en tient compte
    const engine = (await enginePasses(page)).flatMap((pass) => pass.segments).filter((segment) => segment.text.trim());
    for (const segment of engine) {
      expect(segment.text).not.toMatch(/\s/);
      expect(segment.words!.length).toBe(1);
    }
    const { segments } = (await storedSessions(page))[0].pieces[0];
    const paragraphs = await page.locator("#session-text p").allInnerTexts();
    console.log(`[${testInfo.project.name}] ${language} : ${segments.map((segment) => `[${segment.start.toFixed(1)}-${segment.end.toFixed(1)}] ${segment.text}`).join(" | ")}`);
    for (const segment of segments) expect(segment.text).not.toMatch(/\s/);
    expect(paragraphs.length).toBe(2);
    for (const paragraph of paragraphs) expect(cer(LANGUAGE_TEXTS[language].text, paragraph), paragraph).toBeLessThanOrEqual(MAX_WER);
    const second = segments.findIndex((segment) => segment.start >= file.starts[1]);
    expect(second).toBeGreaterThan(0);
    expect(segments[second].start - segments[second - 1].end).toBeGreaterThanOrEqual(2);
  });
}

test("le rattrapage couvre le silence final : tout l'audio est compté comme transcrit, en un seul passage du moteur", async ({ page }) => {
  // Arrange : 6,7 s de parole puis 15,8 s de silence
  await openReady(page, ISOLATED);
  const savedSeconds = await putBacklog(page, "silence", sequenceWav([SHORT], 12).buffer);
  await watchPasses(page);

  // Act
  await page.evaluate(() => (location.hash = "#seance/silence"));
  await expect.poll(async () => (await pieceOf(page, "silence")).transcribedSeconds, { timeout: 120_000 }).toBe(savedSeconds);

  // Assert : un passage, dont les segments vont du début à la fin de l'audio ; rien n'est repassé au moteur
  const passes = await enginePasses(page);
  expect(passes.map((pass) => pass.seconds)).toEqual([savedSeconds]);
  expect(passes[0].segments[0].start).toBe(0);
  expect(passes[0].segments.at(-1)!.end).toBeCloseTo(savedSeconds, 3);
  const text = await page.locator("#session-text").innerText();
  expect(wer(references[SHORT].text, text), `texte obtenu : ${text}`).toBeLessThanOrEqual(MAX_WER);
  await page.waitForTimeout(1500);
  expect((await enginePasses(page)).length).toBe(1);
});

test("au-delà de cinq minutes, la transcription reprend dans un second bloc, sans perte ni doublon à la jonction", async ({ page }, testInfo) => {
  // Arrange : 323 s, neuf fois le même extrait de quatre phrases
  const times = 9;
  await openReady(page, ISOLATED);
  await watchPasses(page);

  // Act
  await importAll(page, repeatedWav(TWO_VOICES, times));

  // Assert : deux blocs, le premier coupé dans les cinq dernières secondes avant 300 s
  const passes = await enginePasses(page);
  const text = await page.locator("#session-text").innerText();
  const [piece] = (await storedSessions(page))[0].pieces;
  console.log(`[${testInfo.project.name}] ${piece.savedSeconds.toFixed(0)} s importées en blocs de ${passes.map((pass) => `${pass.seconds.toFixed(1)} s`).join(" puis ")} ; ${piece.segments.length} segments`);
  expect(passes.length).toBe(2);
  expect(passes[0].seconds).toBeGreaterThanOrEqual(295);
  expect(passes[0].seconds).toBeLessThanOrEqual(300);
  expect(passes[0].seconds + passes[1].seconds).toBeCloseTo(piece.savedSeconds, 3);
  expect(piece.transcribedSeconds).toBe(piece.savedSeconds);
  // chaque phrase y est neuf fois, ni plus ni moins ; les segments se suivent dans l'ordre du temps
  for (const word of MARKERS) expect(count(text, word), word).toBe(times);
  expect(text).not.toMatch(/\.\.\.|…/);
  for (const [index, segment] of piece.segments.entries()) if (index) expect(segment.start, segment.text).toBeGreaterThanOrEqual(piece.segments[index - 1].end);
  expect(wer(Array(times).fill(references[TWO_VOICES].text).join(" "), text), `texte obtenu : ${text}`).toBeLessThanOrEqual(MAX_WER);
});

test("pendant un rattrapage long, une dictée est servie en priorité ; le rattrapage reprend, et une fermeture en route ne perd ni ne double rien", async ({ page }, testInfo) => {
  // Arrange : 323 s à rattraper, moteur freiné après chaque phrase pour que le rattrapage dure
  const times = 9;
  await openReady(page, ISOLATED);
  const savedSeconds = await putBacklog(page, "long", repeatedWav(TWO_VOICES, times).buffer);
  await slowEngine(page, 600);
  const done = async () => (await pieceOf(page, "long")).transcribedSeconds;
  await page.evaluate(() => (location.hash = "#seance/long"));
  await expect.poll(done, { timeout: 60_000 }).toBeGreaterThan(20);

  // Act : une dictée est lancée puis arrêtée pendant le rattrapage
  await page.evaluate(() => (location.hash = "#"));
  await useFakeMic(page, SHORT);
  await startRecording(page);
  await page.waitForTimeout(2500); // la phrase en cours de rattrapage se termine
  const whenRecording = await done();
  await fakeMicDone(page);
  await page.waitForTimeout(1500);
  const afterDictation = await done();
  const dictated = await stopRecording(page);

  // Assert : la dictée est transcrite ; pendant ce temps le rattrapage n'a pas avancé
  expect(wer(references[SHORT].text, dictated), `texte dicté : ${dictated}`).toBeLessThanOrEqual(MAX_WER);
  expect(afterDictation, "le rattrapage est suspendu pendant l'enregistrement").toBe(whenRecording);
  expect(whenRecording).toBeLessThan(savedSeconds - 100);

  // Act : le rattrapage reprend ; l'app est fermée en route, puis rouverte
  await expect.poll(done, { timeout: 60_000 }).toBeGreaterThan(afterDictation + 20);
  const beforeClosing = await pieceOf(page, "long");
  await page.reload();
  await expectReady(page);
  await expect.poll(done, { timeout: 180_000 }).toBe(savedSeconds);

  // Assert : la progression sauvegardée avant la fermeture est gardée, la suite s'y ajoute, chaque phrase y est neuf fois
  const after = await pieceOf(page, "long");
  await page.evaluate(() => (location.hash = "#seance/long"));
  await expect(page.locator("#session-text")).toContainText(/\p{L}{3,}/u);
  const text = await page.locator("#session-text").innerText();
  console.log(`[${testInfo.project.name}] rattrapage de ${savedSeconds.toFixed(0)} s : ${whenRecording.toFixed(0)} s faites au début de la dictée, ${afterDictation.toFixed(0)} s à sa fin, ${beforeClosing.transcribedSeconds.toFixed(0)} s à la fermeture ; ${after.segments.length} segments`);
  expect(beforeClosing.transcribedSeconds).toBeLessThan(savedSeconds - 20);
  expect(after.segments.slice(0, beforeClosing.segments.length)).toEqual(beforeClosing.segments);
  for (const word of MARKERS) expect(count(text, word), word).toBe(times);
  for (const [index, segment] of after.segments.entries()) if (index) expect(segment.start, segment.text).toBeGreaterThanOrEqual(after.segments[index - 1].end);
  expect(wer(Array(times).fill(references[TWO_VOICES].text).join(" "), text), `texte obtenu : ${text}`).toBeLessThanOrEqual(MAX_WER);
});
