// Sert Ouï-dire et Ouï-dire Tiny sous une même origine et deux chemins, comme le fera GitHub Pages
// (alexmacapple.github.io/oui-dire/ et /oui-dire-tiny/), pour vérifier qu'elles ne s'altèrent pas.
//   COEXISTENCE_REFERENCE  dossier d'un clone d'Ouï-dire construit (site/) avec son miroir de modèles (models/)
//   COEXISTENCE_PORT       premier port d'écoute (8795 par défaut)
// Deux ports, donc deux origines. Le premier envoie les en-têtes COOP et COEP : les deux apps sont isolées d'emblée.
// Le suivant ne les envoie pas, comme GitHub Pages : chaque app s'isole par son service worker. Sous /__test/ : le
// journal des requêtes reçues, et une version à substituer dans le sw.js d'une des deux apps, pour jouer sa mise à jour.
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { contentType, streamFile } from "../../scripts/serve.mjs";

const tiny = fileURLToPath(new URL("../../", import.meta.url));
const reference = process.env.COEXISTENCE_REFERENCE;
const port = Number(process.env.COEXISTENCE_PORT ?? 8795);
if (!reference || !existsSync(join(reference, "site", "index.html")) || !existsSync(join(tiny, "site", "index.html"))) {
  console.error("COEXISTENCE_REFERENCE doit désigner un clone d'Ouï-dire construit, et site/ doit exister ici (npm run build)");
  process.exit(1);
}

/** Préfixe d'URL -> dossier servi. Le plus long préfixe d'abord. */
const MOUNTS = [
  ["/oui-dire-tiny/models/", join(tiny, "models")],
  ["/oui-dire-tiny/", join(tiny, "site")],
  ["/oui-dire/models/", join(reference, "models")],
  ["/oui-dire/", join(reference, "site")],
];
const journal = [];
/** chemin de l'app -> version publiée de son sw.js */
const published = new Map();

function resolve(pathname) {
  for (const [prefix, dir] of MOUNTS) {
    if (!pathname.startsWith(prefix)) continue;
    const file = normalize(join(dir, pathname.slice(prefix.length)));
    if (file !== dir && !file.startsWith(dir + sep)) return null;
    return statSync(file, { throwIfNoEntry: false })?.isDirectory() ? join(file, "index.html") : file;
  }
  return null;
}

const handler = (listening, isolated) => (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const { pathname } = url;
  if (pathname === "/__test/journal") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }).end(JSON.stringify(journal));
    return;
  }
  if (pathname === "/__test/version-app") {
    const app = url.searchParams.get("app") ?? "", version = url.searchParams.get("v") ?? "";
    if (version) published.set(app, version);
    else published.delete(app);
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }).end(version);
    return;
  }
  journal.push({ receivedAt: Date.now(), port: listening, method: req.method, path: pathname });
  let file = null;
  try { file = resolve(decodeURIComponent(pathname)); } catch { /* URL mal encodée */ }
  const stat = file ? statSync(file, { throwIfNoEntry: false }) : undefined;
  if (!file || !stat?.isFile()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Introuvable");
    return;
  }
  const headers = {
    "Content-Type": contentType(file), "Content-Length": stat.size, "Cache-Control": "no-cache",
    ...(isolated ? { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp" } : {}),
  };
  const version = published.get(pathname.slice(0, -"sw.js".length));
  if (version && pathname.endsWith("/sw.js")) {
    const body = Buffer.from(readFileSync(file, "utf8").replace(/const VERSION = "[^"]*"/, `const VERSION = ${JSON.stringify(version)}`));
    res.writeHead(200, { ...headers, "Content-Length": body.length }).end(req.method === "HEAD" ? undefined : body);
    return;
  }
  res.writeHead(200, headers);
  if (req.method === "HEAD") res.end();
  else streamFile(file, res);
};
createServer(handler(port, true)).listen(port, "127.0.0.1", () => console.log(`coexistence : http://127.0.0.1:${port}/oui-dire/ et http://127.0.0.1:${port}/oui-dire-tiny/`));
createServer(handler(port + 1, false)).listen(port + 1, "127.0.0.1", () => console.log(`sans en-têtes d'isolation : http://127.0.0.1:${port + 1}/oui-dire/ et http://127.0.0.1:${port + 1}/oui-dire-tiny/`));
