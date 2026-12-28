// L'hébergement des modèles, éprouvé depuis la copie locale de l'app avec les vrais fichiers distants : Hugging Face,
// à la révision épinglée par app/assets/model.json. Hors de « npm test » : ces essais sortent du poste et téléchargent
// plusieurs fois les fichiers du modèle dans chaque navigateur, jusqu'à 68 Mo par essai. Le téléchargement est fait par le code de l'app (js/engine/modelstore.js), dans sa
// page, donc sous sa politique de sécurité de contenu.
//   npx playwright test -c tests/hebergement/playwright.config.ts
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { expect, test, type Page } from "@playwright/test";
import { dictate, engineState, ISOLATED, MAX_WER, openReady, references, serverJournal, useFakeMic } from "../support/app.ts";
import { wer } from "../support/wer.ts";

type FileMeta = { sha256: string; size: number };
const MODEL: { id: string; repo: string; revision: string; files: Record<string, FileMeta> } = JSON.parse(readFileSync(new URL("../../app/assets/model.json", import.meta.url), "utf8"));
const REMOTE = `https://huggingface.co/${MODEL.repo}/resolve/${MODEL.revision}/`;
const SMALL = "models/silero_vad.onnx.gz", LARGE = "models/en-ru-uk.tzf.gz";
const AUDIO = "fr-courte.wav";

/** Ce que le navigateur a vu d'une demande : l'en-tête Range envoyé, puis la réponse, ou l'échec. */
type Call = { range: string | null; status?: number; redirected?: boolean; host?: string; type?: string; contentRange?: string | null; error?: string };
type Outcome = {
  calls: Call[];
  /** les copies de ce fichier gardées sur l'appareil après l'essai */
  stored: string[];
  file?: { source: string; size: number; magic: number[]; sha256: string; plainSize: number; plainSha256: string };
  error?: { name: string; message: string };
};
type How = { cutAfter?: number; ranged?: "refuse" | "strip" };

/**
 * Fait télécharger `file` à l'app depuis Hugging Face, par son propre fetchCached, en notant chaque demande.
 * `cutAfter` : la première réponse est coupée après ce nombre d'octets, le transfert réel étant annulé.
 * `ranged` : « refuse » fait échouer toute demande partielle, comme un navigateur qui refuse l'en-tête Range vers un
 * autre site ; « strip » retire l'en-tête, comme un hébergeur qui l'ignore et renvoie le fichier entier.
 */
function download(page: Page, file: string, meta: FileMeta, how: How = {}): Promise<Outcome> {
  return page.evaluate(async ({ url, meta, name, repo, cutAfter, ranged }) => {
    type Store = { CACHE_NAME: string; fetchCached(url: string, meta: { sha256: string; size: number }): Promise<{ buf: Uint8Array<ArrayBuffer>; source: string }> };
    const { fetchCached, CACHE_NAME }: Store = await import(new URL("js/engine/modelstore.js", document.baseURI).href);
    const real = globalThis.fetch.bind(globalThis);
    const calls: { range: string | null; status?: number; redirected?: boolean; host?: string; type?: string; contentRange?: string | null; error?: string }[] = [];
    let limit = cutAfter;
    globalThis.fetch = async (input, init) => {
      const headers = new Headers(init?.headers);
      const range = headers.get("Range");
      if (range && ranged === "refuse") {
        calls.push({ range, error: "demande partielle refusée par l'essai" });
        throw new TypeError("Load failed");
      }
      if (range && ranged === "strip") headers.delete("Range");
      let response: Response;
      try {
        response = await real(input, { ...init, headers });
      } catch (error) {
        calls.push({ range, error: String(error) });
        throw error;
      }
      calls.push({ range, status: response.status, redirected: response.redirected, host: new URL(response.url).host, type: response.type, contentRange: response.headers.get("Content-Range") });
      if (!limit || !response.body) return response;
      const stop = limit;
      limit = 0;
      const reader = response.body.getReader();
      let passed = 0;
      const body = new ReadableStream<Uint8Array>({
        async pull(controller) {
          if (passed >= stop) {
            await reader.cancel().catch(() => {});
            controller.error(new TypeError("coupure"));
            return;
          }
          const { done, value } = await reader.read();
          if (done) { controller.close(); return; }
          passed += value.length;
          controller.enqueue(value);
        },
      });
      return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
    };
    const stored = async () => {
      const names: string[] = [];
      try {
        const root = await navigator.storage.getDirectory() as unknown as { keys(): AsyncIterable<string> };
        for await (const entry of root.keys()) if (entry.startsWith(`${CACHE_NAME}_`)) names.push(entry);
      } catch { /* pas d'OPFS dans ce navigateur */ }
      if (await caches.has(CACHE_NAME)) for (const request of await (await caches.open(CACHE_NAME)).keys()) names.push(request.url.replace(/\//g, "_"));
      // la copie venue de Hugging Face, et non celle du miroir local, qui porte le même nom de fichier
      return names.filter((entry) => entry.includes(name) && entry.includes(repo)).sort();
    };
    const hex = async (bytes: Uint8Array<ArrayBuffer>) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    try {
      const { buf, source } = await fetchCached(url, meta);
      const plain = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
      return { calls, stored: await stored(), file: { source, size: buf.length, magic: [buf[0], buf[1]], sha256: await hex(buf), plainSize: plain.length, plainSha256: await hex(plain) } };
    } catch (error) {
      const { name: kind, message } = error as Error;
      return { calls, stored: await stored(), error: { name: kind, message } };
    } finally {
      globalThis.fetch = real;
    }
  }, { url: `${REMOTE}${file}`, meta, name: file.slice(file.lastIndexOf("/") + 1), repo: MODEL.repo.replace("/", "_"), ...how });
}

/** Le sha256 et la taille du contenu décompressé de la copie du miroir local, que « npm run fetch-model » a contrôlée. */
function mirrored(file: string): { size: number; sha256: string } {
  const plain = gunzipSync(readFileSync(new URL(`../../models/${MODEL.id}/${file}`, import.meta.url)));
  return { size: plain.length, sha256: createHash("sha256").update(plain).digest("hex") };
}

/** Le fichier est arrivé entier, à la taille et à l'empreinte du manifeste, et il est gardé sur l'appareil. */
function expectWhole({ file, error, stored }: Outcome, name: string): void {
  expect(error, "le téléchargement aboutit").toBeUndefined();
  expect(file?.source).toBe("network");
  expect(file?.size).toBe(MODEL.files[name].size);
  expect(file?.sha256).toBe(MODEL.files[name].sha256);
  expect(stored.length, "une copie est gardée sur l'appareil").toBeGreaterThan(0);
}

const describeCalls = (calls: Call[]) => calls.map((call) => `Range ${call.range ?? "absent"} -> ${call.error ?? `${call.status}${call.redirected ? ", après redirection" : ""}, ${call.host}, ${call.type}${call.contentRange ? `, Content-Range ${call.contentRange}` : ""}`}`).join("\n    ");

test("un fichier de modèle arrive de Hugging Face par une redirection, lisible par l'app, encore compressé, à la taille et à l'empreinte du manifeste", async ({ page }, testInfo) => {
  // Arrange : l'app ouverte, sous sa politique de sécurité de contenu
  await openReady(page, ISOLATED);

  // Act
  const first = await download(page, SMALL, MODEL.files[SMALL]);
  const again = await download(page, SMALL, MODEL.files[SMALL]);
  console.log(`[${testInfo.project.name}] ${SMALL}\n    ${describeCalls(first.calls)}`);

  // Assert : une seule demande, redirigée vers l'hôte de fichiers de Hugging Face, que connect-src doit couvrir
  expect(first.calls).toHaveLength(1);
  const [call] = first.calls;
  expect(call.status).toBe(200);
  expect(call.redirected, "huggingface.co redirige vers son hôte de fichiers").toBe(true);
  expect(call.host).toMatch(/\.hf\.co$/);
  expect(call.type, "la réponse est lisible depuis une autre origine (CORS)").toBe("cors");
  // les octets reçus sont ceux du fichier compressé : ni Content-Encoding ni proxy ne l'a décompressé en route
  expectWhole(first, SMALL);
  expect(first.file?.magic, "signature gzip").toEqual([0x1f, 0x8b]);
  // et la décompression du navigateur rend le contenu du miroir local
  expect({ size: first.file?.plainSize, sha256: first.file?.plainSha256 }).toEqual(mirrored(SMALL));
  // la seconde lecture vient de l'appareil, sans aucune demande
  expect(again.calls).toEqual([]);
  expect(again.file?.source).toMatch(/^(opfs|cache)$/);
});

/**
 * Ce que reçoit une demande partielle envoyée à Hugging Face, relevé le 28 décembre 2026. Dans Chromium, 206 : le
 * téléchargement reprend à l'octet où il s'est arrêté. Dans le WebKit de Playwright, 200 et le fichier entier : il
 * repart du début. Le fichier arrive entier et vérifié dans les deux cas.
 */
const RESUMED_STATUS: Record<string, number> = { chromium: 206, webkit: 200 };

test("une coupure en plein téléchargement est suivie d'une demande partielle : honorée, elle reprend au même octet ; sinon le fichier repart du début", async ({ page }, testInfo) => {
  // Arrange
  await openReady(page, ISOLATED);
  const { size } = MODEL.files[LARGE];

  // Act : la première réponse est coupée vers le tiers du fichier
  const outcome = await download(page, LARGE, MODEL.files[LARGE], { cutAfter: Math.floor(size / 3) });
  console.log(`[${testInfo.project.name}] ${LARGE}, coupure\n    ${describeCalls(outcome.calls)}`);

  // Assert : une demande partielle part de l'octet où le flux s'est arrêté ; quelle que soit la réponse, le fichier est entier
  expect(outcome.calls).toHaveLength(2);
  const [cut, resumed] = outcome.calls;
  expect(cut).toMatchObject({ range: null, status: 200 });
  const from = Number(/^bytes=(\d+)-$/.exec(resumed.range ?? "")?.[1]);
  expect(from).toBeGreaterThanOrEqual(Math.floor(size / 3));
  expect(from).toBeLessThan(size);
  expect(resumed.status, "réponse de Hugging Face à la demande partielle, dans ce navigateur").toBe(RESUMED_STATUS[testInfo.project.name]);
  if (resumed.status === 206) expect(resumed.contentRange).toBe(`bytes ${from}-${size - 1}/${size}`);
  expect(resumed.type).toBe("cors");
  expectWhole(outcome, LARGE);
  expect({ size: outcome.file?.plainSize, sha256: outcome.file?.plainSha256 }).toEqual(mirrored(LARGE));
});

test("quand la reprise est refusée, le téléchargement repart du début et le fichier arrive entier", async ({ page }, testInfo) => {
  // Arrange
  await openReady(page, ISOLATED);
  const { size } = MODEL.files[LARGE];

  // Act : coupure, puis toute demande partielle échoue
  const outcome = await download(page, LARGE, MODEL.files[LARGE], { cutAfter: Math.floor(size / 3), ranged: "refuse" });
  console.log(`[${testInfo.project.name}] ${LARGE}, reprise refusée\n    ${describeCalls(outcome.calls)}`);

  // Assert : la demande partielle a échoué, la suivante est entière, sans en-tête Range
  expect(outcome.calls).toHaveLength(3);
  expect(outcome.calls[1].range).toMatch(/^bytes=\d+-$/);
  expect(outcome.calls[1].error).toBeDefined();
  expect(outcome.calls[2]).toMatchObject({ range: null, status: 200 });
  expectWhole(outcome, LARGE);
});

test("quand l'hébergeur ignore la reprise et renvoie le fichier entier, il est réécrit depuis le début", async ({ page }, testInfo) => {
  // Arrange
  await openReady(page, ISOLATED);
  const { size } = MODEL.files[LARGE];

  // Act : coupure, puis l'en-tête Range est retiré avant l'envoi : Hugging Face répond 200 avec tout le fichier
  const outcome = await download(page, LARGE, MODEL.files[LARGE], { cutAfter: Math.floor(size / 3), ranged: "strip" });
  console.log(`[${testInfo.project.name}] ${LARGE}, reprise ignorée\n    ${describeCalls(outcome.calls)}`);

  // Assert
  expect(outcome.calls).toHaveLength(2);
  expect(outcome.calls[1].range).toMatch(/^bytes=\d+-$/);
  expect(outcome.calls[1].status).toBe(200);
  expectWhole(outcome, LARGE);
});

test("un fichier distant dont l'empreinte ou la taille diffère du manifeste est refusé, et rien n'est gardé", async ({ page }) => {
  // Arrange
  await openReady(page, ISOLATED);
  const { size, sha256 } = MODEL.files[SMALL];

  // Act : le vrai fichier, contre un manifeste qui annonce une autre empreinte, puis une taille plus courte
  const wrongHash = await download(page, SMALL, { size, sha256: sha256.replace(/^./, (digit) => (digit === "0" ? "1" : "0")) });
  const wrongSize = await download(page, SMALL, { size: size - 1, sha256 });

  // Assert
  expect(wrongHash.error).toEqual({ name: "IntegrityError", message: "silero_vad.onnx.gz : sha256 différent du manifeste" });
  expect(wrongHash.stored).toEqual([]);
  expect(wrongSize.error).toEqual({ name: "IntegrityError", message: `silero_vad.onnx.gz : plus de ${size - 1} octets reçus` });
  expect(wrongSize.stored).toEqual([]);
});

test("premier lancement depuis Hugging Face : les trois fichiers, deux à la fois au plus, puis l'app se relance et transcrit hors connexion", async ({ page, context, request }, testInfo) => {
  test.setTimeout(30 * 60_000);
  // Arrange : les fichiers de modèle demandés à Hugging Face sont suivis, de la demande à la fin du transfert
  const asked = new Set<string>(), flying = new Set<string>();
  let most = 0;
  const root = (current: import("@playwright/test").Request) => {
    let first = current;
    for (let previous = first.redirectedFrom(); previous; previous = first.redirectedFrom()) first = previous;
    return first.url();
  };
  const remote = (url: string) => /(^|\.)(huggingface\.co|hf\.co)$/.test(new URL(url).hostname);
  page.on("request", (current) => {
    if (!remote(current.url()) || current.redirectedFrom()) return;
    asked.add(new URL(current.url()).pathname);
    flying.add(current.url());
    most = Math.max(most, flying.size);
  });
  const landed = (current: import("@playwright/test").Request) => { if (!current.redirectedTo()) flying.delete(root(current)); };
  page.on("requestfinished", landed);
  page.on("requestfailed", landed);
  const before = (await serverJournal(request)).length;

  // Act : l'app prend ses modèles chez Hugging Face et non dans le miroir local
  const started = Date.now();
  await page.goto(`${ISOLATED}?models=hub`);
  await expect(page.locator("#status")).toHaveText(/^Prête/, { timeout: 25 * 60_000 });
  const seconds = (Date.now() - started) / 1000;

  // Assert : trois fichiers distincts, jamais plus de deux à la fois, aucun pris au miroir local
  const expected = Object.keys(MODEL.files).map((file) => new URL(`${REMOTE}${file}`).pathname).sort();
  console.log(`[${testInfo.project.name}] premier lancement depuis Hugging Face : ${asked.size} fichiers en ${seconds.toFixed(0)} s, ${most} à la fois au plus`);
  expect([...asked].sort()).toEqual(expected);
  expect(most, "téléchargements simultanés").toBeGreaterThan(0);
  expect(most, "téléchargements simultanés").toBeLessThanOrEqual(2);
  expect((await serverJournal(request)).slice(before).filter(({ path }) => path.includes("/models/")).map(({ path }) => path)).toEqual([]);
  expect((await engineState(page)).model).toBe("models/fr-de.tzf.gz");

  // Act : réseau coupé, l'app est relancée et une dictée est faite
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("#status")).toHaveText(/^Prête/, { timeout: 120_000 });
  await useFakeMic(page, AUDIO);
  const text = await dictate(page);

  // Assert : les modèles venus de Hugging Face servent hors connexion
  const rate = wer(references[AUDIO].text, text);
  console.log(`[${testInfo.project.name}] dictée hors connexion après le téléchargement distant : WER ${(rate * 100).toFixed(1)} %\n    ${text}`);
  expect(rate).toBeLessThanOrEqual(MAX_WER);
});
