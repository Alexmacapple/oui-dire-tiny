// Comparaison de transcriptions qui n'écrivent pas les nombres de la même façon : un moteur écrit « trois », l'autre
// « 3 ». Seules les écritures d'une même valeur sont ramenées l'une à l'autre : nombres entiers jusqu'aux milliers,
// heures (« 14h30 », « 14:30 », « quatorze heures trente ») et symbole de l'euro. Une valeur fausse reste un écart.
import { words } from "./wer.ts";

const SMALL: Record<string, number> = {
  zéro: 0, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10,
  onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16,
};
const TENS: Record<string, number> = { vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };
/** « un » et « une » ne valent 1 que dans un nombre composé : seuls, ce sont des articles. */
const isOne = (word: string | undefined) => word === "un" || word === "une";
const isTwenty = (word: string | undefined) => word === "vingt" || word === "vingts";
const isHundred = (word: string | undefined) => word === "cent" || word === "cents";
const unit = (word: string | undefined) => (word !== undefined && SMALL[word] >= 2 && SMALL[word] <= 9 ? SMALL[word] : 0);

type Read = { value: number; next: number };

/** Ce qui suit une dizaine : « et un », une unité, ou de dix à dix-neuf après soixante et quatre-vingt. */
function afterTens(tokens: string[], at: number, tens: number): Read {
  const [word, following] = [tokens[at], tokens[at + 1]];
  if (tens !== 80 && word === "et" && isOne(following)) return { value: tens + 1, next: at + 2 };
  if (tens === 60 && word === "et" && following === "onze") return { value: 71, next: at + 2 };
  if (tens === 80 && isOne(word)) return { value: 81, next: at + 1 };
  if (unit(word)) return { value: tens + unit(word), next: at + 1 };
  if (tens === 60 || tens === 80) {
    if (word === "dix") return unit(following) >= 7 ? { value: tens + 10 + unit(following), next: at + 2 } : { value: tens + 10, next: at + 1 };
    if (word !== undefined && SMALL[word] >= 11) return { value: tens + SMALL[word], next: at + 1 };
  }
  return { value: tens, next: at };
}

function below100(tokens: string[], at: number): Read | null {
  const word = tokens[at];
  if (word === undefined) return null;
  if (word === "quatre" && isTwenty(tokens[at + 1])) return afterTens(tokens, at + 2, 80);
  if (word in TENS) return afterTens(tokens, at + 1, TENS[word]);
  if (word === "dix" && unit(tokens[at + 1]) >= 7) return { value: 10 + unit(tokens[at + 1]), next: at + 2 };
  return word in SMALL ? { value: SMALL[word], next: at + 1 } : null;
}

function below1000(tokens: string[], at: number): Read | null {
  let hundreds = 0;
  let next = at;
  if (unit(tokens[at]) && isHundred(tokens[at + 1])) [hundreds, next] = [unit(tokens[at]) * 100, at + 2];
  else if (isHundred(tokens[at])) [hundreds, next] = [100, at + 1];
  const rest = below100(tokens, next);
  if (!hundreds) return rest;
  return rest && rest.value > 0 ? { value: hundreds + rest.value, next: rest.next } : { value: hundreds, next };
}

/** Le nombre écrit en lettres qui commence à `at`, s'il y en a un. */
function numberAt(tokens: string[], at: number): Read | null {
  const head = tokens[at] === "mille" ? { value: 1, next: at } : below1000(tokens, at);
  if (!head || head.value === 0 || tokens[head.next] !== "mille") return head;
  const rest = below1000(tokens, head.next + 1);
  return rest && rest.value > 0 ? { value: head.value * 1000 + rest.value, next: rest.next } : { value: head.value * 1000, next: head.next + 1 };
}

/** Les mots d'un texte, comme `words`, les nombres ramenés à leur écriture en chiffres. */
export function numberWords(text: string): string[] {
  const plain = text
    .normalize("NFKC")
    .toLowerCase()
    .replaceAll("€", " euros ")
    .replace(/(\d{1,2})\s*(?:h|:)\s*(\d{2})(?!\d)/g, "$1 heures $2")
    .replace(/(\d{1,2})\s*h(?![\p{L}\d])/gu, "$1 heures")
    .replace(/\bheure\b/g, "heures");
  const found: string[] = [];
  // la ponctuation sépare deux nombres : « vingt, trois fois » n'est pas « vingt-trois fois »
  for (const part of plain.split(/[,;.!?…:()«»"]+/u)) {
    const tokens = words(part);
    for (let at = 0; at < tokens.length;) {
      const read = numberAt(tokens, at);
      found.push(read ? String(read.value) : tokens[at] === "1" ? "un" : tokens[at]);
      at = read ? read.next : at + 1;
    }
  }
  return found;
}

/** Un écart entre deux suites de mots : ce qui était attendu, ce qui a été obtenu, et s'il touche une valeur numérique. */
export type Difference = { expected: string[]; actual: string[]; numeric: boolean };

/** Les écarts entre deux suites de mots, dans l'ordre du texte, d'après un alignement de distance d'édition minimale. */
export function differences(expected: string[], actual: string[]): Difference[] {
  const cost = Array.from({ length: expected.length + 1 }, (_, row) => Array.from({ length: actual.length + 1 }, (_, column) => (row === 0 ? column : column === 0 ? row : 0)));
  for (let row = 1; row <= expected.length; row++) {
    for (let column = 1; column <= actual.length; column++) {
      const substitution = cost[row - 1][column - 1] + (expected[row - 1] === actual[column - 1] ? 0 : 1);
      cost[row][column] = Math.min(substitution, cost[row - 1][column] + 1, cost[row][column - 1] + 1);
    }
  }
  // remontée du chemin, de la fin au début : un mot égal ferme l'écart en cours
  const found: Difference[] = [];
  let open: Difference | null = null;
  const extend = (missing: string[], added: string[]) => {
    if (!open) found.unshift((open = { expected: [], actual: [], numeric: false }));
    open.expected.unshift(...missing);
    open.actual.unshift(...added);
  };
  for (let row = expected.length, column = actual.length; row > 0 || column > 0;) {
    if (row > 0 && column > 0 && expected[row - 1] === actual[column - 1] && cost[row][column] === cost[row - 1][column - 1]) {
      open = null;
      row--;
      column--;
    } else if (row > 0 && column > 0 && cost[row][column] === cost[row - 1][column - 1] + 1) extend([expected[--row]], [actual[--column]]);
    else if (row > 0 && cost[row][column] === cost[row - 1][column] + 1) extend([expected[--row]], []);
    else extend([], [actual[--column]]);
  }
  for (const difference of found) difference.numeric = [...difference.expected, ...difference.actual].some((word) => /^\d+$/.test(word));
  return found;
}

/** Le taux d'erreur sur les mots, écritures d'un même nombre neutralisées. */
export function numberWer(reference: string, hypothesis: string): number {
  const expected = numberWords(reference);
  if (expected.length === 0) throw new Error("référence vide : le WER n'est pas défini");
  const errors = differences(expected, numberWords(hypothesis)).reduce((sum, { expected: missing, actual: added }) => sum + Math.max(missing.length, added.length), 0);
  return errors / expected.length;
}
