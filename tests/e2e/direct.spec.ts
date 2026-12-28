// Le direct avec TinyASR : le texte provisoire apparaît, évolue, puis cède la place au texte validé ; rien de
// provisoire n'est sauvegardé ; un énoncé coupé d'office à 20 s s'enchaîne avec le suivant.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  chooseImportFile, chunkCalls, confirmStop, expectReady, fakeMicDone, ISOLATED, MAX_WER, openReady, references, sequenceWav, startRecording, stopRecording,
  storedSessions, useFakeMic, watchChunks,
} from "../support/app.ts";
import { wer, words } from "../support/wer.ts";

const ONE_VOICE = "fr-une-voix.wav";
const FIRST_SENTENCE = "Les Espagnols ont inauguré la période de la colonisation, laquelle a duré trois siècles.";
/** Trois extraits sans leurs silences, à 0,3 s l'un de l'autre : 25 s de parole sans pause d'une seconde. */
const CONTINUOUS = sequenceWav([{ file: "fr-courte.wav", from: 2.7, to: 6.9 }, { file: ONE_VOICE, from: 0.4, to: 15.7 }, { file: "fr-deux-voix.wav", from: 1.4, to: 6.6 }], 0.3);
const CONTINUOUS_TEXT = `${references["fr-courte.wav"].text} ${references[ONE_VOICE].text} ${FIRST_SENTENCE}`;

type Shown = { final: string; tentative: string };

/** Note chaque état du texte affiché pendant l'enregistrement : le validé et le provisoire. */
async function watchTranscript(page: Page): Promise<void> {
  await page.evaluate(() => {
    const shown: { final: string; tentative: string }[] = [];
    Object.assign(window, { transcriptShown: shown });
    const note = () => {
      const final = document.getElementById("final-text")!.textContent ?? "";
      const tentative = document.getElementById("tentative-text")!.textContent ?? "";
      const last = shown.at(-1);
      if (!last || last.final !== final || last.tentative !== tentative) shown.push({ final, tentative });
    };
    new MutationObserver(note).observe(document.getElementById("transcript")!, { childList: true, characterData: true, subtree: true });
  });
}

const transcriptShown = (page: Page): Promise<Shown[]> => page.evaluate(() => (window as unknown as { transcriptShown: Shown[] }).transcriptShown.slice());
const storedSegments = async (page: Page) => (await storedSessions(page)).flatMap((session) => session.pieces.flatMap((piece) => piece.segments));
const clockSeconds = async (page: Page) => (await page.locator("#clock").innerText()).split(":").map(Number).reduce((total, part) => total * 60 + part, 0);

/** Enregistre jusqu'au milieu de la phrase : du texte provisoire est affiché, rien n'est encore validé. */
async function recordIntoSentence(page: Page): Promise<string> {
  await useFakeMic(page, ONE_VOICE);
  await startRecording(page);
  await expect.poll(() => clockSeconds(page), { timeout: 30_000 }).toBeGreaterThanOrEqual(8);
  await expect(page.locator("#tentative-text")).toHaveText(/\p{L}{3,}/u);
  await expect(page.locator("#final-text")).toBeEmpty();
  return page.locator("#tentative-text").innerText();
}

test("sur une phrase continue, le texte provisoire apparaît et évolue avant la première validation, puis cède la place au texte définitif", async ({ page }, testInfo) => {
  // Arrange
  await openReady(page, ISOLATED);
  await watchChunks(page);
  await watchTranscript(page);
  await useFakeMic(page, ONE_VOICE);

  // Act : dès qu'un texte provisoire s'affiche, relever ce qui est sauvegardé ; puis dicter jusqu'au bout
  await startRecording(page);
  await expect(page.locator("#tentative-text")).toHaveText(/\p{L}{3,}/u, { timeout: 30_000 });
  const savedWhileTentative = await storedSegments(page);
  await fakeMicDone(page);
  await page.waitForTimeout(1500);
  const shown = await transcriptShown(page);
  const text = await stopRecording(page);

  // Assert : avant la première validation, plusieurs textes provisoires de plus en plus longs, et rien de sauvegardé
  const before = shown.filter(({ final }) => final === "").map(({ tentative }) => tentative).filter(Boolean);
  const calls = await chunkCalls(page);
  console.log(`[${testInfo.project.name}] ${new Set(before).size} textes provisoires avant la validation, ${calls.filter((call) => !call.final).length} relectures, ${calls.filter((call) => call.final).length} validation(s)\n  premier : ${before[0]}\n  dernier : ${before.at(-1)}\n  validé : ${text}`);
  expect(new Set(before).size, "le texte provisoire évolue").toBeGreaterThanOrEqual(3);
  expect(words(before.at(-1)!).length).toBeGreaterThan(words(before[0]).length + 5);
  expect(savedWhileTentative).toEqual([]);
  // à la validation, le provisoire cède la place : l'écran ne montre plus que le texte validé
  const validated = shown.find(({ final }) => final !== "")!;
  expect(validated.tentative).toBe("");
  expect(shown.at(-1)).toEqual({ final: validated.final, tentative: "" });
  // le texte sauvegardé est celui des validations, et lui seul
  expect((await storedSegments(page)).map((segment) => segment.text)).toEqual(calls.filter((call) => call.final && call.text).map((call) => call.text));
  expect(wer(references[ONE_VOICE].text, text), `texte obtenu : ${text}`).toBeLessThanOrEqual(MAX_WER);
});

test("un arrêt en pleine phrase ne sauvegarde que le texte d'une validation, pas le texte provisoire", async ({ page }, testInfo) => {
  // Arrange
  await openReady(page, ISOLATED);
  await watchChunks(page);
  const tentative = await recordIntoSentence(page);

  // Act : arrêter pendant que la personne parle
  const text = await stopRecording(page);

  // Assert : l'énoncé ouvert a été validé par un passage complet du moteur, et c'est son texte qui est sauvegardé
  const finals = (await chunkCalls(page)).filter((call) => call.final);
  console.log(`[${testInfo.project.name}] arrêt en pleine phrase\n  provisoire : ${tentative}\n  sauvegardé : ${text}`);
  expect(finals.length).toBe(1);
  expect((await storedSegments(page)).map((segment) => segment.text)).toEqual([finals[0].text]);
  expect(text).toBe(finals[0].text);
  expect(text, "pas de points de suspension pour une parole coupée par l'arrêt").not.toMatch(/\.\.\.|…/);
  const heard = words(text);
  expect(heard.length).toBeGreaterThan(8);
  expect(wer(words(references[ONE_VOICE].text).slice(0, heard.length).join(" "), text), `texte obtenu : ${text}`).toBeLessThanOrEqual(0.25);
});

test("une erreur du moteur en pleine phrase efface le texte provisoire sans rien sauvegarder, et l'énoncé est rattrapé", async ({ page }, testInfo) => {
  // Arrange : les relectures provisoires réussissent, la validation échoue, ainsi que son second essai
  await openReady(page, ISOLATED);
  await watchTranscript(page);
  await page.evaluate(() => {
    type Engine = { transcribeChunk: (audio: unknown, options?: { timestamps?: boolean }) => Promise<unknown> };
    const { speech } = (globalThis as unknown as { ouiDire: { speech: Engine } }).ouiDire;
    const chunk = speech.transcribeChunk.bind(speech);
    let failures = 0;
    speech.transcribeChunk = async (audio, options) => {
      if (options?.timestamps && failures < 2) {
        failures++;
        throw new Error("moteur en panne");
      }
      return chunk(audio, options);
    };
  });
  await useFakeMic(page, ONE_VOICE);

  // Act : dicter la phrase ; sa validation échoue
  await startRecording(page);
  await expect(page.locator("#tentative-text")).toHaveText(/\p{L}{3,}/u, { timeout: 30_000 });
  await fakeMicDone(page);
  await expect(page.locator("#tentative-text")).toBeEmpty({ timeout: 30_000 });

  // Assert : du texte provisoire a été affiché, puis effacé ; rien n'est affiché comme validé ni sauvegardé
  const shown = await transcriptShown(page);
  expect(shown.filter(({ tentative }) => tentative).length).toBeGreaterThanOrEqual(3);
  expect(shown.every(({ final }) => final === "")).toBe(true);
  expect(await storedSegments(page)).toEqual([]);

  // Act, Assert : après l'arrêt, l'audio sauvegardé est transcrit par le rattrapage
  await confirmStop(page);
  await expect(page.locator("#view-session")).toBeVisible({ timeout: 60_000 });
  await expect.poll(async () => {
    const piece = (await storedSessions(page))[0].pieces[0];
    return piece.savedSeconds - piece.transcribedSeconds;
  }, { timeout: 120_000 }).toBeLessThanOrEqual(0.5);
  const text = await page.locator("#session-text").innerText();
  console.log(`[${testInfo.project.name}] après l'erreur, texte rattrapé : ${text}`);
  expect(wer(references[ONE_VOICE].text, text), `texte obtenu : ${text}`).toBeLessThanOrEqual(MAX_WER);
});

test("une interruption en pleine phrase ne laisse aucun texte provisoire dans le stockage ; l'audio sauvegardé est rattrapé", async ({ page }, testInfo) => {
  // Arrange
  await openReady(page, ISOLATED);
  const tentative = await recordIntoSentence(page);
  const [recording] = await storedSessions(page);

  // Act : couper sans arrêter, et lire le stockage dès que la page revient, avant tout rattrapage
  await page.reload({ waitUntil: "commit" });
  const [interrupted] = await storedSessions(page);

  // Assert : de l'audio est sauvegardé, aucun texte ; seul le silence d'avant la phrase est compté comme transcrit
  expect(recording.pieces[0].segments).toEqual([]);
  expect(interrupted.pieces[0].transcribedSeconds, "lu avant que le rattrapage ait écrit").toBe(recording.pieces[0].transcribedSeconds);
  expect(interrupted.pieces[0].transcribedSeconds).toBeLessThan(2);
  expect(interrupted.pieces[0].savedSeconds).toBeGreaterThanOrEqual(5);
  expect(interrupted.pieces[0].segments).toEqual([]);

  // Act, Assert : à la réouverture, le rattrapage transcrit l'audio sauvegardé, sans points de suspension de coupure
  await expectReady(page);
  await page.locator("#sessions li").getByRole("link").click();
  await expect(page.locator("#view-session").getByRole("button", { name: "Reprendre l'enregistrement" })).toBeVisible({ timeout: 120_000 });
  const text = await page.locator("#session-text").innerText();
  const [caughtUp] = await storedSessions(page);
  console.log(`[${testInfo.project.name}] interruption à ${interrupted.pieces[0].savedSeconds.toFixed(1)} s sauvegardées\n  provisoire à la coupure : ${tentative}\n  texte rattrapé : ${text}`);
  expect(caughtUp.pieces[0].transcribedSeconds).toBe(caughtUp.pieces[0].savedSeconds);
  const heard = words(text);
  expect(heard.length).toBeGreaterThan(5);
  expect(text).not.toMatch(/\.\.\.|…/);
  expect(wer(words(references[ONE_VOICE].text).slice(0, heard.length).join(" "), text), `texte obtenu : ${text}`).toBeLessThanOrEqual(0.25);
});

test("un énoncé coupé d'office à 20 s s'enchaîne avec le suivant, sans points de suspension ni majuscule parasites", async ({ page, context }, testInfo) => {
  // Arrange : le même audio transcrit d'un seul tenant, par l'import, donne le texte de comparaison
  await openReady(page, ISOLATED);
  await chooseImportFile(page, CONTINUOUS);
  await expect(page.locator("#view-session")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("#session-catch-up")).toBeHidden({ timeout: 120_000 });
  const whole = await page.locator("#session-text").innerText();
  const live = await context.newPage();
  await openReady(live, ISOLATED);
  await watchChunks(live);
  await useFakeMic(live, CONTINUOUS.buffer);

  // Act : le dicter
  await startRecording(live);
  await fakeMicDone(live);
  await live.waitForTimeout(1500);
  const text = await stopRecording(live);

  // Assert : deux validations, dont la première coupée d'office, de 5 s à 2 s avant les 20 s, en pleine phrase
  const finals = (await chunkCalls(live)).filter((call) => call.final);
  console.log(`[${testInfo.project.name}] énoncé de ${CONTINUOUS.seconds.toFixed(1)} s coupé d'office : validations de ${finals.map((call) => `${call.seconds.toFixed(1)} s`).join(" puis ")}\n  d'un seul tenant : ${whole}\n  en direct        : ${text}\n  ${finals.map((call) => `validé : ${call.text}`).join("\n  ")}`);
  expect(finals.length).toBe(2);
  expect(finals[0].seconds).toBeGreaterThanOrEqual(15);
  expect(finals[0].seconds).toBeLessThanOrEqual(18.5);
  expect(finals[0].text, "la coupe tombe en pleine phrase : ni point, ni points de suspension").toMatch(/\p{L}$/u);
  // la suite, première phrase d'une nouvelle reconnaissance, sort du moteur avec une majuscule ; le texte l'enchaîne sans elle
  const before = finals[0].text.split(" ").at(-1)!;
  const [after] = finals[1].text.split(" ");
  expect(after).toMatch(/^\p{Lu}/u);
  expect(text).toContain(`${before} ${after.toLowerCase()} `);
  // ni points de suspension, ni phrase de plus que dans le texte d'un seul tenant
  expect(text).not.toMatch(/\.\.\.|…/);
  const stops = (value: string) => value.match(/[.!?]/g) ?? [];
  expect(stops(text)).toEqual(stops(whole));
  expect(stops(text).length).toBe(stops(CONTINUOUS_TEXT).length);
  expect(wer(CONTINUOUS_TEXT, text), `texte obtenu : ${text}`).toBeLessThanOrEqual(MAX_WER);
});
