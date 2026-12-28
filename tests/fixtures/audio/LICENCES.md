# Fichiers audio de référence : provenance et licences

Les tests remplacent le micro par ces fichiers (technique du faux micro d'Earshot) et comparent le texte transcrit au texte de référence de `references.json`.

## Source

Tous les extraits viennent du jeu de données **FLEURS** de Google, configuration `fr_fr`, découpage `validation`, distribué sur Hugging Face (`google/fleurs`) sous licence **Creative Commons Attribution 4.0 International (CC BY 4.0)**.

- Jeu de données : https://huggingface.co/datasets/google/fleurs
- Licence : https://creativecommons.org/licenses/by/4.0/
- Référence : Conneau et al., « FLEURS: Few-shot Learning Evaluation of Universal Representations of Speech », 2022.

Les extraits ont été récupérés le 10 décembre 2026 par l'API `datasets-server.huggingface.co`. Les textes de référence sont le champ `raw_transcription` du jeu.

## Fichiers

Chaque fichier est en WAV PCM 16 bits, 16 kHz, mono. Modifications apportées aux extraits d'origine : conversion de PCM flottant 32 bits en PCM 16 bits, ajout de 0,5 s de silence en tête et de 1,5 s de silence après chaque extrait, et mise bout à bout pour le fichier à deux voix.

- `fr-courte.wav` (10,5 s, une voix d'homme) : extrait FLEURS `id` 1652.
- `fr-une-voix.wav` (17,4 s, une voix de femme) : extrait FLEURS `id` 1620.
- `fr-deux-voix.wav` (35,9 s, deux voix alternées) : extraits FLEURS `id` 1636 (homme), 1553 (femme), 1652 (homme), 1640 (femme), dans cet ordre.

FLEURS indique le genre de la voix, pas l'identité du locuteur : rien ne garantit que les deux extraits d'homme, ou les deux extraits de femme, de `fr-deux-voix.wav` viennent de la même personne. Le fichier contient donc au moins deux voix distinctes, peut-être quatre.

## Extraits des autres langues

`langues/` contient un extrait par langue de transcription autre que le français, du même jeu **FLEURS** (CC BY 4.0), découpage `validation`, récupéré le 28 décembre 2026 par la même API. Chacun a reçu les mêmes modifications : conversion en PCM 16 bits, 0,5 s de silence en tête et 1,5 s après. `langues/references.json` donne pour chaque fichier sa configuration FLEURS, son `id`, sa durée et son texte de référence (`raw_transcription`).

- `de.wav` : configuration `de_de`, `id` 1581.
- `en.wav` : `en_us`, `id` 1548.
- `ar.wav` : `ar_eg`, `id` 1619.
- `zh.wav` : `cmn_hans_cn`, `id` 1605.
- `ko.wav` : `ko_kr`, `id` 1616.
- `el.wav` : `el_gr`, `id` 1560.
- `ja.wav` : `ja_jp`, `id` 1607.
- `nl.wav` : `nl_nl`, `id` 1542.
- `pl.wav` : `pl_pl`, `id` 1657.
- `pt.wav` : `pt_br`, `id` 1621.
- `vi.wav` : `vi_vn`, `id` 1573.
- `es.wav` : `es_419`, `id` 1551.
- `it.wav` : `it_it`, `id` 1548.

Le français est testé sur `fr-courte.wav`. Ces treize fichiers pèsent 4,3 Mo au total.

## Fichier vidéo

`tests/fixtures/video/fr-courte.mp4` est `fr-courte.wav` (extrait FLEURS `id` 1652, CC BY 4.0) encodé en AAC à 64 kbit/s, accompagné d'une image noire de 64 × 64 pixels en H.264, par FFmpeg. Il sert au test d'import d'un fichier vidéo.

## Repli

La spec prévoit, à défaut d'extraits libres, la voix de synthèse française de macOS (`say`). Il n'a pas été nécessaire.
