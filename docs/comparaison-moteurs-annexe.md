# Comparaison des moteurs : taux par extrait et textes obtenus

Annexe de [`comparaison-moteurs.md`](comparaison-moteurs.md), qui dit comment ces chiffres sont mesurés. Elle reprend deux fichiers que produit `tests/comparaison/bilan.ts` : `par-extrait.md` en entier et, de `textes-bruts.md`, les seuls extraits du dépôt.

## Taux par extrait

Pour chacun des 62 extraits : le taux brut, puis entre parenthèses le taux normalisé. Par mot, sauf en chinois et en japonais, comptés par caractère.

- **fr-courte** (Extraits français d'Ouï-dire (FLEURS) ; 9 mots, 10,5 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **fr-une-voix** (Extraits français d'Ouï-dire (FLEURS) ; 42 mots, 17,4 s)
  - import de fichier : Ouï-dire, Chromium : 7,1 % (7,1 %) ; Ouï-dire Tiny, Chromium : 7,1 % (7,1 %) ; Ouï-dire, WebKit : 7,1 % (7,1 %) ; Ouï-dire Tiny, WebKit : 11,9 % (11,9 %)
  - dictée par faux micro : Ouï-dire, Chromium : 7,1 % (7,1 %) ; Ouï-dire Tiny, Chromium : 7,1 % (7,1 %) ; Ouï-dire, WebKit : 7,1 % (7,1 %) ; Ouï-dire Tiny, WebKit : 9,5 % (9,5 %)
- **fr-deux-voix** (Extraits français d'Ouï-dire (FLEURS) ; 65 mots, 35,9 s)
  - import de fichier : Ouï-dire, Chromium : 13,8 % (13,8 %) ; Ouï-dire Tiny, Chromium : 6,2 % (6,2 %) ; Ouï-dire, WebKit : 13,8 % (13,8 %) ; Ouï-dire Tiny, WebKit : 6,2 % (6,2 %)
  - dictée par faux micro : Ouï-dire, Chromium : 4,6 % (4,6 %) ; Ouï-dire Tiny, Chromium : 6,2 % (6,2 %) ; Ouï-dire, WebKit : 4,6 % (4,6 %) ; Ouï-dire Tiny, WebKit : 7,7 % (7,7 %)
- **ref-long** (Voix réelle ; 81 mots, 31,6 s)
  - import de fichier : Ouï-dire, Chromium : 4,9 % (4,9 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 4,9 % (4,9 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 1,2 % (1,2 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 3,7 % (3,7 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **phrase-p5** (Synthèse, 5 phrases ; 18 mots, 7,6 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **phrase-p1** (Synthèse, 5 phrases ; 9 mots, 4,5 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **phrase-p2** (Synthèse, 5 phrases ; 13 mots, 6,9 s)
  - import de fichier : Ouï-dire, Chromium : 7,7 % (7,7 %) ; Ouï-dire Tiny, Chromium : 7,7 % (7,7 %) ; Ouï-dire, WebKit : 7,7 % (7,7 %) ; Ouï-dire Tiny, WebKit : 7,7 % (7,7 %)
  - dictée par faux micro : Ouï-dire, Chromium : 7,7 % (7,7 %) ; Ouï-dire Tiny, Chromium : 7,7 % (7,7 %) ; Ouï-dire, WebKit : 7,7 % (7,7 %) ; Ouï-dire Tiny, WebKit : 7,7 % (7,7 %)
- **phrase-p3** (Synthèse, 5 phrases ; 23 mots, 10,8 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **phrase-p4** (Synthèse, 5 phrases ; 19 mots, 6,4 s)
  - import de fichier : Ouï-dire, Chromium : 52,6 % (0,0 %) ; Ouï-dire Tiny, Chromium : 57,9 % (0,0 %) ; Ouï-dire, WebKit : 52,6 % (0,0 %) ; Ouï-dire Tiny, WebKit : 57,9 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 52,6 % (0,0 %) ; Ouï-dire Tiny, Chromium : 57,9 % (0,0 %) ; Ouï-dire, WebKit : 52,6 % (0,0 %) ; Ouï-dire Tiny, WebKit : 57,9 % (0,0 %)
- **film-o1** (Synthèse, 40 répliques ; 11 mots, 5,9 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 18,2 % (18,2 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 18,2 % (18,2 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 18,2 % (18,2 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 18,2 % (18,2 %)
- **film-o2** (Synthèse, 40 répliques ; 7 mots, 4,4 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-p1** (Synthèse, 40 répliques ; 5 mots, 3,8 s)
  - import de fichier : Ouï-dire, Chromium : 40,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 80,0 % (40,0 %) ; Ouï-dire, WebKit : 40,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 60,0 % (20,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 60,0 % (20,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 60,0 % (20,0 %)
- **film-p2** (Synthèse, 40 répliques ; 9 mots, 4,2 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 33,3 % (33,3 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 33,3 % (33,3 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 33,3 % (33,3 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 33,3 % (33,3 %)
- **film-c1** (Synthèse, 40 répliques ; 13 mots, 7,1 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-c2** (Synthèse, 40 répliques ; 4 mots, 3,8 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-c3** (Synthèse, 40 répliques ; 5 mots, 4,0 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 20,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 20,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 20,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 20,0 % (0,0 %)
- **film-c4** (Synthèse, 40 répliques ; 4 mots, 3,7 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 25,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 25,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 25,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 25,0 % (0,0 %)
- **film-c5** (Synthèse, 40 répliques ; 6 mots, 4,0 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 33,3 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 33,3 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 33,3 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 33,3 % (0,0 %)
- **film-c6** (Synthèse, 40 répliques ; 3 mots, 3,3 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-c7** (Synthèse, 40 répliques ; 11 mots, 5,5 s)
  - import de fichier : Ouï-dire, Chromium : 18,2 % (18,2 %) ; Ouï-dire Tiny, Chromium : 18,2 % (18,2 %) ; Ouï-dire, WebKit : 18,2 % (18,2 %) ; Ouï-dire Tiny, WebKit : 18,2 % (18,2 %)
  - dictée par faux micro : Ouï-dire, Chromium : 18,2 % (18,2 %) ; Ouï-dire Tiny, Chromium : 18,2 % (18,2 %) ; Ouï-dire, WebKit : 18,2 % (18,2 %) ; Ouï-dire Tiny, WebKit : 18,2 % (18,2 %)
- **film-r1** (Synthèse, 40 répliques ; 7 mots, 5,3 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 14,3 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 14,3 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 14,3 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 14,3 % (0,0 %)
- **film-r2** (Synthèse, 40 répliques ; 7 mots, 4,4 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-f1** (Synthèse, 40 répliques ; 7 mots, 3,6 s)
  - import de fichier : Ouï-dire, Chromium : 14,3 % (0,0 %) ; Ouï-dire Tiny, Chromium : 57,1 % (42,9 %) ; Ouï-dire, WebKit : 14,3 % (0,0 %) ; Ouï-dire Tiny, WebKit : 57,1 % (42,9 %)
  - dictée par faux micro : Ouï-dire, Chromium : 14,3 % (0,0 %) ; Ouï-dire Tiny, Chromium : 57,1 % (42,9 %) ; Ouï-dire, WebKit : 14,3 % (0,0 %) ; Ouï-dire Tiny, WebKit : 57,1 % (42,9 %)
- **film-f2** (Synthèse, 40 répliques ; 10 mots, 5,8 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-a1** (Synthèse, 40 répliques ; 6 mots, 3,8 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-a2** (Synthèse, 40 répliques ; 10 mots, 6,0 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-a3** (Synthèse, 40 répliques ; 6 mots, 4,0 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 33,3 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 33,3 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 33,3 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 50,0 % (16,7 %)
- **film-a4** (Synthèse, 40 répliques ; 4 mots, 3,8 s)
  - import de fichier : Ouï-dire, Chromium : 25,0 % (25,0 %) ; Ouï-dire Tiny, Chromium : 25,0 % (0,0 %) ; Ouï-dire, WebKit : 25,0 % (25,0 %) ; Ouï-dire Tiny, WebKit : 25,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 50,0 % (50,0 %) ; Ouï-dire Tiny, Chromium : 25,0 % (0,0 %) ; Ouï-dire, WebKit : 50,0 % (50,0 %) ; Ouï-dire Tiny, WebKit : 25,0 % (0,0 %)
- **film-a5** (Synthèse, 40 répliques ; 4 mots, 3,7 s)
  - import de fichier : Ouï-dire, Chromium : 25,0 % (25,0 %) ; Ouï-dire Tiny, Chromium : 25,0 % (25,0 %) ; Ouï-dire, WebKit : 25,0 % (25,0 %) ; Ouï-dire Tiny, WebKit : 25,0 % (25,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 25,0 % (25,0 %) ; Ouï-dire Tiny, Chromium : 25,0 % (25,0 %) ; Ouï-dire, WebKit : 25,0 % (25,0 %) ; Ouï-dire Tiny, WebKit : 25,0 % (25,0 %)
- **film-a6** (Synthèse, 40 répliques ; 7 mots, 4,7 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 42,9 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 42,9 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 42,9 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 42,9 % (0,0 %)
- **film-a7** (Synthèse, 40 répliques ; 7 mots, 4,5 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-b1** (Synthèse, 40 répliques ; 5 mots, 3,6 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-b2** (Synthèse, 40 répliques ; 8 mots, 4,9 s)
  - import de fichier : Ouï-dire, Chromium : 12,5 % (0,0 %) ; Ouï-dire Tiny, Chromium : 12,5 % (0,0 %) ; Ouï-dire, WebKit : 12,5 % (0,0 %) ; Ouï-dire Tiny, WebKit : 12,5 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 12,5 % (0,0 %) ; Ouï-dire Tiny, Chromium : 12,5 % (0,0 %) ; Ouï-dire, WebKit : 12,5 % (0,0 %) ; Ouï-dire Tiny, WebKit : 12,5 % (0,0 %)
- **film-b3** (Synthèse, 40 répliques ; 4 mots, 4,0 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-b4** (Synthèse, 40 répliques ; 6 mots, 4,1 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-d1** (Synthèse, 40 répliques ; 4 mots, 3,3 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 25,0 % (25,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 25,0 % (25,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 50,0 % (50,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 50,0 % (50,0 %)
- **film-d2** (Synthèse, 40 répliques ; 9 mots, 6,0 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-d3** (Synthèse, 40 répliques ; 6 mots, 4,6 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 33,3 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 33,3 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 50,0 % (16,7 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 50,0 % (16,7 %)
- **film-d4** (Synthèse, 40 répliques ; 9 mots, 4,8 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-e1** (Synthèse, 40 répliques ; 8 mots, 3,7 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 62,5 % (62,5 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 62,5 % (62,5 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-e2** (Synthèse, 40 répliques ; 9 mots, 5,2 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-e3** (Synthèse, 40 répliques ; 7 mots, 4,4 s)
  - import de fichier : Ouï-dire, Chromium : 28,6 % (28,6 %) ; Ouï-dire Tiny, Chromium : 28,6 % (14,3 %) ; Ouï-dire, WebKit : 28,6 % (28,6 %) ; Ouï-dire Tiny, WebKit : 28,6 % (14,3 %)
  - dictée par faux micro : Ouï-dire, Chromium : 28,6 % (28,6 %) ; Ouï-dire Tiny, Chromium : 28,6 % (14,3 %) ; Ouï-dire, WebKit : 28,6 % (28,6 %) ; Ouï-dire Tiny, WebKit : 28,6 % (14,3 %)
- **film-e4** (Synthèse, 40 répliques ; 6 mots, 4,0 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-g1** (Synthèse, 40 répliques ; 7 mots, 5,2 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-g2** (Synthèse, 40 répliques ; 9 mots, 4,3 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-g3** (Synthèse, 40 répliques ; 9 mots, 5,1 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-g4** (Synthèse, 40 répliques ; 10 mots, 5,3 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 10,0 % (10,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 10,0 % (10,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **film-h1** (Synthèse, 40 répliques ; 10 mots, 5,4 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 20,0 % (20,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 20,0 % (20,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 20,0 % (20,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 20,0 % (20,0 %)
- **film-h2** (Synthèse, 40 répliques ; 4 mots, 3,8 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **fleurs-de** (FLEURS, allemand ; 15 mots, 11,0 s)
  - import de fichier : Ouï-dire, Chromium : 6,7 % (6,7 %) ; Ouï-dire Tiny, Chromium : 13,3 % (13,3 %) ; Ouï-dire, WebKit : 6,7 % (6,7 %) ; Ouï-dire Tiny, WebKit : 13,3 % (13,3 %)
  - dictée par faux micro : Ouï-dire, Chromium : 6,7 % (6,7 %) ; Ouï-dire Tiny, Chromium : 20,0 % (20,0 %) ; Ouï-dire, WebKit : 6,7 % (6,7 %) ; Ouï-dire Tiny, WebKit : 20,0 % (20,0 %)
- **fleurs-en** (FLEURS, anglais ; 15 mots, 8,5 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **fleurs-ar** (FLEURS, arabe ; 16 mots, 12,9 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 6,3 % (6,3 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 6,3 % (6,3 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 6,3 % (6,3 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 6,3 % (6,3 %)
- **fleurs-zh** (FLEURS, chinois ; 35 caractères, 9,4 s)
  - import de fichier : Ouï-dire, Chromium : 11,4 % (11,4 %) ; Ouï-dire Tiny, Chromium : 5,7 % (5,7 %) ; Ouï-dire, WebKit : 11,4 % (11,4 %) ; Ouï-dire Tiny, WebKit : 5,7 % (5,7 %)
  - dictée par faux micro : Ouï-dire, Chromium : 8,6 % (8,6 %) ; Ouï-dire Tiny, Chromium : 5,7 % (5,7 %) ; Ouï-dire, WebKit : 8,6 % (8,6 %) ; Ouï-dire Tiny, WebKit : 5,7 % (5,7 %)
- **fleurs-ko** (FLEURS, coréen ; 20 mots, 12,6 s)
  - import de fichier : Ouï-dire, Chromium : 10,0 % (10,0 %) ; Ouï-dire Tiny, Chromium : 5,0 % (5,0 %) ; Ouï-dire, WebKit : 10,0 % (10,0 %) ; Ouï-dire Tiny, WebKit : 5,0 % (5,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 10,0 % (10,0 %) ; Ouï-dire Tiny, Chromium : 5,0 % (5,0 %) ; Ouï-dire, WebKit : 10,0 % (10,0 %) ; Ouï-dire Tiny, WebKit : 5,0 % (5,0 %)
- **fleurs-el** (FLEURS, grec ; 20 mots, 10,2 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **fleurs-ja** (FLEURS, japonais ; 28 caractères, 10,0 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 7,1 % (7,1 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 7,1 % (7,1 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 7,1 % (7,1 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 7,1 % (7,1 %)
- **fleurs-nl** (FLEURS, néerlandais ; 24 mots, 12,9 s)
  - import de fichier : Ouï-dire, Chromium : 12,5 % (12,5 %) ; Ouï-dire Tiny, Chromium : 12,5 % (12,5 %) ; Ouï-dire, WebKit : 12,5 % (12,5 %) ; Ouï-dire Tiny, WebKit : 12,5 % (12,5 %)
  - dictée par faux micro : Ouï-dire, Chromium : 12,5 % (12,5 %) ; Ouï-dire Tiny, Chromium : 12,5 % (12,5 %) ; Ouï-dire, WebKit : 12,5 % (12,5 %) ; Ouï-dire Tiny, WebKit : 12,5 % (12,5 %)
- **fleurs-pl** (FLEURS, polonais ; 15 mots, 9,9 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **fleurs-pt** (FLEURS, portugais ; 13 mots, 9,4 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
- **fleurs-vi** (FLEURS, vietnamien ; 39 mots, 12,2 s)
  - import de fichier : Ouï-dire, Chromium : 2,6 % (2,6 %) ; Ouï-dire Tiny, Chromium : 2,6 % (2,6 %) ; Ouï-dire, WebKit : 2,6 % (2,6 %) ; Ouï-dire Tiny, WebKit : 2,6 % (2,6 %)
  - dictée par faux micro : Ouï-dire, Chromium : 2,6 % (2,6 %) ; Ouï-dire Tiny, Chromium : 2,6 % (2,6 %) ; Ouï-dire, WebKit : 2,6 % (2,6 %) ; Ouï-dire Tiny, WebKit : 2,6 % (2,6 %)
- **fleurs-es** (FLEURS, espagnol ; 15 mots, 9,3 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 6,7 % (6,7 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 6,7 % (6,7 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 6,7 % (6,7 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 6,7 % (6,7 %)
- **fleurs-it** (FLEURS, italien ; 12 mots, 12,7 s)
  - import de fichier : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)
  - dictée par faux micro : Ouï-dire, Chromium : 0,0 % (0,0 %) ; Ouï-dire Tiny, Chromium : 0,0 % (0,0 %) ; Ouï-dire, WebKit : 0,0 % (0,0 %) ; Ouï-dire Tiny, WebKit : 0,0 % (0,0 %)

## Textes obtenus

Les textes des 16 extraits du dépôt (`tests/fixtures/audio/`), tels que les apps les ont rendus. Ceux des 46 autres extraits, une voix réelle et des répliques de synthèse lues sur place, ne sont pas dans le dépôt : leurs taux sont ci-dessus.

### fr-courte (Extraits français d'Ouï-dire (FLEURS))

Référence : La principale religion en Moldavie est le christianisme orthodoxe.

- Ouï-dire, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : La principale religion en Moldavie est le christianisme orthodoxe.
- Ouï-dire, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : La principale religion en Moldavie est le christianisme orthodoxe.
- Ouï-dire Tiny, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : La principale religion en Moldavie est le christianisme orthodoxe.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : La principale religion en Moldavie est le christianisme orthodoxe.
- Ouï-dire, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : La principale religion en Moldavie est le christianisme orthodoxe.
- Ouï-dire, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : La principale religion en Moldavie est le christianisme orthodoxe.
- Ouï-dire Tiny, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : La principale religion en Moldavie est le christianisme orthodoxe.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : La principale religion en Moldavie est le christianisme orthodoxe.

### fr-une-voix (Extraits français d'Ouï-dire (FLEURS))

Référence : Maintenant, largement disponible dans tout l’archipel, la cuisine javanaise propose un éventail de plats simplement assaisonnés, les saveurs prédominantes que les Javanais privilégient étant les cacahuètes, les piments, le sucre (en particulier le sucre de coco javanais) et diverses épices aromatiques.

- Ouï-dire, Chromium, import de fichier (brut 7,1 %, normalisé 7,1 %) : Maintenant, largement disponible dans tout l'archipel, la cuisine javanaise propose un éventail de plats simplement assaisonnés, des saveurs prédominantes que le javanais privilégie, étant les cacahuètes, les piments, le sucre, en particulier le sucre de coco javanais, et diverses épices aromatiques.
- Ouï-dire, Chromium, dictée par faux micro (brut 7,1 %, normalisé 7,1 %) : Maintenant, largement disponible dans tout l'archipel, la cuisine javanaise propose un éventail de plats simplement assaisonnés, des saveurs prédominantes que le javanais privilégie, étant les cacahuètes, les piments, le sucre, en particulier le sucre de coco javanais, et diverses épices aromatiques.
- Ouï-dire Tiny, Chromium, import de fichier (brut 7,1 %, normalisé 7,1 %) : Maintenant, largement disponible dans tout l'archipel, la cuisine javanaise, propose un éventail de plats simplement assaisonnés, des saveurs prédominantes que le Javanais privilégie, étant les cacahuètes, les piments, le sucre, en particulier le sucre de coco Javanais et diverses épices aromatiques.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 7,1 %, normalisé 7,1 %) : Maintenant, largement disponible dans tout l'archipel, la cuisine javanaise, propose un éventail de plats simplement assaisonnés, des saveurs prédominantes que le Javanais privilégie, étant les cacahuètes, les piments, le sucre, en particulier le sucre de coco Javanais et diverses épices aromatiques.
- Ouï-dire, WebKit, import de fichier (brut 7,1 %, normalisé 7,1 %) : Maintenant, largement disponible dans tout l'archipel, la cuisine javanaise propose un éventail de plats simplement assaisonnés, des saveurs prédominantes que le javanais privilégie, étant les cacahuètes, les piments, le sucre, en particulier le sucre de coco javanais, et diverses épices aromatiques.
- Ouï-dire, WebKit, dictée par faux micro (brut 7,1 %, normalisé 7,1 %) : Maintenant, largement disponible dans tout l'archipel, la cuisine javanaise propose un éventail de plats simplement assaisonnés, des saveurs prédominantes que le javanais privilégie, étant les cacahuètes, les piments, le sucre, en particulier le sucre de coco javanais, et diverses épices aromatiques.
- Ouï-dire Tiny, WebKit, import de fichier (brut 11,9 %, normalisé 11,9 %) : Maintenant, largement disponible tantôt l'archipel, la cuisine javanaise propose un éventail de plats simplement assaisonnés, des saveurs prédominantes que le Javanais privilégie, étant les cacahuètes, les piments, le sucre, en particulier le sucre de coco Javanais et diverses épices aromatiques.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 9,5 %, normalisé 9,5 %) : Maintenant, largement disponible dans tout l'archipel, la cuisine javanaise, propose un éventail de plats simplement assaisonné, des saveurs prédominantes que le Javanais privilégie, étant les cacahuètes, les piments, le sucre, en particulier le sucre de coco Javanais et diverses épices aromatiques.

### fr-deux-voix (Extraits français d'Ouï-dire (FLEURS))

Référence : Les Espagnols ont inauguré la période de la colonisation, laquelle a duré trois siècles. Noël est l'une des fêtes les plus importantes de la chrétienté, elle célèbre la naissance de Jésus. La principale religion en Moldavie est le christianisme orthodoxe. Sur les routes glacées et enneigées, le frottement est faible et vous ne pouvez pas conduire comme si vous étiez sur l'asphalte nu.

- Ouï-dire, Chromium, import de fichier (brut 13,8 %, normalisé 13,8 %) : Les Espagnols ont inauguré la période de la colonisation, laquelle a duré trois siècles. Noël est l'une des fêtes les plus importantes de la chrétienté, elle célèbre la naissance de Jésus. La principale religion en Moldavie est le christianisme orthodoxe. Sur les routes classées à enneiger, le frottement est faible et vous ne pouvez pas conduire comme si vous étiez sur l'asphalte nue. C'est un peu compliqué.
- Ouï-dire, Chromium, dictée par faux micro (brut 4,6 %, normalisé 4,6 %) : Les Espagnols ont inauguré la période de la colonisation, à quelle a duré trois siècles. Noël est l'une des fêtes les plus importantes de la chrétienté, elle célèbre la naissance de Jésus. La principale religion en Moldavie est le christianisme orthodoxe. Sur les routes glacées et enneigées, le frottement est faible et vous ne pouvez pas conduire comme si vous étiez sur l'asphalte nue.
- Ouï-dire Tiny, Chromium, import de fichier (brut 6,2 %, normalisé 6,2 %) : Les Espagnols ont inauguré la période de la colonisation, laquelle a duré trois siècles. Noël est l'une des fêtes les plus importantes de la chrétienté. Elle célèbre la naissance de Jésus. La principale religion en Moldavie est le christianisme orthodoxe. Sur les routes classées enneigées, le frottement est faible et vous ne pouvez pas reconduire comme si vous étiez sur l'asvalt nu.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 6,2 %, normalisé 6,2 %) : Les Espagnols ont inauguré la période de la colonisation, laquelle a duré trois siècles. Noël est l'une des fêtes les plus importantes de la chrétienté. Elle célèbre la naissance de Jésus. La principale religion en Moldavie est le christianisme orthodoxe. Sur les routes classées enneigées, le frottement est faible et vous ne pouvez pas reconduire comme si vous étiez sur l'asvalt nu.
- Ouï-dire, WebKit, import de fichier (brut 13,8 %, normalisé 13,8 %) : Les Espagnols ont inauguré la période de la colonisation, laquelle a duré trois siècles. Noël est l'une des fêtes les plus importantes de la chrétienté, elle célèbre la naissance de Jésus. La principale religion en Moldavie est le christianisme orthodoxe. Sur les routes classées à enneiger, le frottement est faible et vous ne pouvez pas conduire comme si vous étiez sur l'asphalte nue. C'est un peu compliqué.
- Ouï-dire, WebKit, dictée par faux micro (brut 4,6 %, normalisé 4,6 %) : Les Espagnols ont inauguré la période de la colonisation, à quelle a duré trois siècles. Noël est l'une des fêtes les plus importantes de la chrétienté, elle célèbre la naissance de Jésus. La principale religion en Moldavie est le christianisme orthodoxe. Sur les routes glacées et enneigées, le frottement est faible et vous ne pouvez pas conduire comme si vous étiez sur l'asphalte nue.
- Ouï-dire Tiny, WebKit, import de fichier (brut 6,2 %, normalisé 6,2 %) : Les Espagnols ont inauguré la période de la colonisation, laquelle a duré trois siècles. Noël est l'une des fêtes les plus importantes de la chrétienté. Elle célèbre la naissance de Jésus. La principale religion en Moldavie est le christianisme orthodoxe. Sur les routes classées enneigées, le frottement est faible et vous ne pouvez pas reconduire comme si vous étiez sur l'asvalt nu.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 7,7 %, normalisé 7,7 %) : Les Espagnols ont inauguré la période de la colonisation, laquelle a duré trois siècles. Noël est l'une des fêtes les plus importantes de la chrétienté. Elle célèbre la naissance de Jésus. La principale religion en Moldavie est le christianisme orthodoxe. Sur les routes classées enneigées, le frottement est faible et vous ne pouvez pas reconduire quand si vous étiez sur l'asvalt nu.

### fleurs-de (FLEURS, allemand)

Référence : Der Amazonas ist auch der breiteste Fluss der Erde, teilweise bis zu sechs Meilen breit.

- Ouï-dire, Chromium, import de fichier (brut 6,7 %, normalisé 6,7 %) : Der Amazonas ist auch der breiteste Fluss der Erde, teilweise bis zu 6 Meilen breit.
- Ouï-dire, Chromium, dictée par faux micro (brut 6,7 %, normalisé 6,7 %) : Der Amazonas ist auch der breiteste Fluss der Erde, teilweise bis zu 6 Meilen breit.
- Ouï-dire Tiny, Chromium, import de fichier (brut 13,3 %, normalisé 13,3 %) : Der Amazonas ist auch der bereichteste Fluss der Erde, teilweise bis zu sechs Mal breit.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 20,0 %, normalisé 20,0 %) : Der Amazonas ist auch der breiteste Flusterde, teilweise bis zu sechs Meilen breit.
- Ouï-dire, WebKit, import de fichier (brut 6,7 %, normalisé 6,7 %) : Der Amazonas ist auch der breiteste Fluss der Erde, teilweise bis zu 6 Meilen breit.
- Ouï-dire, WebKit, dictée par faux micro (brut 6,7 %, normalisé 6,7 %) : Der Amazonas ist auch der breiteste Fluss der Erde, teilweise bis zu 6 Meilen breit.
- Ouï-dire Tiny, WebKit, import de fichier (brut 13,3 %, normalisé 13,3 %) : Der Amazonas ist auch der bereichteste Fluss der Erde, teilweise bis zu sechs Mal breit.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 20,0 %, normalisé 20,0 %) : Der Amazonas ist auch der breiteste Flusterde, teilweise bis zu sechs Meilen breit.

### fleurs-en (FLEURS, anglais)

Référence : When you call someone who is thousands of miles away, you are using a satellite.

- Ouï-dire, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : When you call someone who is thousands of miles away, you are using a satellite.
- Ouï-dire, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : When you call someone who is thousands of miles away, you are using a satellite.
- Ouï-dire Tiny, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : When you call someone who is thousands of miles away, you are using a satellite.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : When you call someone who is thousands of miles away, you are using a satellite.
- Ouï-dire, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : When you call someone who is thousands of miles away, you are using a satellite.
- Ouï-dire, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : When you call someone who is thousands of miles away, you are using a satellite.
- Ouï-dire Tiny, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : When you call someone who is thousands of miles away, you are using a satellite.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : When you call someone who is thousands of miles away, you are using a satellite.

### fleurs-ar (FLEURS, arabe)

Référence : ومع هذا فمعظم الإشارات يتم التعبير عنها باللغة الكاتالونية لأنها وبموجب القانون تعتبر اللغة الرسمية الأولى.

- Ouï-dire, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : ومع هذا، فمعظم الإشارات يتم التعبير عنها باللغة الكاتالونية لأنها وبموجب القانون تعتبر اللغة الرسمية الأولى.
- Ouï-dire, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : ومع هذا فمعظم الإشارات يتم التعبير عنها باللغة الكاتالونية لأنها وبموجب القانون تعتبر اللغة الرسمية الأولى.
- Ouï-dire Tiny, Chromium, import de fichier (brut 6,3 %, normalisé 6,3 %) : ومع هذا، فمعظم الإشارات يتم التعبير عنها باللغة الكاثولونية، لأنها وبموجب القانون تعتبر اللغة الرسمية الأولى.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 6,3 %, normalisé 6,3 %) : ومع هذا، فمعظم الإشارات يتم التعبير عنها باللغة الكاثولونية، لأنها وبموجب القانون تعتبر اللغة الرسمية الأولى.
- Ouï-dire, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : ومع هذا، فمعظم الإشارات يتم التعبير عنها باللغة الكاتالونية لأنها وبموجب القانون تعتبر اللغة الرسمية الأولى.
- Ouï-dire, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : ومع هذا فمعظم الإشارات يتم التعبير عنها باللغة الكاتالونية لأنها وبموجب القانون تعتبر اللغة الرسمية الأولى.
- Ouï-dire Tiny, WebKit, import de fichier (brut 6,3 %, normalisé 6,3 %) : ومع هذا، فمعظم الإشارات يتم التعبير عنها باللغة الكاثولونية، لأنها وبموجب القانون تعتبر اللغة الرسمية الأولى.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 6,3 %, normalisé 6,3 %) : ومع هذا، فمعظم الإشارات يتم التعبير عنها باللغة الكاثولونية، لأنها وبموجب القانون تعتبر اللغة الرسمية الأولى.

### fleurs-zh (FLEURS, chinois)

Référence : 因为远离大陆，哺乳动物无法长途跋涉而来，使得巨龟成为科隆群岛主要的食草动物。

- Ouï-dire, Chromium, import de fichier (brut 11,4 %, normalisé 11,4 %) : 因为远离大陆,仆乳动物无法长途跋涉而来,使得聚龟成为克隆群岛主主要的食草动物。
- Ouï-dire, Chromium, dictée par faux micro (brut 8,6 %, normalisé 8,6 %) : 因为远离大陆,仆乳动物无法长途跋涉而来,使得巨龟成为克隆群岛主主要的食草动物。
- Ouï-dire Tiny, Chromium, import de fichier (brut 5,7 %, normalisé 5,7 %) : 因为远离大陆扑乳动物无法长途跋涉而来，使得巨龟成为克隆群岛主要的食草动物。
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 5,7 %, normalisé 5,7 %) : 因为远离大陆扑乳动物无法长途跋涉而来，使得巨龟成为克隆群岛主要的食草动物。
- Ouï-dire, WebKit, import de fichier (brut 11,4 %, normalisé 11,4 %) : 因为远离大陆,仆乳动物无法长途跋涉而来,使得聚龟成为克隆群岛主主要的食草动物。
- Ouï-dire, WebKit, dictée par faux micro (brut 8,6 %, normalisé 8,6 %) : 因为远离大陆,仆乳动物无法长途跋涉而来,使得巨龟成为克隆群岛主主要的食草动物。
- Ouï-dire Tiny, WebKit, import de fichier (brut 5,7 %, normalisé 5,7 %) : 因为远离大陆扑乳动物无法长途跋涉而来，使得巨龟成为克隆群岛主要的食草动物。
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 5,7 %, normalisé 5,7 %) : 因为远离大陆扑乳动物无法长途跋涉而来，使得巨龟成为克隆群岛主要的食草动物。

### fleurs-ko (FLEURS, coréen)

Référence : 이제 과학적 데이터가 거대한 규모의 이 탄소 경제는 지난 이백만 년 동안 인류의 진화를 도왔던 안정적인 상태에서 생물권을 몰아냈음을 보여줍니다.

- Ouï-dire, Chromium, import de fichier (brut 10,0 %, normalisé 10,0 %) : 이제 과학적 데이터가 거대한 규모의 이 탄소 경제는 지난 200만 년 동안 인류의 진화를 도왔던 안정적인 상태에서 생물권을 보완했음을 보여줍니다.
- Ouï-dire, Chromium, dictée par faux micro (brut 10,0 %, normalisé 10,0 %) : 이제 과학적 데이터가 거대한 규모의 이 탄소 경제는 지난 200만 년 동안 인류의 진화를 도왔던 안정적인 상태에서 생물권을 보완했음을 보여줍니다.
- Ouï-dire Tiny, Chromium, import de fichier (brut 5,0 %, normalisé 5,0 %) : 이제 과학적 데이터가 거대한 규모의 이 탄소 경제는 지난 200만 년 동안 인류의 진화를 도왔던 안정적인 상태에서 생물권을 몰아냈음을 보여줍니다.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 5,0 %, normalisé 5,0 %) : 이제 과학적 데이터가 거대한 규모의 이 탄소 경제는 지난 200만 년 동안 인류의 진화를 도왔던 안정적인 상태에서 생물권을 몰아냈음을 보여줍니다.
- Ouï-dire, WebKit, import de fichier (brut 10,0 %, normalisé 10,0 %) : 이제 과학적 데이터가 거대한 규모의 이 탄소 경제는 지난 200만 년 동안 인류의 진화를 도왔던 안정적인 상태에서 생물권을 보완했음을 보여줍니다.
- Ouï-dire, WebKit, dictée par faux micro (brut 10,0 %, normalisé 10,0 %) : 이제 과학적 데이터가 거대한 규모의 이 탄소 경제는 지난 200만 년 동안 인류의 진화를 도왔던 안정적인 상태에서 생물권을 보완했음을 보여줍니다.
- Ouï-dire Tiny, WebKit, import de fichier (brut 5,0 %, normalisé 5,0 %) : 이제 과학적 데이터가 거대한 규모의 이 탄소 경제는 지난 200만 년 동안 인류의 진화를 도왔던 안정적인 상태에서 생물권을 몰아냈음을 보여줍니다.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 5,0 %, normalisé 5,0 %) : 이제 과학적 데이터가 거대한 규모의 이 탄소 경제는 지난 200만 년 동안 인류의 진화를 도왔던 안정적인 상태에서 생물권을 몰아냈음을 보여줍니다.

### fleurs-el (FLEURS, grec)

Référence : Με το που είστε εκτός ρεύματος, το να κολυμπήσετε προς τη στεριά δεν θα είναι πιο δύσκολο από το κανονικό.

- Ouï-dire, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : Με το που είστε εκτός ρεύματος, το να κολυμπήσετε προς τη στεριά δεν θα είναι πιο δύσκολο από το κανονικό.
- Ouï-dire, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Με το που είστε εκτός ρεύματος, το να κολυμπήσετε προς τη στεριά δεν θα είναι πιο δύσκολο από το κανονικό.
- Ouï-dire Tiny, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : Με το που είστε εκτός ρεύματος, το να κολυμπήσετε προς τη στεριά δεν θα είναι πιο δύσκολο από το κανονικό.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Με το που είστε εκτός ρεύματος το να κολυμπήσετε προς τη στεριά δεν θα είναι πιο δύσκολο από το κανονικό.
- Ouï-dire, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : Με το που είστε εκτός ρεύματος, το να κολυμπήσετε προς τη στεριά δεν θα είναι πιο δύσκολο από το κανονικό.
- Ouï-dire, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Με το που είστε εκτός ρεύματος, το να κολυμπήσετε προς τη στεριά δεν θα είναι πιο δύσκολο από το κανονικό.
- Ouï-dire Tiny, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : Με το που είστε εκτός ρεύματος, το να κολυμπήσετε προς τη στεριά δεν θα είναι πιο δύσκολο από το κανονικό.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Με το που είστε εκτός ρεύματος, το να κολυμπήσετε προς τη στεριά δεν θα είναι πιο δύσκολο από το κανονικό.

### fleurs-ja (FLEURS, japonais)

Référence : 興味をそそられる村を30分ほど散策するのは価値があります。

- Ouï-dire, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : 興味をそそられる村を30分ほど散策するのは価値があります。
- Ouï-dire, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : 興味をそそられる村を30分ほど散策するのは価値があります。
- Ouï-dire Tiny, Chromium, import de fichier (brut 7,1 %, normalisé 7,1 %) : 興味をそそられる村を30分ほど散策するのは歌詞があります。
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 7,1 %, normalisé 7,1 %) : 興味をそそられる村を30分ほど散策するのは歌詞があります。
- Ouï-dire, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : 興味をそそられる村を30分ほど散策するのは価値があります。
- Ouï-dire, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : 興味をそそられる村を30分ほど散策するのは価値があります。
- Ouï-dire Tiny, WebKit, import de fichier (brut 7,1 %, normalisé 7,1 %) : 興味をそそられる村を30分ほど散策するのは歌詞があります。
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 7,1 %, normalisé 7,1 %) : 興味をそそられる村を30分ほど散策するのは歌詞があります。

### fleurs-nl (FLEURS, néerlandais)

Référence : Een woordvoerder van Bush, Gordon Johndroe, beschreef de belofte van Noord-Korea 'een grote vooruitgang in ons doel om het Koreaanse schiereiland te denucleariseren.'

- Ouï-dire, Chromium, import de fichier (brut 12,5 %, normalisé 12,5 %) : Een woordvoerder van Bush, Gordon John Droy, beschreef de belofte van Noord-Korea: een grote vooruitgang in ons doel om het Koreaanse schieraland te denucleariseren.
- Ouï-dire, Chromium, dictée par faux micro (brut 12,5 %, normalisé 12,5 %) : Een woordvoerder van Bush, Gordon John Droy, beschreef de belofte van Noord-Korea: een grote vooruitgang in ons doel om het Koreaanse schieraland te denucleariseren.
- Ouï-dire Tiny, Chromium, import de fichier (brut 12,5 %, normalisé 12,5 %) : Een woordvoerder van Bush, Gordon John Drowi, beschreef de belofte van Noord-Korea een grote vooruitgang in ons doel om het Koreaanse Schiralant te denucleariseren.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 12,5 %, normalisé 12,5 %) : Een woordvoerder van Bush, Gordon John Drowi, beschreef de belofte van Noord-Korea een grote vooruitgang in ons doel om het Koreaanse Schiralant te denucleariseren.
- Ouï-dire, WebKit, import de fichier (brut 12,5 %, normalisé 12,5 %) : Een woordvoerder van Bush, Gordon John Droy, beschreef de belofte van Noord-Korea: een grote vooruitgang in ons doel om het Koreaanse schieraland te denucleariseren.
- Ouï-dire, WebKit, dictée par faux micro (brut 12,5 %, normalisé 12,5 %) : Een woordvoerder van Bush, Gordon John Droy, beschreef de belofte van Noord-Korea: een grote vooruitgang in ons doel om het Koreaanse schieraland te denucleariseren.
- Ouï-dire Tiny, WebKit, import de fichier (brut 12,5 %, normalisé 12,5 %) : Een woordvoerder van Bush, Gordon John Drowi, beschreef de belofte van Noord-Korea een grote vooruitgang in ons doel om het Koreaanse Schiralant te denucleariseren.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 12,5 %, normalisé 12,5 %) : Een woordvoerder van Bush, Gordon John Drowi, beschreef de belofte van Noord-Korea een grote vooruitgang in ons doel om het Koreaanse Schiralant te denucleariseren.

### fleurs-pl (FLEURS, polonais)

Référence : Jakiekolwiek korekty lub żądania powinny trafiać najpierw do biura podróży, a nie bezpośrednio do hotelu.

- Ouï-dire, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : Jakiekolwiek korekty lub żądania powinny trafiać najpierw do biura podróży, a nie bezpośrednio do hotelu
- Ouï-dire, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Jakiekolwiek korekty lub żądania powinny trafiać najpierw do biura podróży, a nie bezpośrednio do hotelu
- Ouï-dire Tiny, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : Jakiekolwiek korekty lub żądania powinny trafiać najpierw do biura podróży, a nie bezpośrednio do hotelu.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Jakiekolwiek korekty lub żądania powinny trafiać najpierw do biura podróży, a nie bezpośrednio do hotelu.
- Ouï-dire, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : Jakiekolwiek korekty lub żądania powinny trafiać najpierw do biura podróży, a nie bezpośrednio do hotelu
- Ouï-dire, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Jakiekolwiek korekty lub żądania powinny trafiać najpierw do biura podróży, a nie bezpośrednio do hotelu
- Ouï-dire Tiny, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : Jakiekolwiek korekty lub żądania powinny trafiać najpierw do biura podróży, a nie bezpośrednio do hotelu.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Jakiekolwiek korekty lub żądania powinny trafiać najpierw do biura podróży, a nie bezpośrednio do hotelu.

### fleurs-pt (FLEURS, portugais)

Référence : No começo, as vestimentas foram muito influenciadas pela cultura bizantina na região leste.

- Ouï-dire, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : No começo, as vestimentas foram muito influenciadas pela cultura bizantina na região leste.
- Ouï-dire, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : No começo, as vestimentas foram muito influenciadas pela cultura bizantina na região leste.
- Ouï-dire Tiny, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : No começo, as vestimentas foram muito influenciadas pela cultura bizantina na região leste.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : No começo, as vestimentas foram muito influenciadas pela cultura bizantina na região leste.
- Ouï-dire, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : No começo, as vestimentas foram muito influenciadas pela cultura bizantina na região leste.
- Ouï-dire, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : No começo, as vestimentas foram muito influenciadas pela cultura bizantina na região leste.
- Ouï-dire Tiny, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : No começo, as vestimentas foram muito influenciadas pela cultura bizantina na região leste.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : No começo, as vestimentas foram muito influenciadas pela cultura bizantina na região leste.

### fleurs-vi (FLEURS, vietnamien)

Référence : Điện thoại vệ tinh nói chung không phải là sự thay thế cho điện thoại di động, vì bạn phải ở ngoài trời và phải có tầm nhìn thông thoáng thẳng đến vệ tinh thì mới sử dụng được.

- Ouï-dire, Chromium, import de fichier (brut 2,6 %, normalisé 2,6 %) : Điện thoại vệ tinh nói chung không phải là sự thay thế cho điện thoại di động, vì bạn phải ở ngoài trời và có tầm nhìn thông thoáng thẳng đến vệ tinh thì mới sử dụng được.
- Ouï-dire, Chromium, dictée par faux micro (brut 2,6 %, normalisé 2,6 %) : Điện thoại vệ tinh nói chung không phải là sự thay thế cho điện thoại di động, vì bạn phải ở ngoài trời và có tầm nhìn thông thoáng thẳng đến vệ tinh thì mới sử dụng được.
- Ouï-dire Tiny, Chromium, import de fichier (brut 2,6 %, normalisé 2,6 %) : Điện thoại vệ tinh nói chung không phải là sự thay thế cho điện thoại di động vì bạn phải ở ngoài trời và có tầm nhìn thông thoáng thẳng đến vệ tinh thì mới sử dụng được.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 2,6 %, normalisé 2,6 %) : Điện thoại vệ tinh nói chung không phải là sự thay thế cho điện thoại di động vì bạn phải ở ngoài trời và có tầm nhìn thông thoáng thẳng đến vệ tinh thì mới sử dụng được
- Ouï-dire, WebKit, import de fichier (brut 2,6 %, normalisé 2,6 %) : Điện thoại vệ tinh nói chung không phải là sự thay thế cho điện thoại di động, vì bạn phải ở ngoài trời và có tầm nhìn thông thoáng thẳng đến vệ tinh thì mới sử dụng được.
- Ouï-dire, WebKit, dictée par faux micro (brut 2,6 %, normalisé 2,6 %) : Điện thoại vệ tinh nói chung không phải là sự thay thế cho điện thoại di động, vì bạn phải ở ngoài trời và có tầm nhìn thông thoáng thẳng đến vệ tinh thì mới sử dụng được.
- Ouï-dire Tiny, WebKit, import de fichier (brut 2,6 %, normalisé 2,6 %) : Điện thoại vệ tinh nói chung không phải là sự thay thế cho điện thoại di động vì bạn phải ở ngoài trời và có tầm nhìn thông thoáng thẳng đến vệ tinh thì mới sử dụng được.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 2,6 %, normalisé 2,6 %) : Điện thoại vệ tinh nói chung không phải là sự thay thế cho điện thoại di động vì bạn phải ở ngoài trời và có tầm nhìn thông thoáng thẳng đến vệ tinh thì mới sử dụng được

### fleurs-es (FLEURS, espagnol)

Référence : Aún intentan establecer cuán importante fue el impacto y de qué modo afectará al planeta.

- Ouï-dire, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : Aún intentan establecer cuán importante fue el impacto y de qué modo afectará al planeta.
- Ouï-dire, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Aún intentan establecer cuán importante fue el impacto y de qué modo afectará al planeta.
- Ouï-dire Tiny, Chromium, import de fichier (brut 6,7 %, normalisé 6,7 %) : Aún intentan establecer cuán importante fue el impacto y de qué modo afectará el planeta.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 6,7 %, normalisé 6,7 %) : Aún intentan establecer cuán importante fue el impacto y de qué modo afectará el planeta.
- Ouï-dire, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : Aún intentan establecer cuán importante fue el impacto y de qué modo afectará al planeta.
- Ouï-dire, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Aún intentan establecer cuán importante fue el impacto y de qué modo afectará al planeta.
- Ouï-dire Tiny, WebKit, import de fichier (brut 6,7 %, normalisé 6,7 %) : Aún intentan establecer cuán importante fue el impacto y de qué modo afectará el planeta.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 6,7 %, normalisé 6,7 %) : Aún intentan establecer cuán importante fue el impacto y de qué modo afectará el planeta.

### fleurs-it (FLEURS, italien)

Référence : Per telefonare a qualcuno lontano migliaia di miglia, si utilizza un satellite.

- Ouï-dire, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : Per telefonare a qualcuno lontano migliaia di miglia si utilizza un satellite.
- Ouï-dire, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Per telefonare a qualcuno lontano migliaia di miglia si utilizza un satellite.
- Ouï-dire Tiny, Chromium, import de fichier (brut 0,0 %, normalisé 0,0 %) : Per telefonare a qualcuno lontano. Migliaia di miglia si utilizza un satellite.
- Ouï-dire Tiny, Chromium, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Per telefonare a qualcuno lontano migliaia di miglia si utilizza un satellite.
- Ouï-dire, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : Per telefonare a qualcuno lontano migliaia di miglia si utilizza un satellite.
- Ouï-dire, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Per telefonare a qualcuno lontano migliaia di miglia si utilizza un satellite.
- Ouï-dire Tiny, WebKit, import de fichier (brut 0,0 %, normalisé 0,0 %) : Per telefonare a qualcuno lontano. Migliaia di miglia si utilizza un satellite.
- Ouï-dire Tiny, WebKit, dictée par faux micro (brut 0,0 %, normalisé 0,0 %) : Per telefonare a qualcuno lontano migliaia di miglia si utilizza un satellite.
