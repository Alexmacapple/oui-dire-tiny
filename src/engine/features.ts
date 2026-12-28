// La cadence de l'audio remis au moteur. Ce module porte le nom de celui d'Ouï-dire (les caractéristiques log-mel du
// modèle Cohere, que TinyASR calcule lui-même) pour que live.ts et src/audio.ts, qui en importent SAMPLE_RATE,
// restent identiques à ceux d'Ouï-dire. La constante vient d'Earshot (Robert Wittams, licence Apache-2.0), fichier
// src/features.ts au commit 1fae56383b5d5eb9ac553cd78278004aaefd6445. Voir NOTICE à la racine du dépôt.

/** Échantillons par seconde de l'audio mono remis au moteur. */
export const SAMPLE_RATE = 16000;
