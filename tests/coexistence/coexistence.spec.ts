// Ouï-dire et Ouï-dire Tiny servies par la même origine, sous deux chemins : elles partagent tout le stockage du
// navigateur (IndexedDB, Cache API, OPFS, localStorage, verrous) et ne sont séparées que par leurs noms. Chaque
// scénario est joué dans les deux sens. Cette séparation des noms n'est pas une isolation de sécurité : un code de
// la même origine peut lire et effacer les données des deux apps (ECARTS.md).
import { expect, test, type APIRequestContext, type BrowserContext, type Page } from "@playwright/test";
import { chooseImportFile, dictate, engine, expectReady, fakeMicDone, repeatedWav, slowEngine, startRecording, stopRecording, useFakeMic, type ServedRequest } from "../support/app.ts";

const PORT = Number(process.env.COEXISTENCE_PORT ?? 8795);
const ORIGIN = `http://127.0.0.1:${PORT}`;
/** Les mêmes apps servies sans en-têtes d'isolation, comme sur GitHub Pages : chacune s'isole par son service worker. */
const PLAIN = `http://127.0.0.1:${PORT + 1}`;
const SHORT = "fr-courte.wav", ONE_VOICE = "fr-une-voix.wav", TWO_VOICES = "fr-deux-voix.wav";

const REFERENCE = { name: "Ouï-dire", path: "/oui-dire/", database: "oui-dire", prefix: "oui-dire:", appCache: "oui-dire-app-", models: "cohere-transcribe-web-v1" };
const TINY = { name: "Ouï-dire Tiny", path: "/oui-dire-tiny/", database: "oui-dire-tiny", prefix: "oui-dire-tiny:", appCache: "oui-dire-tiny-app-", models: "oui-dire-tiny-modeles-v1" };
type App = typeof TINY;
/** Chaque scénario : une app agit, l'autre ne doit rien en voir ; puis l'inverse. */
const BOTH_WAYS: [App, App][] = [[REFERENCE, TINY], [TINY, REFERENCE]];

async function open(context: BrowserContext, app: App): Promise<Page> {
  const page = await context.newPage();
  await page.goto(`${ORIGIN}${app.path}`);
  await expectReady(page);
  return page;
}

/** Les séances d'une app, lues dans sa base. La base doit exister : l'app a été ouverte. */
const sessionIds = (page: Page, app: App): Promise<string[]> =>
  page.evaluate((name) => new Promise<string[]>((resolve, reject) => {
    const open = indexedDB.open(name);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const keys = open.result.transaction("sessions").objectStore("sessions").getAllKeys();
      keys.onerror = () => reject(keys.error);
      keys.onsuccess = () => { open.result.close(); resolve(keys.result as string[]); };
    };
  }), app.database);

/** Les copies de modèles d'une app sur l'appareil : fichiers de l'OPFS et entrées de son cache de modèles. */
const storedModels = (page: Page, app: App): Promise<string[]> =>
  page.evaluate(async (store) => {
    const names: string[] = [];
    try {
      const root = await navigator.storage.getDirectory() as unknown as { keys(): AsyncIterable<string> };
      for await (const name of root.keys()) if (name.startsWith(`${store}_`)) names.push(name);
    } catch { /* pas d'OPFS dans ce navigateur */ }
    if (await caches.has(store)) for (const request of await (await caches.open(store)).keys()) names.push(new URL(request.url).pathname + new URL(request.url).search);
    return names.sort();
  }, app.models);

const appCaches = (page: Page, app: App): Promise<string[]> => page.evaluate(async (prefix) => (await caches.keys()).filter((name) => name.startsWith(prefix)).sort(), app.appCache);
const heldLocks = (page: Page): Promise<string[]> => page.evaluate(async () => ((await navigator.locks.query()).held ?? []).map((lock) => lock.name ?? ""));
const journal = async (request: APIRequestContext) => (await (await request.get(`${ORIGIN}/__test/journal`)).json()) as ServedRequest[];
const modelRequests = async (request: APIRequestContext, from: number, app: App) => (await journal(request)).slice(from).filter((entry) => entry.path.startsWith(`${app.path}models/`)).map((entry) => entry.path);
const publish = async (request: APIRequestContext, app: App, version: string) => expect((await request.get(`${ORIGIN}/__test/version-app?app=${encodeURIComponent(app.path)}&v=${encodeURIComponent(version)}`)).ok()).toBe(true);

/** Ouvre les réglages d'une app après un rechargement : ce qu'elle y affiche, elle l'a relu dans le stockage. */
async function openSettings(page: Page, app: App): Promise<void> {
  await page.goto(`${ORIGIN}${app.path}#reglages`);
  await page.reload();
  await expectReady(page);
  await expect(page.locator("#view-settings")).toBeVisible();
}

/** Les réglages qu'une app affiche après un rechargement. */
async function expectSettings(page: Page, app: App, { language, backup }: { language: string; backup: boolean }): Promise<void> {
  await openSettings(page, app);
  await expect(page.getByLabel("Langue des prochaines séances"), `langue de ${app.name}`).toHaveValue(language);
  await expect(page.locator("#backup-enabled"), `copie de secours de ${app.name}`).toBeChecked({ checked: backup });
}

test.afterEach(async ({ request }) => {
  await publish(request, REFERENCE, "");
  await publish(request, TINY, "");
});

for (const [first, second] of BOTH_WAYS) {
  test(`installation et modèles : ${second.name} s'installe à côté de ${first.name} sans toucher à son service worker, à son cache ni à ses modèles`, async ({ context, request }) => {
    // Arrange : la première app installée, son modèle sur l'appareil
    const one = await open(context, first);
    const models = await storedModels(one, first), shell = await appCaches(one, first);
    expect(models.length, `${first.name} garde son modèle sur l'appareil`).toBeGreaterThan(0);
    expect(shell).toHaveLength(1);

    // Act : la seconde s'installe et charge son modèle
    const two = await open(context, second);

    // Assert : deux services workers, un par chemin ; rien de la première n'a bougé ; chacune a les siens
    expect(await two.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map((registration) => new URL(registration.scope).pathname).sort())).toEqual([first.path, second.path].sort());
    expect(await storedModels(two, first), `les modèles de ${first.name}`).toEqual(models);
    expect(await appCaches(two, first), `le cache de ${first.name}`).toEqual(shell);
    expect((await storedModels(two, second)).length, `${second.name} garde son modèle sur l'appareil`).toBeGreaterThan(0);
    expect(await appCaches(two, second)).toHaveLength(1);

    // les deux se relancent sans redemander un seul fichier de modèle
    const from = (await journal(request)).length;
    await one.reload();
    await expectReady(one);
    await two.reload();
    await expectReady(two);
    expect(await modelRequests(request, from, first)).toEqual([]);
    expect(await modelRequests(request, from, second)).toEqual([]);
  });

  test(`premier lancement : ${second.name}, ouverte après ${first.name}, s'annonce comme une première ouverture et non comme un modèle effacé`, async ({ context }) => {
    // Arrange : la première app a déjà chargé son modèle une fois
    await open(context, first);

    // Act : la seconde s'ouvre pour la première fois
    const two = await context.newPage();
    await two.goto(`${ORIGIN}${second.path}`);
    await expect(two.locator("#view-first")).toBeVisible();
    await expectReady(two);

    // Assert : le message réservé à un modèle effacé par le navigateur est resté caché
    await expect(two.locator("#first-cleared"), `${second.name} ne parle pas de données effacées`).toHaveJSProperty("hidden", true);
  });

  test(`locuteurs : l'identification des locuteurs allumée dans ${first.name} reste éteinte dans ${second.name}`, async ({ context }) => {
    // Arrange
    const one = await open(context, first), two = await open(context, second);
    const offered = "pour l'identification des locuteurs";

    // Act : l'adresse allume la fonction dans la première app
    await one.goto(`${ORIGIN}${first.path}?locuteurs=1#a-propos`);
    await expectReady(one);
    await expect(one.locator("#credit-wespeaker")).toContainText(offered);

    // Assert : la seconde, relancée, ne la propose pas ; la première la garde, sans le paramètre
    await two.goto(`${ORIGIN}${second.path}#a-propos`);
    await two.reload();
    await expectReady(two);
    await expect(two.locator("#credit-wespeaker")).toContainText("Projet WeSpeaker, licence CC BY 4.0");
    await expect(two.locator("#credit-wespeaker")).not.toContainText(offered);
    await one.goto(`${ORIGIN}${first.path}#a-propos`);
    await one.reload();
    await expectReady(one);
    await expect(one.locator("#credit-wespeaker")).toContainText(offered);
  });

  test(`isolation : sans en-têtes d'isolation, ${second.name} s'isole par son service worker, même après un rechargement interrompu de ${first.name} dans le même onglet`, async ({ page }) => {
    // Arrange : la première app, isolée par son service worker ; un rechargement interrompu a laissé sa marque dans l'onglet
    await page.goto(`${PLAIN}${first.path}`);
    await expectReady(page);
    expect(await page.evaluate(() => crossOriginIsolated), `${first.name} est isolée`).toBe(true);
    await page.evaluate((mark) => sessionStorage.setItem(mark, "1"), `${first.prefix}isolation-reload`);

    // Act : la seconde s'ouvre pour la première fois, dans le même onglet
    await page.goto(`${PLAIN}${second.path}`);
    await expectReady(page);

    // Assert : elle s'est rechargée pour s'isoler, et son moteur tourne à plusieurs fils
    expect(await page.evaluate(() => crossOriginIsolated), `${second.name} est isolée`).toBe(true);
    expect((await engine(page)).threads).toBeGreaterThan(1);
    expect(await page.evaluate((mark) => sessionStorage.getItem(mark), `${first.prefix}isolation-reload`), `la marque de ${first.name}`).toBe("1");
  });

  test(`réglages : la langue et la copie de secours choisies dans ${first.name} ne changent pas celles de ${second.name}`, async ({ context }) => {
    // Arrange
    const one = await open(context, first), two = await open(context, second);

    // Act : la première passe à l'anglais et active la copie de secours
    await openSettings(one, first);
    await one.getByLabel("Langue des prochaines séances").selectOption("en");
    await one.locator("#backup-enabled").check();

    // Assert : la seconde garde ses réglages d'origine ; puis elle en change, et la première revient au français, sans
    // que l'une touche aux réglages de l'autre (le français et l'anglais sont les seules langues communes aux deux apps)
    await expectSettings(two, second, { language: "fr", backup: false });
    await two.getByLabel("Langue des prochaines séances").selectOption("en");
    await one.getByLabel("Langue des prochaines séances").selectOption("fr");
    await expectSettings(one, first, { language: "fr", backup: true });
    await expectSettings(two, second, { language: "en", backup: false });
  });

  test(`séances : une dictée faite dans ${first.name} n'apparaît pas dans ${second.name}, et sa suppression n'efface rien dans l'autre`, async ({ context }) => {
    // Arrange
    const one = await open(context, first), two = await open(context, second);

    // Act : une dictée dans chaque app
    await useFakeMic(one, SHORT);
    const said = await dictate(one);
    expect(await sessionIds(one, first)).toHaveLength(1);
    expect(await sessionIds(one, second), `${second.name} n'a pas reçu la séance`).toEqual([]);
    await two.reload();
    await expectReady(two);
    await expect(two.locator("#sessions-title")).toHaveText("Aucune séance");
    await expect(two.locator("#sessions li")).toHaveCount(0);
    await useFakeMic(two, SHORT);
    const kept = await dictate(two);
    expect(said.trim()).not.toBe("");
    expect(kept.trim()).not.toBe("");
    expect(await sessionIds(two, first), `${first.name} n'a pas reçu la séance de ${second.name}`).toHaveLength(1);

    // Act : la séance de la première app est supprimée
    await one.locator("#delete-session").click();
    await one.locator("#delete-yes").click();
    await expect.poll(() => sessionIds(one, first)).toEqual([]);

    // Assert : celle de la seconde est intacte, texte compris
    const ids = await sessionIds(two, second);
    expect(ids).toHaveLength(1);
    await two.goto(`${ORIGIN}${second.path}`);
    await two.reload();
    await expectReady(two);
    await expect(two.locator("#sessions li")).toHaveCount(1);
    await two.locator("#sessions li").getByRole("link").click();
    await expect(two.locator("#session-text")).toHaveText(kept.trim());
    // et la première app, rouverte, n'a plus aucune séance
    await one.goto(`${ORIGIN}${first.path}`);
    await one.reload();
    await expectReady(one);
    await expect(one.locator("#sessions-title")).toHaveText("Aucune séance");
  });

  test(`verrous : pendant que ${first.name} enregistre ou rattrape, ${second.name} enregistre et rattrape aussi`, async ({ context }) => {
    // Arrange
    const one = await open(context, first), two = await open(context, second);

    // Act : les deux apps enregistrent en même temps
    await useFakeMic(one, ONE_VOICE);
    await startRecording(one);
    await useFakeMic(two, ONE_VOICE);
    await startRecording(two); // un verrou commun ferait échouer ce démarrage

    // Assert : chacune tient son verrou d'enregistrement, sous son nom
    expect(await heldLocks(two)).toEqual(expect.arrayContaining([`${first.prefix}enregistrement`, `${second.prefix}enregistrement`]));
    await fakeMicDone(one);
    await fakeMicDone(two);
    expect((await stopRecording(one)).trim()).not.toBe("");
    expect((await stopRecording(two)).trim()).not.toBe("");

    // Act : les deux apps transcrivent un fichier importé en même temps, moteur freiné pour que cela dure
    for (const page of [one, two]) {
      await page.evaluate(() => (location.hash = "#"));
      await slowEngine(page, 700);
      await chooseImportFile(page, repeatedWav(TWO_VOICES, 2));
      await expect(page.locator("#view-session")).toBeVisible({ timeout: 60_000 });
    }

    // Assert : deux verrous de rattrapage tenus ensemble, un par app, puis deux textes
    await expect.poll(async () => {
      const held = await heldLocks(two);
      return [first, second].map((app) => held.some((name) => name.startsWith(`${app.prefix}rattrapage:`)));
    }, { timeout: 60_000 }).toEqual([true, true]);
    for (const page of [one, two]) {
      await expect(page.locator("#session-catch-up")).toBeHidden({ timeout: 180_000 });
      await expect(page.locator("#session-text")).toContainText(/\p{L}{3,}/u);
    }
  });

  test(`diagnostic : la page de diagnostic de ${second.name} ne liste pas les séances de ${first.name}, et chacune mesure son moteur`, async ({ context }) => {
    // Arrange : une séance dans la première app, aucune dans la seconde
    const one = await open(context, first), two = await open(context, second);
    await useFakeMic(one, SHORT);
    await dictate(one);

    // Act : les deux pages de diagnostic, puis une mesure dans chacune
    const results: { sessions: number; text: string }[] = [];
    for (const page of [one, two]) {
      await page.goto(new URL("diagnostic.html", page.url().split("#")[0]).href);
      await expect(page.getByRole("status")).toHaveText("Prêt pour la mesure", { timeout: 120_000 });
      await page.getByRole("button", { name: "Lancer la mesure" }).click();
      await expect(page.getByRole("status")).toHaveText("Mesure terminée", { timeout: 120_000 });
      results.push({ sessions: await page.locator("#trace-session option").count(), text: await page.locator("#diag-text").innerText() });
    }

    // Assert
    expect(results[0].sessions, `${first.name} liste sa séance`).toBe(1);
    expect(results[1].sessions, `${second.name} n'en liste aucune`).toBe(0);
    for (const { text } of results) expect(text).toMatch(/moldavie/i);
  });

  test(`mise à jour : une nouvelle version de ${first.name} remplace son cache sans toucher à celui de ${second.name} ni à ses modèles`, async ({ context, request }) => {
    // Arrange
    const one = await open(context, first), two = await open(context, second);
    const shell = await appCaches(two, second), models = await storedModels(two, second);

    // Act : une version suivante de la première app est publiée, découverte, puis prend la main à la relance
    await publish(request, first, "version-suivante");
    await one.reload();
    await expect.poll(() => one.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting?.state ?? null), { timeout: 60_000 }).toBe("installed");
    await one.close();
    const next = await context.newPage();
    await next.goto(`${ORIGIN}/__test/journal`); // hors de la portée des deux services workers
    await expect.poll(() => appCaches(next, first), { timeout: 60_000 }).toEqual([`${first.appCache}${encodeURIComponent(first.path)}:version-suivante`]);

    // Assert : la seconde app n'a rien perdu, et se relance sans rien redemander de son modèle
    expect(await appCaches(next, second), `le cache de ${second.name}`).toEqual(shell);
    expect(await storedModels(next, second), `les modèles de ${second.name}`).toEqual(models);
    const from = (await journal(request)).length;
    await two.reload();
    await expectReady(two);
    expect(await modelRequests(request, from, second)).toEqual([]);
  });

  test(`effacement : quand les modèles de ${first.name} disparaissent de l'appareil, ${second.name} garde les siens, et ${first.name} retélécharge les siens seuls`, async ({ context, request }) => {
    // Arrange
    const one = await open(context, first), two = await open(context, second);
    const models = await storedModels(two, second);
    await one.close();

    // Act : les modèles de la première app sont effacés, comme le ferait le navigateur
    await two.evaluate(async (store) => {
      await caches.delete(store);
      try {
        const root = await navigator.storage.getDirectory() as unknown as FileSystemDirectoryHandle & { keys(): AsyncIterable<string> };
        const names: string[] = [];
        for await (const name of root.keys()) if (name.startsWith(`${store}_`)) names.push(name);
        for (const name of names) await root.removeEntry(name);
      } catch { /* pas d'OPFS dans ce navigateur */ }
    }, first.models);
    expect(await storedModels(two, first)).toEqual([]);
    const from = (await journal(request)).length;

    // Assert : la seconde se relance sans réseau pour son modèle ; la première retélécharge le sien, et lui seul
    await two.reload();
    await expectReady(two);
    expect(await modelRequests(request, from, second)).toEqual([]);
    const again = await open(context, first);
    expect((await modelRequests(request, from, first)).length, `${first.name} retélécharge son modèle`).toBeGreaterThan(0);
    expect(await modelRequests(request, from, second)).toEqual([]);
    expect(await storedModels(again, second), `les modèles de ${second.name}`).toEqual(models);
  });
}
