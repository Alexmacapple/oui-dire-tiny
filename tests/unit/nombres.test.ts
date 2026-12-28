// La comparaison des deux moteurs neutralise les écritures d'un même nombre (« trois » et « 3 ») et elles seules :
// une valeur fausse, une heure fausse, un article pris pour un autre restent des erreurs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { differences, numberWer, numberWords } from "../support/nombres.ts";
import { wer } from "../support/wer.ts";

const same = (first: string, second: string) => assert.deepEqual(numberWords(first), numberWords(second));

test("un nombre écrit en lettres et le même en chiffres donnent les mêmes mots", () => {
  same("trois siècles", "3 siècles");
  assert.deepEqual(numberWords("Le trois mai deux mille vingt-sept."), ["le", "3", "mai", "2027"]);
});

test("les nombres composés sont lus en entier", () => {
  const cases: [string, string][] = [
    ["dix-sept", "17"], ["vingt et un", "21"], ["soixante et onze", "71"], ["soixante-dix-huit", "78"], ["quatre-vingts", "80"],
    ["quatre-vingt-une", "81"], ["quatre-vingt-dix-neuf", "99"], ["cent", "100"], ["cent vingt", "120"], ["trois cents", "300"],
    ["mille", "1000"], ["mille neuf cent quatre-vingt-quatre", "1984"], ["douze mille cinq cents", "12500"], ["zéro", "0"],
  ];
  for (const [letters, digits] of cases) assert.deepEqual(numberWords(letters), [digits], letters);
});

test("des nombres énumérés ne se fondent pas en un seul", () => {
  assert.deepEqual(numberWords("cinq, six, sept"), ["5", "6", "7"]);
  assert.deepEqual(numberWords("deux trois quatre"), ["2", "3", "4"]);
  assert.deepEqual(numberWords("vingt, trois fois"), ["20", "3", "fois"]);
});

test("l'article reste un mot : « un » et « une » ne sont pas confondus, « 1 » vaut « un »", () => {
  assert.deepEqual(numberWords("un chat et une souris"), ["un", "chat", "et", "une", "souris"]);
  same("1 chat", "un chat");
  assert.notDeepEqual(numberWords("un trompette"), numberWords("une trompette"));
});

test("une heure s'écrit de plusieurs façons, une heure fausse reste différente", () => {
  for (const written of ["14h30", "14 h 30", "14:30", "14 heures 30", "Quatorze heures trente"]) same(written, "quatorze heures trente");
  same("à 9h", "à neuf heures");
  assert.notDeepEqual(numberWords("14h13"), numberWords("quatorze heures trente"));
});

test("le symbole de l'euro vaut le mot", () => {
  same("25 €", "vingt-cinq euros");
});

test("les écarts entre deux textes sont rendus un à un, ceux qui touchent une valeur numérique à part", () => {
  const found = differences(numberWords("La réunion commence à quatorze heures trente, salle bleue."), numberWords("La réunion commence à 14h13, salle bleu."));

  assert.deepEqual(found, [
    { expected: ["30"], actual: ["13"], numeric: true },
    { expected: ["bleue"], actual: ["bleu"], numeric: false },
  ]);
});

test("le taux d'erreur normalisé ignore l'écriture d'un nombre et compte une valeur fausse", () => {
  const reference = "La réunion du trois mai commence à quatorze heures trente.";

  assert.ok(wer(reference, "La réunion du 3 mai commence à 14h30.") > 0);
  assert.equal(numberWer(reference, "La réunion du 3 mai commence à 14h30."), 0);
  assert.equal(numberWer(reference, "La réunion du 3 mai commence à 14h13."), 1 / 10);
  assert.equal(numberWer(reference, "La réunion du mai commence à 14h30, enfin."), 2 / 10);
  assert.throws(() => numberWer("", "un mot"), /référence vide/);
});

test("un mot oublié ou ajouté est un écart, des textes égaux n'en ont aucun", () => {
  assert.deepEqual(differences(["le", "3", "mai"], ["le", "mai"]), [{ expected: ["3"], actual: [], numeric: true }]);
  assert.deepEqual(differences(["le", "mai"], ["le", "joli", "mai"]), [{ expected: [], actual: ["joli"], numeric: false }]);
  assert.deepEqual(differences(["le", "3", "mai"], ["le", "3", "mai"]), []);
});
