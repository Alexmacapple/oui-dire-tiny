// Compile TinyASR en WebAssembly : la crate web de l'amont (vendor/tinyasr/web/wasm), non modifiée, avec la chaîne
// Rust du projet (scripts/install-rust.mjs, rust-toolchain.toml). Quatre binaires, comme l'amont (web/build.sh) :
//   - tinyasr.wasm            un fil, SIMD128 : partout ;
//   - tinyasr-relaxed.wasm    un fil, relaxed-SIMD : là où le navigateur l'a (environ 1,3 fois plus rapide) ;
//   - tinyasr-mt.wasm         plusieurs fils (atomiques, mémoire partagée importée) : page isolée ;
//   - tinyasr-mt-relaxed.wasm les deux.
// Les binaires à plusieurs fils recompilent la bibliothèque standard avec les atomiques (-Z build-std) : c'est ce qui
// impose Rust nightly et rust-src. Cargo télécharge alors de crates.io les dépendances de la bibliothèque standard,
// aux versions que verrouille le Cargo.lock de rust-src, donc la chaîne épinglée. TinyASR n'a aucune dépendance.
// Aucun .wasm n'est versionné : ils sont produits ici, dans .rust/target/, puis copiés dans le site par build.mjs.
import { cpSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { RUST_BIN, rust } from "./install-rust.mjs";
import { SHARED_MEMORY_PAGES, WASM_PAGE_BYTES } from "../src/engine/tinyasr_shared.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const CRATE = `${root}vendor/tinyasr/web/wasm`;
const TARGET = "wasm32-unknown-unknown";

// les fils auxiliaires reçoivent chacun leur pile et leur stockage local : le binaire exporte de quoi les poser
const THREAD_EXPORTS = ["__wasm_init_tls", "__tls_size", "__tls_align", "__stack_pointer"];
const THREAD_FLAGS = [
  "-C", "link-arg=--shared-memory",
  "-C", "link-arg=--import-memory",
  "-C", `link-arg=--initial-memory=${SHARED_MEMORY_PAGES.initial * WASM_PAGE_BYTES}`,
  "-C", `link-arg=--max-memory=${SHARED_MEMORY_PAGES.maximum * WASM_PAGE_BYTES}`,
  ...THREAD_EXPORTS.flatMap((name) => ["-C", `link-arg=--export=${name}`]),
];

/** Les binaires servis par le site : nom, jeux d'instructions, fils. */
export const VARIANTS = [
  { file: "tinyasr.wasm", dir: "st", features: "+simd128", threads: false },
  { file: "tinyasr-relaxed.wasm", dir: "st-relaxed", features: "+simd128,+relaxed-simd", threads: false },
  { file: "tinyasr-mt.wasm", dir: "mt", features: "+simd128,+atomics,+bulk-memory,+mutable-globals", threads: true },
  { file: "tinyasr-mt-relaxed.wasm", dir: "mt-relaxed", features: "+simd128,+relaxed-simd,+atomics,+bulk-memory,+mutable-globals", threads: true },
];

/** Les chemins du poste que le compilateur écrirait dans les binaires (messages de panique), et ce qui les remplace. */
function pathRemaps() {
  const sysroot = rust("rustc", ["--print", "sysroot"], { stdio: "pipe", encoding: "utf8" }).trim();
  const commit = /^commit-hash: (\w+)$/m.exec(rust("rustc", ["-vV"], { stdio: "pipe", encoding: "utf8" }))?.[1];
  if (!commit) throw new Error("rustc -vV ne donne pas son commit");
  // le dernier préfixe qui s'applique l'emporte : le dépôt d'abord, puis les sources de la bibliothèque standard,
  // rendues sous la forme que rustc leur donne d'ordinaire
  return [`--remap-path-prefix=${root.replace(/\/$/, "")}=.`, `--remap-path-prefix=${sysroot}/lib/rustlib/src/rust=/rustc/${commit}`];
}

/** Compile les quatre binaires et les copie dans `destination`. Un binaire déjà à jour n'est pas recompilé. */
export function buildWasm(destination) {
  if (!existsSync(`${RUST_BIN}/cargo`)) throw new Error("chaîne Rust absente : lancer npm run install-rust");
  if (!existsSync(`${CRATE}/Cargo.toml`)) throw new Error("vendor/tinyasr/web/wasm est absent");
  const remaps = pathRemaps();
  mkdirSync(destination, { recursive: true });
  for (const { file, dir, features, threads } of VARIANTS) {
    const flags = ["-C", `target-feature=${features}`, ...(threads ? THREAD_FLAGS : []), ...remaps];
    const targetDir = `${root}.rust/target/${dir}`;
    rust("cargo", [
      "build", "--release", "--target", TARGET, "--manifest-path", `${CRATE}/Cargo.toml`, "--target-dir", targetDir,
      ...(threads ? ["-Z", "build-std=std,panic_abort"] : []),
    ], { env: { CARGO_ENCODED_RUSTFLAGS: flags.join("\x1f") } });
    const built = `${targetDir}/${TARGET}/release/tinyasr_web.wasm`;
    // un chemin du poste dans un binaire publié donnerait le nom du compte qui l'a construit
    if (readFileSync(built).includes(Buffer.from(root.replace(/\/$/, "")))) throw new Error(`${file} contient le chemin du dépôt sur ce poste`);
    cpSync(built, `${destination}/${file}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const destination = process.argv[2] ?? `${root}.rust/wasm`;
  buildWasm(destination);
  console.log(`binaires prêts dans ${destination}`);
}
