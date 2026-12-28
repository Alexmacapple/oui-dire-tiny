// Installe la chaîne Rust qui compile TinyASR, dans .rust/ à la racine du dépôt (RUSTUP_HOME et CARGO_HOME propres au
// projet). Rien n'est touché sur le poste : ni profil du shell, ni ~/.cargo, ni ~/.rustup, ni gestionnaire de paquets.
// rustup-init est téléchargé de static.rust-lang.org à une version épinglée, et son sha256 est contrôlé avant
// exécution. La chaîne elle-même (nightly datée, rust-src, cible wasm32-unknown-unknown) est celle que déclare
// rust-toolchain.toml : rustup la lit dans ce fichier. Relancer le script ne retélécharge rien.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

const RUSTUP_VERSION = "1.29.4";
/** sha256 de rustup-init par plateforme, publiés à côté de chaque binaire (rustup-init.sha256). */
const RUSTUP_INIT_SHA256 = {
  "aarch64-apple-darwin": "217d1f3386b158fa54c14e234bf59b060abfb955d511e2603e94ace0467796f8",
  "x86_64-apple-darwin": "f97e49b1b02ec47930267463c8f1167971e1cef8b664ef98eabb891cdd420d40",
  "x86_64-unknown-linux-gnu": "dd881cd289f588cae10e098b675fe77e2dc66cba7246a2ef2381f33a0f363c13",
  "aarch64-unknown-linux-gnu": "62688ed6e38d7331725d3d7d6029811188350be85d74f07f6edf22929a8a9125",
};

/** Les deux dossiers de la chaîne : toute commande cargo ou rustup du projet les reçoit. */
export const RUST_ENV = { RUSTUP_HOME: `${root}.rust/rustup`, CARGO_HOME: `${root}.rust/cargo` };
/** Le dossier des exécutables de la chaîne (cargo, rustc, rustup). */
export const RUST_BIN = `${RUST_ENV.CARGO_HOME}/bin`;

function hostTriple() {
  const arch = { arm64: "aarch64", x64: "x86_64" }[process.arch];
  const system = { darwin: "apple-darwin", linux: "unknown-linux-gnu" }[process.platform];
  const triple = `${arch}-${system}`;
  if (!arch || !system || !RUSTUP_INIT_SHA256[triple]) throw new Error(`plateforme sans rustup-init épinglé : ${process.platform} ${process.arch}`);
  return triple;
}

/** Lance un exécutable de la chaîne, dans le dépôt, avec les dossiers du projet. */
export function rust(command, args, options = {}) {
  return execFileSync(`${RUST_BIN}/${command}`, args, {
    cwd: root,
    stdio: "inherit",
    ...options,
    env: { ...process.env, ...RUST_ENV, PATH: `${RUST_BIN}:${process.env.PATH}`, ...options.env },
  });
}

async function installRustup() {
  const triple = hostTriple();
  const url = `https://static.rust-lang.org/rustup/archive/${RUSTUP_VERSION}/${triple}/rustup-init`;
  console.log(`rustup ${RUSTUP_VERSION} pour ${triple} : ${url}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`rustup-init : ${response.status} ${response.statusText}`);
  const binary = Buffer.from(await response.arrayBuffer());
  const sha256 = createHash("sha256").update(binary).digest("hex");
  if (sha256 !== RUSTUP_INIT_SHA256[triple]) throw new Error(`rustup-init refusé : sha256 ${sha256} au lieu de ${RUSTUP_INIT_SHA256[triple]}`);
  mkdirSync(`${root}.rust`, { recursive: true });
  const installer = `${root}.rust/rustup-init`;
  writeFileSync(installer, binary);
  chmodSync(installer, 0o755);
  try {
    // --no-modify-path : aucun profil du shell n'est modifié ; aucune chaîne par défaut : rust-toolchain.toml décide
    execFileSync(installer, ["-y", "--no-modify-path", "--default-toolchain", "none", "--profile", "minimal"], {
      cwd: root,
      stdio: "inherit",
      env: { ...process.env, ...RUST_ENV },
    });
  } finally {
    rmSync(installer, { force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (!existsSync(`${RUST_BIN}/rustup`)) await installRustup();
  // sans argument, rustup installe la chaîne de rust-toolchain.toml, avec ses composants et ses cibles
  rust("rustup", ["toolchain", "install"]);
  rust("rustc", ["-vV"]);
}
