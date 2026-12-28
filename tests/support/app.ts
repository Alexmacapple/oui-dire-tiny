// Outils communs aux tests de bout en bout : les deux origines du serveur local, le faux micro, les références.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect } from "@playwright/test";
import type { APIRequestContext, BrowserContext, Page } from "@playwright/test";
import { wavSamples } from "./wav.ts";

import { ISOLATED } from "../../scripts/ports.ts";
export { ISOLATED, PLAIN } from "../../scripts/ports.ts";

/** Noter le départ côté navigateur, avant même que le worker puisse demander le modèle. */
export async function watchModelStart(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const events: string[] = [];
    Reflect.set(window, "modelStartEvents", events);
    document.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("#install-browser")) events.push("choix");
    }, true);
    window.Worker = new Proxy(Worker, {
      construct(target, args) {
        if (String(args[0]).includes("engine_worker.js")) events.push("moteur");
        return Reflect.construct(target, args);
      },
    });
    const fetch = window.fetch;
    window.fetch = (...args) => {
      const url = new URL(args[0] instanceof Request ? args[0].url : String(args[0]), location.href);
      if (url.pathname.includes("/models/") || url.hostname === "huggingface.co") events.push("modèle");
      return fetch(...args);
    };
  });
}

export async function expectChoiceFirst(page: Page): Promise<void> {
  const events = await page.evaluate(() => Reflect.get(window, "modelStartEvents") as string[]);
  expect(events[0], JSON.stringify(events)).toBe("choix");
  expect(events.slice(1)).toEqual(expect.arrayContaining([expect.stringMatching(/^(moteur|modèle)$/)]));
}

/** Le seuil de la spec : taux d'erreur sur les mots de 15 % au plus. */
export const MAX_WER = 0.15;

type Reference = { voices: number; seconds: number; text: string };
export const references: Record<string, Reference> = JSON.parse(
  readFileSync(new URL("../fixtures/audio/references.json", import.meta.url), "utf8"),
);

declare global {
  interface Window {
    /** se résout quand le faux micro a fini de jouer son fichier */
    fakeMicDone?: Promise<unknown>;
  }
}

/**
 * Remplace le micro par un fichier audio de référence : getUserMedia rend un flux qui joue ce fichier, suivi
 * de silence. Technique du faux micro d'Earshot (Robert Wittams, Apache-2.0, src/fakemic.ts au commit
 * 1fae56383b5d5eb9ac553cd78278004aaefd6445), avec deux changements :
 * - le remplacement est posé sur MediaDevices.prototype et non sur navigator.mediaDevices : WebKit recycle
 *   l'enveloppe JavaScript de cet objet au ramasse-miettes et perd alors la propriété ajoutée (constaté :
 *   le vrai getUserMedia était rappelé, de façon intermittente, après le chargement du modèle) ;
 * - le contexte audio et sa source sont gardés dans window.fakeMicNodes, pour la même raison.
 */
export async function useFakeMic(page: Page, file: string | Buffer): Promise<void> {
  // le fichier est passé depuis Node, sans requête : le faux micro marche aussi réseau coupé
  const encoded = (typeof file === "string" ? readFileSync(new URL(`../fixtures/audio/${file}`, import.meta.url)) : file).toString("base64");
  await page.evaluate((base64) => {
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)).buffer;
    MediaDevices.prototype.getUserMedia = async () => {
      const ctx = new AudioContext();
      const buffer = await ctx.decodeAudioData(bytes.slice(0));
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const destination = ctx.createMediaStreamDestination();
      source.connect(destination);
      source.start(ctx.currentTime + 1); // laisse au worklet de capture le temps de se charger
      window.fakeMicDone = new Promise((resolve) => (source.onended = resolve));
      (window as unknown as { fakeMicNodes: unknown[] }).fakeMicNodes = [ctx, source, destination];
      return destination.stream;
    };
  }, encoded);
}

/** Attend que le faux micro ait fini de jouer son fichier. */
export async function fakeMicDone(page: Page): Promise<void> {
  await page.waitForFunction(() => window.fakeMicDone !== undefined);
  await page.evaluate(() => window.fakeMicDone);
}

/** Refuse et consigne toute requête réseau qui sort du serveur local. Rend la liste des URL tentées.
 * Seuls http(s) et ws(s) sont visés : dans WebKit, les URL blob: (le module du worklet audio) passent aussi
 * par l'interception, avec un nom d'hôte vide, et ne sont pas des requêtes réseau. context.route ne voit pas
 * les WebSocket : ils passent par routeWebSocket. */
export async function forbidOffsiteRequests(context: BrowserContext): Promise<string[]> {
  const attempted: string[] = [];
  const offsite = (url: URL) => /^(https?|wss?):$/.test(url.protocol) && url.hostname !== "127.0.0.1";
  await context.route(offsite, async (route) => {
    attempted.push(route.request().url());
    await route.abort();
  });
  await context.routeWebSocket(offsite, async (socket) => {
    attempted.push(socket.url());
    await socket.close();
  });
  return attempted;
}

const CANARY = "https://temoin.hf.co/garde-reseau";
const ENGINE_CANARY = "https://temoin-moteur.hf.co/";

/**
 * Vérifie qu'aucune requête n'est sortie du poste, et que le garde n'était pas aveugle : deux requêtes témoins hors
 * site doivent être les seules consignées. La première part de la page. La seconde part d'un worker du moteur : le
 * moteur tourne dans un worker, dont les requêtes ne passent pas par la page. Ce worker est ouvert pour l'occasion
 * par le module du moteur lui-même (la CSP, worker-src 'self', interdit un worker témoin en blob:), et il demande un
 * faux modèle de voix à l'hôte témoin, par le chemin de téléchargement des vrais modèles.
 * Constaté : dans WebKit, l'interception de Playwright ne voit plus rien dès qu'un service worker contrôle la page.
 * Les tests qui emploient ce garde bloquent donc le service worker (test.use({ serviceWorkers: "block" })), et ces
 * témoins le prouvent à chaque fois.
 */
export async function expectNoOffsiteRequests(page: Page, attempted: string[]): Promise<void> {
  await page.evaluate((url) => fetch(url).catch(() => undefined), CANARY);
  const refused = await page.evaluate(async (dir) => {
    const { openModels } = await import(new URL("js/engine/engine.js", document.baseURI).href);
    const { host } = await openModels("worker");
    const manifest = { files: { "garde-reseau": { size: 1, sha256: "0".repeat(64) } } };
    return host.loadVoice({ dir, manifest, threads: 1 }).then(() => "chargé", (error: Error) => error.message);
  }, ENGINE_CANARY);
  expect(refused, "le faux modèle du témoin ne peut pas être chargé").toContain("temoin-moteur.hf.co est injoignable");
  expect(attempted, "seules les deux requêtes témoins doivent avoir tenté de sortir du poste").toEqual([CANARY, `${ENGINE_CANARY}garde-reseau`]);
}

/** Attend que le modèle soit chargé : l'accueil dit « Prête. » (ou « Prête, hors connexion. »). */
export async function expectReady(page: Page): Promise<void> {
  await expect(page.locator("#status")).toHaveText(/^Prête/, { timeout: 120_000 });
}

/** Ouvre l'app et attend que le modèle soit chargé. */
export async function openReady(page: Page, origin: string): Promise<void> {
  await page.goto(origin);
  await expectReady(page);
}

/** L'état du moteur, que l'app expose sur l'élément racine de la page. */
export async function engine(page: Page): Promise<{ device: string; threads: number; isolated: string; source: string }> {
  return page.evaluate(() => {
    const { engineDevice, engineThreads, engineIsolated, engineSource } = document.documentElement.dataset;
    return { device: engineDevice ?? "", threads: Number(engineThreads), isolated: engineIsolated ?? "", source: engineSource ?? "" };
  });
}

/** Confie un fichier de référence au moteur, comme un énoncé du direct, sans passer par l'interface. */
export async function recognize(page: Page, file: string, language: string): Promise<{ text: string; milliseconds: number }> {
  const samples = wavSamples(readFileSync(new URL(`../fixtures/audio/${file}`, import.meta.url)));
  return page.evaluate(async ([encoded, code]) => {
    type Engine = { transcribeChunk(audio: Float32Array, options: { language: string }): Promise<{ text: string }> };
    const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
    const audio = Float32Array.from(new Int16Array(bytes.buffer), (sample) => sample / 32768);
    const started = performance.now();
    const { text } = await (globalThis as unknown as { ouiDire: { speech: Engine } }).ouiDire.speech.transcribeChunk(audio, { language: code });
    return { text, milliseconds: performance.now() - started };
  }, [samples.toString("base64"), language] as const);
}

/** Un passage du micro par le moteur : une relecture provisoire, ou la validation d'un énoncé (`final`). */
export type ChunkCall = { final: boolean; seconds: number; text: string };

/** Consigne chaque passage du micro par le moteur, pour distinguer ce qui a été relu de ce qui a été validé. */
export async function watchChunks(page: Page): Promise<void> {
  await page.evaluate(() => {
    type Engine = { transcribeChunk: (audio: Float32Array, options?: { timestamps?: boolean }) => Promise<{ text: string }> };
    const { speech } = (globalThis as unknown as { ouiDire: { speech: Engine } }).ouiDire;
    const chunk = speech.transcribeChunk.bind(speech);
    const calls: { final: boolean; seconds: number; text: string }[] = [];
    Object.assign(window, { chunkCalls: calls });
    speech.transcribeChunk = async (audio, options) => {
      const result = await chunk(audio, options);
      calls.push({ final: options?.timestamps === true, seconds: audio.length / 16000, text: result.text });
      return result;
    };
  });
}

/** Les passages consignés depuis watchChunks. */
export async function chunkCalls(page: Page): Promise<ChunkCall[]> {
  return page.evaluate(() => (window as unknown as { chunkCalls: { final: boolean; seconds: number; text: string }[] }).chunkCalls.slice());
}

/** Ce que le moteur a en mémoire et ce qu'il vient de reconnaître (src/engine/asr.ts, EngineState). */
export async function engineState(page: Page): Promise<import("../../src/engine/asr.ts").EngineState> {
  return page.evaluate(() => (globalThis as unknown as { ouiDire: { speech: { state(): Promise<import("../../src/engine/asr.ts").EngineState> } } }).ouiDire.speech.state());
}

/** Choisit la langue des prochaines séances dans les réglages, puis revient à l'accueil. */
export async function chooseLanguage(page: Page, code: string): Promise<void> {
  await page.getByRole("link", { name: "Réglages" }).click();
  await page.getByLabel("Langue des prochaines séances").selectOption(code);
  await page.getByRole("link", { name: "Séances" }).click();
}

/** Démarre un enregistrement et attend le bandeau « Enregistrement en cours » ; un message d'erreur fait échouer. */
export async function startRecording(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Démarrer l'enregistrement" }).click();
  await expect(page.locator("#recording-band:not([hidden]), #failure:not([hidden])").first(), "l'enregistrement doit démarrer sans message d'erreur")
    .toHaveText("Enregistrement en cours");
}

/** Confirme l’arrêt sans attendre la fin du rattrapage. */
export async function confirmStop(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Arrêter", exact: true }).click();
  await page.getByRole("button", { name: "Oui, arrêter" }).click();
}

/** Arrête l’enregistrement et attend l’écran de la séance. Rend le texte de la séance. */
export async function stopRecording(page: Page): Promise<string> {
  await confirmStop(page);
  await expect(page.locator("#view-session")).toBeVisible({ timeout: 120_000 });
  return page.locator("#session-text").innerText();
}

/** Dicte le fichier posé par useFakeMic, du démarrage à la fin de la transcription, et rend le texte de la séance. */
export async function dictate(page: Page): Promise<string> {
  await startRecording(page);
  await fakeMicDone(page);
  await page.waitForTimeout(1500); // le silence de fin du fichier clôt le dernier énoncé
  return stopRecording(page);
}

/** Une requête reçue par le serveur local : sur quel port, quelle méthode, quel chemin. */
export type ServedRequest = { receivedAt: number; port: number; method: string; path: string };

/**
 * Le journal des requêtes reçues par le serveur local. Il sert de témoin du réseau quand un service worker
 * contrôle la page, cas où l'interception de Playwright est aveugle dans WebKit : ce que le serveur n'a pas
 * reçu n'a pas été demandé au réseau. Il ne voit pas les requêtes vers d'autres hôtes.
 */
export async function serverJournal(request: APIRequestContext): Promise<ServedRequest[]> {
  return (await request.get(new URL("/__test/journal", ISOLATED).href)).json();
}

/** Fait servir sw.js avec une autre version, comme après une mise à jour de l'app ("" : la version construite). */
export async function publishAppVersion(request: APIRequestContext, version: string): Promise<void> {
  const url = new URL("/__test/version-app", ISOLATED);
  url.searchParams.set("v", version);
  expect((await request.get(url.href)).ok()).toBe(true);
}

/** Fait répondre « introuvable » au serveur pour le fichier dont le chemin finit par `file` ("" : plus aucun). */
export async function withholdFile(request: APIRequestContext, file: string): Promise<void> {
  const url = new URL("/__test/introuvable", ISOLATED);
  url.searchParams.set("fichier", file);
  expect((await request.get(url.href)).ok()).toBe(true);
}

/** Les fiches de séance telles qu'elles sont dans le stockage de l'appareil (IndexedDB), sans passer par l'app. */
export async function storedSessions(page: Page): Promise<import("../../src/sessions.ts").Session[]> {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open("oui-dire-tiny");
    // base absente : ne pas la créer vide en version 1 (l'app ne créerait plus ses magasins) ; échouer clairement
    open.onupgradeneeded = () => open.transaction?.abort();
    open.onerror = () => reject(new Error(`base oui-dire-tiny absente (ouvrir l'app d'abord) ou illisible : ${open.error?.message}`));
    open.onsuccess = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains("sessions")) {
        db.close();
        resolve([]);
        return;
      }
      const all = db.transaction("sessions").objectStore("sessions").getAll();
      all.onerror = () => reject(all.error);
      all.onsuccess = () => {
        db.close();
        resolve(all.result);
      };
    };
  }));
}

/** Les secondes d'audio réellement présentes dans le stockage pour une séance (somme de ses tranches). */
export async function storedAudioSeconds(page: Page, sessionId: string): Promise<number> {
  return page.evaluate((id) => new Promise<number>((resolve, reject) => {
    const open = indexedDB.open("oui-dire-tiny");
    // base absente : ne pas la créer vide en version 1 (l'app ne créerait plus ses magasins) ; échouer clairement
    open.onupgradeneeded = () => open.transaction?.abort();
    open.onerror = () => reject(new Error(`base oui-dire-tiny absente (ouvrir l'app d'abord) ou illisible : ${open.error?.message}`));
    open.onsuccess = () => {
      const db = open.result;
      const all = db.transaction("slices").objectStore("slices").getAll(IDBKeyRange.bound([id], [id, []]));
      all.onerror = () => reject(all.error);
      all.onsuccess = () => {
        db.close();
        resolve(all.result.reduce((bytes: number, slice: ArrayBuffer) => bytes + slice.byteLength, 0) / 32_000);
      };
    };
  }), sessionId);
}

/**
 * Ralentit le moteur : chaque passage de transcription du micro attend d'abord ce délai, et la transcription d'un
 * fichier attend ce délai après chaque énoncé (le moteur attend la fin de onSegment avant de continuer). Sert à
 * fabriquer un arriéré, ou à tenir lieu de fichier long.
 */
export async function slowEngine(page: Page, milliseconds: number): Promise<void> {
  await page.evaluate((delay) => {
    type Options = { onSegment?: (...args: unknown[]) => unknown };
    type Engine = { transcribeChunk: (...args: unknown[]) => Promise<unknown>; transcribe: (audio: unknown, options?: Options) => Promise<unknown> };
    const { speech } = (globalThis as unknown as { ouiDire: { speech: Engine } }).ouiDire;
    const wait = () => new Promise((resolve) => setTimeout(resolve, delay));
    const chunk = speech.transcribeChunk.bind(speech);
    speech.transcribeChunk = async (...args) => {
      await wait();
      return chunk(...args);
    };
    const whole = speech.transcribe.bind(speech);
    speech.transcribe = (audio, options = {}) => whole(audio, {
      ...options,
      onSegment: async (...args) => {
        await options.onSegment?.(...args);
        await wait();
      },
    });
  }, milliseconds);
}

/** Écrit une fiche de séance dans le stockage, sans passer par l'app (qui doit avoir été ouverte une fois). */
export async function putStoredSession(page: Page, record: Record<string, unknown>): Promise<void> {
  await page.evaluate((value) => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open("oui-dire-tiny");
    // base absente : ne pas la créer vide en version 1 (l'app ne créerait plus ses magasins) ; échouer clairement
    open.onupgradeneeded = () => open.transaction?.abort();
    open.onerror = () => reject(new Error(`base oui-dire-tiny absente (ouvrir l'app d'abord) ou illisible : ${open.error?.message}`));
    open.onsuccess = () => {
      const transaction = open.result.transaction("sessions", "readwrite");
      transaction.objectStore("sessions").put(value);
      transaction.oncomplete = () => {
        open.result.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error);
    };
  }), record);
}

/** Note ce que l'app écrit dans le presse-papiers et ce qu'elle donne à la feuille de partage (window.outbox). */
export async function watchOutbox(page: Page, options: { share: boolean }): Promise<void> {
  await page.addInitScript((withShare) => {
    const outbox = { copied: [] as string[], shared: [] as unknown[] };
    Object.assign(window, { outbox });
    const real = navigator.clipboard?.writeText?.bind(navigator.clipboard);
    Object.defineProperty(Clipboard.prototype, "writeText", {
      configurable: true,
      value: async (text: string) => {
        outbox.copied.push(text);
        await real?.(text).catch(() => undefined); // le vrai presse-papiers quand le navigateur l'autorise
      },
    });
    Object.defineProperty(Navigator.prototype, "share", {
      configurable: true,
      value: withShare ? async (data: unknown) => { outbox.shared.push(data); } : undefined,
    });
  }, options.share);
}

export async function outbox(page: Page): Promise<{ copied: string[]; shared: { title?: string; text?: string }[] }> {
  return page.evaluate(() => (window as unknown as { outbox: { copied: string[]; shared: { title?: string; text?: string }[] } }).outbox);
}

/** Écrit une tranche d'audio (du silence) dans le stockage, sans passer par l'app. */
export async function putStoredSlice(page: Page, sessionId: string, pieceId: string, index: number, seconds: number): Promise<void> {
  await page.evaluate(([session, piece, rank, bytes]) => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open("oui-dire-tiny");
    // base absente : ne pas la créer vide en version 1 (l'app ne créerait plus ses magasins) ; échouer clairement
    open.onupgradeneeded = () => open.transaction?.abort();
    open.onerror = () => reject(new Error(`base oui-dire-tiny absente (ouvrir l'app d'abord) ou illisible : ${open.error?.message}`));
    open.onsuccess = () => {
      const transaction = open.result.transaction("slices", "readwrite");
      transaction.objectStore("slices").put(new ArrayBuffer(bytes as number), [session, piece, rank]);
      transaction.oncomplete = () => {
        open.result.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error);
    };
  }), [sessionId, pieceId, index, seconds * 32_000] as const);
}

/**
 * Écrit l'audio d'un fichier WAV dans le stockage, par tranches de 5 s comme le fait l'enregistreur, sans passer
 * par l'app. Rend ce que la fiche du morceau doit en dire.
 */
export async function putStoredAudio(page: Page, sessionId: string, pieceId: string, wav: Buffer): Promise<{ savedSeconds: number; slices: number }> {
  const samples = wavSamples(wav);
  const sliceBytes = 5 * 32_000;
  const slices = Math.ceil(samples.length / sliceBytes);
  await page.evaluate(([session, piece, encoded, size]) => new Promise<void>((resolve, reject) => {
    const bytes = Uint8Array.from(atob(encoded as string), (char) => char.charCodeAt(0));
    const open = indexedDB.open("oui-dire-tiny");
    open.onupgradeneeded = () => open.transaction?.abort();
    open.onerror = () => reject(new Error(`base oui-dire-tiny absente (ouvrir l'app d'abord) ou illisible : ${open.error?.message}`));
    open.onsuccess = () => {
      const transaction = open.result.transaction("slices", "readwrite");
      for (let at = 0, rank = 0; at < bytes.length; at += size as number, rank++) {
        transaction.objectStore("slices").put(bytes.slice(at, at + (size as number)).buffer, [session, piece, rank]);
      }
      transaction.oncomplete = () => {
        open.result.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error);
    };
  }), [sessionId, pieceId, samples.toString("base64"), sliceBytes] as const);
  return { savedSeconds: samples.length / 32_000, slices };
}

/** Le nombre de tranches d'audio présentes dans le stockage, toutes séances confondues. */
export async function storedSliceCount(page: Page): Promise<number> {
  return page.evaluate(() => new Promise<number>((resolve, reject) => {
    const open = indexedDB.open("oui-dire-tiny");
    // base absente : ne pas la créer vide en version 1 (l'app ne créerait plus ses magasins) ; échouer clairement
    open.onupgradeneeded = () => open.transaction?.abort();
    open.onerror = () => reject(new Error(`base oui-dire-tiny absente (ouvrir l'app d'abord) ou illisible : ${open.error?.message}`));
    open.onsuccess = () => {
      const count = open.result.transaction("slices").objectStore("slices").count();
      count.onsuccess = () => {
        open.result.close();
        resolve(count.result);
      };
      count.onerror = () => reject(count.error);
    };
  }));
}

/** Fixe la réponse du navigateur à la demande de stockage persistant. */
export async function setStoragePersistence(page: Page, granted: boolean): Promise<void> {
  await page.addInitScript((value) => {
    Object.defineProperty(StorageManager.prototype, "persisted", { configurable: true, value: async () => value });
    Object.defineProperty(StorageManager.prototype, "persist", { configurable: true, value: async () => value });
  }, granted);
}

/** Choisit un fichier dans « Importer un fichier », comme le ferait le sélecteur du téléphone. */
export async function chooseImportFile(page: Page, file: string | { name: string; mimeType: string; buffer: Buffer }): Promise<void> {
  await expect(page.getByRole("button", { name: "Importer un fichier" })).toBeEnabled();
  await page.locator("#import-file").setInputFiles(typeof file === "string" ? fileURLToPath(new URL(`../fixtures/${file}`, import.meta.url)) : file);
}

/** Un fichier WAV fait d'un fichier de référence mis bout à bout plusieurs fois : un fichier « long » pour l'import. */
export function repeatedWav(file: string, times: number): { name: string; mimeType: string; buffer: Buffer } {
  return { ...sequenceWav(Array.from({ length: times }, () => file)), name: `long-${file}` };
}

/** Un fichier de référence entier, ou sa partie entre `from` et `to` secondes. */
export type Clip = string | { file: string; from: number; to: number };

/**
 * Un fichier WAV fait de fichiers de référence (ou de leurs parties) mis bout à bout, chacun suivi de `gapSeconds`
 * de silence en plus du sien. Rend aussi où commence chaque fichier, en secondes.
 */
export function sequenceWav(files: Clip[], gapSeconds = 0): { name: string; mimeType: string; buffer: Buffer; starts: number[]; seconds: number } {
  const gap = Buffer.alloc(Math.round(gapSeconds * 16000) * 2);
  // l'en-tête écrit ci-dessous est celui d'un WAV 16 kHz mono 16 bits : wavSamples refuse tout autre format
  const samplesOf = (clip: Clip): Buffer => {
    const samples = wavSamples(readFileSync(new URL(`../fixtures/audio/${typeof clip === "string" ? clip : clip.file}`, import.meta.url)));
    return typeof clip === "string" ? samples : samples.subarray(Math.round(clip.from * 16000) * 2, Math.round(clip.to * 16000) * 2);
  };
  const parts = files.flatMap((clip) => [samplesOf(clip), gap]);
  const starts: number[] = [];
  let bytes = 0;
  parts.forEach((part, index) => {
    if (index % 2 === 0) starts.push(bytes / 32_000);
    bytes += part.length;
  });
  return { name: `suite-${files.length}.wav`, mimeType: "audio/wav", buffer: wavFile(Buffer.concat(parts)), starts, seconds: bytes / 32_000 };
}

/** Un fichier WAV 16 kHz mono 16 bits fait de ces échantillons. */
function wavFile(samples: Buffer): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "latin1");
  header.writeUInt32LE(36 + samples.length, 4);
  header.write("WAVEfmt ", 8, "latin1");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(16000, 24);
  header.writeUInt32LE(32000, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36, "latin1");
  header.writeUInt32LE(samples.length, 40);
  return Buffer.concat([header, samples]);
}
