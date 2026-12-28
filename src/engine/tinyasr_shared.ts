// Ce que le fil du moteur TinyASR et ses fils auxiliaires ont en commun : les bornes de la mémoire WebAssembly
// partagée, et le bloc de contrôle par lequel une étape parallèle leur est annoncée. Lu aussi par
// scripts/build-wasm.mjs, qui écrit les mêmes bornes dans le binaire à plusieurs fils à l'édition de liens.
// Le binaire à un fil exporte sa propre mémoire, sans borne fixée ici.

/** Octets d'une page de mémoire WebAssembly. */
export const WASM_PAGE_BYTES = 65_536;

/**
 * Bornes de la mémoire partagée, en pages. Une mémoire partagée réserve son plafond dès sa création : il est fixé au
 * besoin mesuré, avec une marge, et non au gigaoctet de la démo d'origine, pour que le modèle de voix (ONNX Runtime)
 * tienne à côté sur un téléphone. Mesure : docs/comparaison-moteurs.md, section « Mémoire ».
 */
export const SHARED_MEMORY_PAGES = { initial: 1024, maximum: 3072 } as const;

/** Cases du bloc de contrôle (un Int32Array partagé), protocole de la démo d'origine (vendor/tinyasr/web/index.html),
 * plus la case `failed`. */
export const CONTROL = {
  /** numéro de l'étape en cours : il change quand le fil du moteur en annonce une */
  step: 0,
  /** nombre de tâches de l'étape */
  count: 1,
  /** prochaine tâche à prendre : chaque fil se sert par une addition atomique */
  next: 2,
  /** auxiliaires qui ont fini leur part de l'étape */
  done: 3,
  /** la fonction de l'étape (son rang dans la table du binaire) et son contexte */
  task: 4,
  context: 5,
  /** non nul dès qu'une tâche a échoué dans un fil : plus aucune n'est prise, et le moteur refuse de continuer */
  failed: 6,
} as const;
export const CONTROL_BYTES = 64;

/** Tours d'attente active avant de dormir : l'étape suivante arrive le plus souvent en quelques microsecondes. */
export const SPIN = 2000;
