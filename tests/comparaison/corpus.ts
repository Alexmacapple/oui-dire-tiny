// Prépare le corpus de la comparaison des moteurs, dans un dossier hors Git.
// La part publique vient du dépôt : les 3 extraits français des tests et les extraits FLEURS des autres langues de
// l'app (app/assets/model.json : l'anglais seul depuis le passage à deux langues) ; les deux apps sont mesurées dessus.
// La part privée, facultative, est lue sur place et convertie en WAV 16 kHz mono 16 bits, avec 0,5 s de silence en
// tête et 1,5 s en fin, par ffmpeg : rien n'en est copié dans le dépôt.
//   <voix>  dossier d'un essai de voix : longueur/ref-long.wav et .txt, paires.json [{ nom, audio, texte }]
//   <film>  dossier d'un film : narration-synthesis.json { clips: [{ key, audio_ref, text }] }
// Usage : node tests/comparaison/corpus.ts <sortie> [<voix> <film>]
// Écrit <sortie>/corpus.json : [{ corpus, nom, audio, texte, langue }].
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

type Clip = { corpus: string; nom: string; audio: string; texte: string; langue: string };

const [out, voice, film] = process.argv.slice(2);
if (!out) throw new Error("usage : node tests/comparaison/corpus.ts <sortie> [<voix> <film>]");
const fixtures = resolve(import.meta.dirname, "../fixtures/audio");
const readJson = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;
const languageName = new Intl.DisplayNames(["fr"], { type: "language" });
const appLanguages = Object.keys(readJson<{ languages: Record<string, unknown> }>(resolve(import.meta.dirname, "../../app/assets/model.json")).languages);
const clips: Clip[] = [];

/** Convertit un audio privé dans le dossier de sortie et rend le chemin du WAV. */
function converted(source: string, name: string): string {
  const target = join(out, "audio", `${name}.wav`);
  execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-y", "-i", source, "-af", "adelay=500:all=1,apad=pad_dur=1.5", "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", "-bitexact", "-map_metadata", "-1", target]);
  return target;
}

for (const [name, { text }] of Object.entries(readJson<Record<string, { text: string }>>(join(fixtures, "references.json")))) {
  clips.push({ corpus: "Extraits français d'Ouï-dire (FLEURS)", nom: name.replace(/\.wav$/, ""), audio: join(fixtures, name), texte: text, langue: "fr" });
}

if (voice && film) {
  mkdirSync(join(out, "audio"), { recursive: true });
  clips.push({ corpus: "Voix réelle", nom: "ref-long", audio: converted(join(voice, "longueur/ref-long.wav"), "ref-long"), texte: readFileSync(join(voice, "longueur/ref-long.txt"), "utf8").trim(), langue: "fr" });
  for (const pair of readJson<{ nom: string; audio: string; texte: string }[]>(join(voice, "paires.json"))) {
    clips.push({ corpus: "Synthèse, 5 phrases", nom: `phrase-${pair.nom}`, audio: converted(join(voice, pair.audio), `phrase-${pair.nom}`), texte: pair.texte, langue: "fr" });
  }
  for (const clip of readJson<{ clips: { key: string; audio_ref: string; text: string }[] }>(join(film, "narration-synthesis.json")).clips) {
    clips.push({ corpus: "Synthèse, 40 répliques", nom: `film-${clip.key}`, audio: converted(join(film, clip.audio_ref), `film-${clip.key}`), texte: clip.text, langue: "fr" });
  }
}

for (const [code, { text }] of Object.entries(readJson<Record<string, { text: string }>>(join(fixtures, "langues/references.json")))) {
  if (!appLanguages.includes(code)) continue; // une langue que l'app ne propose plus
  clips.push({ corpus: `FLEURS, ${languageName.of(code)}`, nom: `fleurs-${code}`, audio: join(fixtures, "langues", `${code}.wav`), texte: text, langue: code });
}

if (new Set(clips.map((clip) => clip.nom)).size !== clips.length) throw new Error("deux extraits portent le même nom");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "corpus.json"), JSON.stringify(clips, null, 1));
console.log(`${clips.length} extraits écrits dans ${join(out, "corpus.json")}`);
