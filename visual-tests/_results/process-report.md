# Contrôle avant et après, Ouï-dire Tiny e0df3f9

Avant : `0656abb`. Après : `e0df3f9`. Mode `reason`, sans rien lancer de nouveau. Six actions sont marquées mesurées : elles reprennent des exécutions déjà faites sur ces révisions, à savoir les sondes Chromium du site en ligne, les tests unitaires et une requête `curl`. Huit sont raisonnées. Six unités examinées, six changements de comportement, dont deux nouvelles erreurs, et aucune surprise.

## Nouvelles erreurs

### u04 : `Transcriber.use` pour une séance existante (raisonné, confiance haute)

- **Séance en « fr »** : modèle `fr-de` chargé avant comme après. Identique.
- **Séance interrompue en « de »** :
  - avant : modèle `fr-de` chargé, langue reconnue `de` ;
  - après : erreur « langue inconnue du moteur : de » (`asr.ts:333`). Le rattrapage échoue, « Réessayer » échoue toujours, l'audio reste conservé.
  - Non voulu : la demande ne parle pas des séances existantes.
- **Séance interrompue en « ja »** : même erreur. Aucun fichier ne reste ici pour cette langue.
- Reproduction proposée : stocker une séance interrompue avec `language: "de"`, puis ouvrir l'app.
- Liens : `logic-001`, `r1-z01-001`.

### u02 : `chooseLanguage` (mesuré)

- « en » : accepté avant comme après.
- « de » :
  - avant : accepté ;
  - après : erreur « langue inconnue du modèle ».
- Le menu ne propose plus « de » : seul un appel direct au code arrive jusqu'à ce refus.

## Changements voulus

- **u03, premier téléchargement sur un appareil vierge** (mesuré) :
  - avant : 12 fichiers, 387 617 687 octets ;
  - après : 3 fichiers, 67 612 389 octets ;
  - « Prête, hors connexion » dans les deux cas.
- **u03, appareil qui a déjà les 12 fichiers** (raisonné, confiance moyenne) :
  - rien n'est téléchargé, avant comme après ;
  - après, 9 fichiers (environ 320 Mo) sont effacés ;
  - non observé dans un navigateur.
- **u03, téléchargement coupé** (raisonné) : rien n'est purgé, avant comme après.
- **u01, `chosenLanguage`** (mesuré) :
  - « de » stocké : avant « de », après « fr » ;
  - « en » ou rien stocké : inchangé.
- **u05, textes de taille** :
  - premier lancement : « 388 Mo » devient « 68 Mo » (mesuré) ;
  - espace insuffisant : « environ 500 Mo » devient « environ 100 Mo » (raisonné).
- **u06, menu des langues** (mesuré) : 14 options deviennent « Anglais, Français ».

## Non couvert

- **Reprise d'une séance en langue retirée** : l'effet de l'erreur du direct sur l'écran n'a pas été tracé.
- **Deux onglets de versions différentes pendant la mise à jour** : non tracé.
- **Purge sur un appareil déjà équipé** : déduite du code, jamais observée.

## Écartés

- `app/sw.js` : seul un commentaire a changé.
- La documentation.
- Les tests, couverts par l'audit de code et la revue des règles.
