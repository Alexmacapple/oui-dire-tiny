# Audit de logique, Ouï-dire Tiny e0df3f9

Périmètre : diff `0656abb...e0df3f9` (réduction à deux langues), révision `e0df3f9`. Mode `reason`, profondeur standard. Preuves : 3 constats raisonnés, 0 mesuré ; le repli de langue (p03) s'appuie sur une exécution existante des tests unitaires.

Trois candidats : la séance dont la langue a été retirée (p01), la purge des copies absentes du manifeste (p02), le repli de la langue choisie vers le français (p03). Sept obligations examinées.

## Violation confirmée

### logic-001 (medium) : une séance dans une langue retirée ne se rattrape plus

- **Obligation** : une séance interrompue se rattrape, et la progression indique ce qui reste (`PRODUCT.md:46`, déclarée).
- **Contre-exemple minimal** : une séance interrompue stockée avec la langue « de », à l'ouverture de l'app en `e0df3f9`.
- **Trace** :
  - `main.ts:689`, `runCatchUp` ;
  - `catchup.ts:189`, `transcribeFile` avec la langue « de » ;
  - `transcription.ts:79`, puis `asr.ts:442`, `use("de")` ;
  - `asr.ts:333` lève « langue inconnue du moteur » ;
  - `main.ts:703` affiche l'échec, et le bouton « Réessayer le rattrapage » (`main.ts:664`) reproduit le même refus à chaque essai.
- **Preuve** : raisonnée, confiance moyenne.
- **Hypothèse** : un appareil garde une séance interrompue dans une des douze langues retirées, créée entre la première mise en ligne du 28 décembre 2026 et `e0df3f9`.
- **Effet** : l'audio reste conservé, aucune perte. Le texte n'est jamais obtenu.
- **Constat lié de l'audit de code** : `r1-z01-001`.

## Conflits de contrat

Aucun.

## Risques

### logic-002 (medium) : reprise d'une séance dans une langue retirée

`recorder.ts:493` transmet la langue de la séance au direct, et `asr.ts:390` lève la même erreur. L'effet exact sur l'écran n'a pas été tracé : l'audio continuerait d'être sauvegardé sans texte, ce qui n'est pas vérifié. Constat lié : `r1-z01-001`.

### logic-003 (medium) : transcription de la copie de secours d'une séance dans une langue retirée

`player.ts:155`, puis `main.ts:305`, passent la langue d'origine ; `asr.ts:442` la refuse. Constat lié : `r1-z01-002`.

## Questions

- **p01** : que doivent devenir les séances déjà enregistrées dans une langue retirée ? `ECARTS.md` ne le dit pas. Deux pistes :
  - garder « de » au manifeste sans l'afficher au menu, puisque son fichier `fr-de` est déjà téléchargé ;
  - pour les autres langues, proposer de transcrire en français ou en anglais, au choix de la personne.

## Obligations tenues dans l'analyse bornée

- **p02, purge** :
  - elle n'a lieu qu'une fois tous les fichiers du manifeste stockés ;
  - elle garde les fichiers du manifeste, qui portent le même nom qu'avant (même révision) : rien n'est retéléchargé ;
  - elle ne touche ni les copies du modèle de voix ni celles d'Ouï-dire (préfixe `oui-dire-tiny-modeles-v1`).
- **p03, repli** : il est mesuré par l'exécution existante. Le test ajouté échoue avec l'ancienne liste et passe avec la nouvelle.

## Chemins non couverts

- **Deux onglets pendant la mise à jour** : un onglet resté sur l'ancienne version pendant qu'un autre purge les neuf fichiers. L'ancien les retéléchargerait, et la nouvelle version les purgerait de nouveau.
- **Fichier retiré dans la même révision** : aucun test ne couvre sa purge. Le comportement est déduit du code et n'a pas été observé dans un navigateur.

## Écartés

Les textes de taille (`index.html`, `sw.js`, `NOTICE`, documentation) relèvent de la présentation seule et ne contiennent pas de logique.

Un résultat sans contre-exemple ne prouve pas que la logique est correcte.
