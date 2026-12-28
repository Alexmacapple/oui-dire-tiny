// Bilan de la comparaison : joint les textes relevés par moteurs.spec.ts aux textes de référence du corpus, et
// compte les erreurs. Deux taux par extrait : le brut, et le normalisé, où seules les écritures d'un même nombre
// sont neutralisées (tests/support/nombres.ts). Les écarts qui touchent une valeur numérique sont listés à part.
// La neutralisation des nombres est écrite pour le français : dans une autre langue, le taux normalisé est le taux
// brut, et un nombre écrit en chiffres au lieu de lettres compte comme une erreur ; ces différences sont listées
// sous un autre titre que les valeurs fausses du français. Le chinois et le japonais, écrits sans espaces entre les
// mots, se comptent par caractère.
// Usage : node tests/comparaison/bilan.ts <corpus.json> <dossier des résultats> <dossier de sortie>
// Écrit bilan.json (tout), bilan.md (les totaux), par-extrait.md (les deux taux de chaque extrait, sans aucun texte :
// publiable même quand le corpus est privé) et textes-bruts.md (chaque texte obtenu).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { differences, numberWords, type Difference } from "../support/nombres.ts";
import { characters, words } from "../support/wer.ts";

type Clip = { corpus: string; nom: string; audio: string; texte: string; langue?: string };
type Take = { text: string; engineMs: number; wallMs?: number; stopMs?: number };
type Measured = { corpus: string; name: string; seconds: number; import: Take; dictation: Take };
type Run = {
  app: string; browser: string; firstLaunchMs: number; warmLaunchMs: number;
  firstLaunch: { requests: number; bytes: number; modelBytes: number }; warmLaunch: { requests: number; bytes: number; modelBytes: number };
  engine: { device: string; threads: number; isolated: string; source: string };
  diagnostic: Record<string, string>[]; clips: Measured[];
};
type Score = { text: string; unit: string; errors: number; words: number; normalizedErrors: number; normalizedWords: number; numeric: Difference[]; engineMs: number; seconds: number };

const [corpusFile, resultsDir, outDir] = process.argv.slice(2);
const corpus: Clip[] = JSON.parse(readFileSync(corpusFile, "utf8"));
const runs: Run[] = readdirSync(resultsDir).filter((file) => /-(chromium|webkit)\.json$/.test(file)).map((file) => JSON.parse(readFileSync(join(resultsDir, file), "utf8")) as Run)
  .sort((a, b) => a.browser.localeCompare(b.browser) || a.app.localeCompare(b.app));
const count = (found: Difference[]) => found.reduce((sum, { expected, actual }) => sum + Math.max(expected.length, actual.length), 0);
const percent = (errors: number, total: number) => `${((100 * errors) / total).toFixed(1).replace(".", ",")} %`;
const megabytes = (bytes: number) => `${(bytes / 1e6).toFixed(1).replace(".", ",")} Mo`;
const seconds = (milliseconds: number) => `${(milliseconds / 1000).toFixed(1).replace(".", ",")} s`;
const MODES = [["import", "import de fichier"], ["dictation", "dictée par faux micro"]] as const;
const APPS: Record<string, string> = { "oui-dire": "Ouï-dire", "oui-dire-tiny": "Ouï-dire Tiny" };
const BROWSERS: Record<string, string> = { chromium: "Chromium", webkit: "WebKit" };

function score(reference: string, take: Take, duration: number, language: string): Score {
  const byCharacter = ["zh", "ja"].includes(language);
  const units = byCharacter ? characters : words;
  const neutral = language === "fr" ? numberWords : units;
  const raw = differences(units(reference), units(take.text));
  const expected = neutral(reference);
  const normalized = differences(expected, neutral(take.text));
  return {
    text: take.text, unit: byCharacter ? "caractères" : "mots", errors: count(raw), words: units(reference).length, normalizedErrors: count(normalized), normalizedWords: expected.length,
    numeric: normalized.filter((difference) => difference.numeric), engineMs: take.engineMs, seconds: duration,
  };
}

const scored = runs.map((run) => ({
  run,
  clips: run.clips.map((clip) => {
    const reference = corpus.find(({ nom }) => nom === clip.name);
    if (!reference) throw new Error(`extrait absent du corpus : ${clip.name}`);
    const language = reference.langue ?? "fr";
    return { corpus: clip.corpus, name: clip.name, language, reference: reference.texte, import: score(reference.texte, clip.import, clip.seconds, language), dictation: score(reference.texte, clip.dictation, clip.seconds, language) };
  }),
}));
for (const { run, clips } of scored) if (clips.length !== corpus.length) throw new Error(`${run.app} ${run.browser} : ${clips.length} extraits mesurés sur ${corpus.length}`);

const lines: string[] = [];
for (const { run, clips } of scored) {
  const last = run.diagnostic.at(-1)!;
  lines.push(`## ${run.app}, ${run.browser}`, "");
  lines.push(`- Premier lancement : ${seconds(run.firstLaunchMs)}, ${run.firstLaunch.requests} fichiers, ${megabytes(run.firstLaunch.bytes)} servis dont ${megabytes(run.firstLaunch.modelBytes)} de modèles.`);
  lines.push(`- Lancement à chaud : ${seconds(run.warmLaunchMs)}, ${megabytes(run.warmLaunch.bytes)} servis dont ${megabytes(run.warmLaunch.modelBytes)} de modèles.`);
  lines.push(`- Moteur : ${run.engine.threads} fils, page isolée : ${run.engine.isolated}.`);
  lines.push(`- Diagnostic, troisième mesure : ${last.time} pour l'extrait de référence, rapport ${last.ratio}, ${last.threads} fils ; première mesure : ${run.diagnostic[0].time}.`);
  for (const [mode, label] of MODES) {
    lines.push("", `### ${label}`, "");
    for (const name of [...new Set(clips.map((clip) => clip.corpus))]) {
      const family = clips.filter((clip) => clip.corpus === name);
      const part = family.map((clip) => clip[mode]);
      const numbers = family[0].language === "fr" ? "écarts de valeur numérique" : "différences sur un nombre";
      const sum = (pick: (one: Score) => number) => part.reduce((total, one) => total + pick(one), 0);
      const audio = sum((one) => one.seconds), engine = sum((one) => one.engineMs) / 1000;
      const worst = Math.max(...part.map((one) => one.normalizedErrors / one.normalizedWords));
      lines.push(`- ${name} (${part.length} extraits, ${audio.toFixed(0)} s) : brut ${percent(sum((one) => one.errors), sum((one) => one.words))} (${sum((one) => one.errors)} erreurs sur ${sum((one) => one.words)} ${part[0].unit}), normalisé ${percent(sum((one) => one.normalizedErrors), sum((one) => one.normalizedWords))} (${sum((one) => one.normalizedErrors)} sur ${sum((one) => one.normalizedWords)}), pire extrait ${percent(worst, 1)}, ${sum((one) => one.numeric.length)} ${numbers}, moteur ${engine.toFixed(1).replace(".", ",")} s soit ${(audio / engine).toFixed(1).replace(".", ",")} fois le temps réel.`);
    }
    const numeric = (french: boolean) => clips.filter((clip) => (clip.language === "fr") === french)
      .flatMap((clip) => clip[mode].numeric.map((difference) => `  - ${clip.name} : « ${difference.expected.join(" ")} » attendu, « ${difference.actual.join(" ")} » obtenu`));
    if (numeric(true).length) lines.push("", "Écarts de valeur numérique :", "", ...numeric(true));
    if (numeric(false).length) lines.push("", "Hors du français, différences sur un nombre, comptées comme erreurs (écriture en chiffres ou valeur fausse) :", "", ...numeric(false));
  }
  lines.push("");
}

const texts: string[] = [];
for (const clip of corpus) {
  texts.push(`## ${clip.nom} (${clip.corpus})`, "", `Référence : ${clip.texte}`, "");
  for (const { run, clips } of scored) {
    const found = clips.find(({ name }) => name === clip.nom)!;
    for (const [mode, label] of MODES) {
      const one = found[mode];
      texts.push(`- ${run.app}, ${run.browser}, ${label} (brut ${percent(one.errors, one.words)}, normalisé ${percent(one.normalizedErrors, one.normalizedWords)}) : ${one.text.replace(/\s+/g, " ")}`);
    }
  }
  texts.push("");
}

const perClip: string[] = [];
for (const clip of corpus) {
  const first = scored[0].clips.find(({ name }) => name === clip.nom)!.import;
  perClip.push(`- **${clip.nom}** (${clip.corpus} ; ${first.words} ${first.unit}, ${first.seconds.toFixed(1).replace(".", ",")} s)`);
  for (const [mode, label] of MODES) {
    const rates = scored.map(({ run, clips }) => {
      const one = clips.find(({ name }) => name === clip.nom)![mode];
      return `${APPS[run.app] ?? run.app}, ${BROWSERS[run.browser] ?? run.browser} : ${percent(one.errors, one.words)} (${percent(one.normalizedErrors, one.normalizedWords)})`;
    });
    perClip.push(`  - ${label} : ${rates.join(" ; ")}`);
  }
}

writeFileSync(join(outDir, "bilan.json"), JSON.stringify(scored.map(({ run, clips }) => ({ app: run.app, browser: run.browser, clips })), null, 1));
writeFileSync(join(outDir, "bilan.md"), lines.join("\n"));
writeFileSync(join(outDir, "par-extrait.md"), perClip.join("\n"));
writeFileSync(join(outDir, "textes-bruts.md"), texts.join("\n"));
console.log(`${runs.length} mesures, ${corpus.length} extraits : bilan.json, bilan.md, par-extrait.md et textes-bruts.md écrits dans ${outDir}`);
