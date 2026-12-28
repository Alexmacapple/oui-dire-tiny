# Protocole comparatif sur iPhone : Ouï-dire et Ouï-dire Tiny

Exécuté par Alex sur l'iPhone de référence (iPhone 12 Pro Max), dans Safari puis dans les apps ajoutées à l'écran d'accueil. Durée : environ quatre heures, en deux demi-journées, dont deux prises d'une heure.

Ce protocole décide du second niveau du verdict, la « parité iPhone ». La parité locale, sur poste de développement, est établie par les tests automatisés et par `docs/comparaison-moteurs.md`. Rien de ce qui suit n'a été exécuté : chaque point est « non vérifié » jusqu'au relevé d'Alex.

## Ce que le protocole établit

Pour chacune des deux apps, à usage égal :

- le moteur démarre, sur combien de fils, et à quelle vitesse il transcrit ;
- le premier téléchargement aboutit, reprend après une coupure, et l'app s'ouvre ensuite hors connexion ;
- la mémoire tient : ni page rechargée par iOS, ni app fermée, pendant une dictée, un import long et l'identification des locuteurs ;
- une prise d'une heure va au bout, avec quel retard du texte, quelle chauffe et quelle batterie ;
- une interruption (appel, autre app, écran verrouillé) ne perd rien de plus dans une app que dans l'autre, et la reprise fonctionne ;
- le français et l'anglais se chargent hors connexion ;
- les deux apps installées côte à côte ne s'altèrent pas.

## Conditions d'égalité

Une comparaison ne vaut que si tout le reste est égal. Pour chaque essai :

- le même iPhone, la même version d'iOS, le même mode d'ouverture (Safari, ou écran d'accueil) pour les deux apps ;
- la même source sonore : le même fichier pour un import, la même lecture par le haut-parleur du Mac pour une dictée, téléphone posé au même endroit, volume inchangé ;
- une seule app ouverte à la fois : fermer l'autre dans le sélecteur d'apps avant chaque essai ;
- le même état de départ : batterie rechargée à 100 % puis débranchée pour les essais longs, téléphone revenu à température ambiante (attendre quinze minutes entre deux essais longs) ;
- l'ordre alterné : si Ouï-dire passe en premier à l'étape 3, Ouï-dire Tiny passe en premier à l'étape 5, pour qu'aucune app ne profite toujours du téléphone froid.

## Avant de commencer

1. Ouï-dire Tiny doit être publiée : le micro et le service worker exigent une adresse en HTTPS. L'adresse prévue est <https://alexmacapple.github.io/oui-dire-tiny/> ; elle reste à confirmer à la publication, qui revient à Alex. Ouï-dire est à <https://alexmacapple.github.io/oui-dire/>.
2. Libérer 3 Go sur l'iPhone. Safari et l'écran d'accueil ont des stockages séparés : chaque app télécharge son modèle une fois dans chacun, soit 308 Mo deux fois pour Ouï-dire et 68 Mo deux fois pour Ouï-dire Tiny. Les deux apps sont servies par la même origine et partagent donc le même quota de stockage.
3. Relever la version d'iOS : Réglages, Général, Informations.
4. Préparer la parole de référence sur le Mac. Pour les dictées courtes, le fichier de repères de `docs/protocoles/arriere-plan-telephone.md`, lu par `say -v Thomas -f reperes.txt`. Pour les essais d'une heure, un enregistrement de parole française d'une heure dont on dispose librement (une réunion déjà enregistrée, une lecture), en un seul fichier audio, copié sur l'iPhone dans Fichiers.
5. Prévoir un second téléphone pour appeler l'iPhone.
6. Facultatif, pour mesurer la mémoire et non seulement constater un plantage : brancher l'iPhone au Mac, activer l'inspecteur web dans les réglages avancés de Safari sur l'iPhone (Réglages, Safari, ou Réglages, Apps, Safari selon la version d'iOS), puis ouvrir dans Safari sur le Mac le menu Développement, l'iPhone, la page de l'app, onglet Chronologies, Mémoire.

## Étape 1 : diagnostic du moteur

Dans Safari, pour chaque app :

1. Ouvrir `diagnostic.html` à la suite de l'adresse de l'app. La page se recharge une fois seule, puis télécharge le modèle. Attendre « Prêt pour la mesure ».
2. Toucher « Lancer la mesure » trois fois de suite, en attendant « Mesure terminée » à chaque fois. Garder la troisième : la première inclut la mise en route du moteur.
3. Toucher « Copier les résultats » et coller le texte dans la fiche de relevé.

À relever : `crossOriginIsolated`, « Fils utilisés » et « Fils demandés », « Le modèle tourne dans », « Obtention des fichiers », « Création des sessions », « Temps de transcription », « Rapport temps / durée de parole », « Texte transcrit ». Le texte attendu est « La principale religion en Moldavie est le christianisme orthodoxe. »

Refaire l'étape depuis les apps de l'écran d'accueil (Réglages de l'app, « Diagnostic du moteur »).

## Étape 2 : premier téléchargement et reprise

Dans un mode d'ouverture où l'app n'a encore rien téléchargé, pour chaque app :

1. Ouvrir l'app. Relever la taille annoncée : 308 Mo pour Ouï-dire, 68 Mo pour Ouï-dire Tiny.
2. Le téléchargement démarre seul : chronométrer. Relever le message affiché sous la barre de progression : « L'écran est maintenu allumé jusqu'à la fin du téléchargement. » est attendu dans les deux apps.
3. Vers la moitié, activer le mode avion pendant vingt secondes, puis le désactiver. Relever ce que l'app affiche pendant la coupure, et si le téléchargement reprend où il s'était arrêté ou repart de zéro.
4. À la fin, relever le temps total et le statut. Fermer l'app, activer le mode avion, la rouvrir : elle doit afficher « Prête, hors connexion. ».

## Étape 3 : dictée de cinq minutes à source identique

Pour chaque app, depuis l'écran d'accueil :

1. Poser le téléphone à 50 cm du haut-parleur du Mac. Toucher « Démarrer l'enregistrement », puis lancer la lecture des repères en boucle pendant cinq minutes.
2. Observer le texte provisoire : apparaît-il pendant la phrase, se corrige-t-il, cède-t-il la place au texte définitif ?
3. Relever toute ligne « Transcription en retard de … s ».
4. Toucher « Arrêter », puis « Oui, arrêter ». Relever la durée de « Fin de la transcription » si elle s'affiche.
5. Toucher « Partager le texte » et s'envoyer le texte.

Comparer ensuite les deux textes aux repères : compter les mots faux, manquants ou inventés, et noter à part chaque nombre ou heure dont la valeur est fausse. Une écriture différente du même nombre (« 7 » pour « sept ») n'est pas une erreur.

## Étape 4 : changement de langue hors connexion

Mode avion activé, pour chaque app :

1. Dans Réglages, « Langue des prochaines séances », choisir l'anglais. Revenir à l'accueil, relever le temps avant « Prête, hors connexion. ».
2. Dicter dix secondes en anglais, arrêter, vérifier le texte.
3. Refaire avec le japonais, puis revenir au français et dicter dix secondes.
4. Relever tout message de téléchargement ou d'erreur : il ne doit y en avoir aucun.

Ouï-dire garde un seul modèle pour toutes les langues ; Ouï-dire Tiny charge le fichier de la langue choisie et libère le précédent. Un temps de bascule plus long dans Ouï-dire Tiny est donc attendu : le relever.

## Étape 5 : prise d'une heure

Une prise par app, à deux moments distincts, téléphone froid et batterie à 100 %, débranché :

1. Ouvrir l'app depuis l'écran d'accueil. Relever la batterie et la ligne « Espace occupé ».
2. Toucher « Démarrer l'enregistrement », lancer la lecture du fichier d'une heure par le haut-parleur du Mac.
3. Vérifier sous le minuteur la mention « Écran maintenu allumé ».
4. Toutes les dix minutes, sans toucher le téléphone : l'écran est-il allumé, le minuteur avance-t-il, le texte avance-t-il, quel retard est affiché ?
5. À la fin, toucher « Arrêter », puis « Oui, arrêter ». Relever le retard à l'arrêt et la durée réelle de « Fin de la transcription ».
6. Relever aussitôt la batterie et la chauffe au dos du téléphone (froid, tiède, chaud, brûlant).
7. Relever, sur l'écran de la séance, la durée et l'espace occupé.
8. Mémoire : la page s'est-elle rechargée, l'app s'est-elle fermée, un message d'erreur est-il apparu ? Avec l'inspecteur web, relever le maximum de la courbe Mémoire.

## Étape 6 : interruptions et reprise

Pour chaque app, trois essais d'une minute avec les repères, comme dans `docs/protocoles/arriere-plan-telephone.md` :

- appel entrant vers 15 secondes, décroché puis raccroché après dix secondes ;
- passage à Notes vers 15 secondes, retour vers 45 secondes ;
- écran verrouillé vers 15 secondes, déverrouillé vers 45 secondes.

Après chaque essai : relever ce que l'app affiche au retour (« Enregistrement en cours » ou séance « Interrompue »), ouvrir la séance, attendre la fin de « Transcription de l'audio sauvegardé », toucher « Reprendre l'enregistrement », dicter dix secondes, arrêter. Compter les repères présents avant, pendant et après l'absence, et vérifier qu'aucune phrase n'est en double. Copier le journal de l'essai depuis « Diagnostic du moteur ».

Le comportement d'iOS à l'arrière-plan est le même pour les deux apps : ce qui se compare ici, c'est ce que chaque moteur fait de l'audio sauvegardé.

## Étape 7 : import long et priorité au direct

Pour chaque app, téléphone froid, batterie relevée :

1. Toucher « Importer un fichier » et choisir le fichier d'une heure. Chronométrer.
2. Vers cinq minutes, revenir à l'accueil, dicter trente secondes de repères, arrêter. Relever si le texte de la dictée arrive sans attendre la fin de l'import.
3. Rouvrir la séance importée : la transcription du fichier doit avoir repris seule après la dictée.
4. Vers dix minutes, fermer l'app dans le sélecteur d'apps, la rouvrir. Relever si la transcription reprend seule, et à partir d'où.
5. À la fin : temps total, batterie, chauffe. Parcourir le texte autour des deux moments d'arrêt : ni trou ni phrase en double.
6. Parcourir le texte autour des minutes 5, 10 et 15 de l'audio : l'app remet le fichier au moteur par blocs de cinq minutes. Relever, dans chaque app, un point suivi d'une majuscule au milieu d'une phrase (voir `ECARTS.md`, « Différences à connaître », point 8).

Cet essai donne la mesure de vitesse la plus sûre : les deux moteurs reçoivent exactement le même audio.

## Étape 8 : locuteurs et mémoire

L'identification des locuteurs est masquée par un drapeau. Pour chaque app, ouvrir l'adresse suivie de `?locuteurs=1`, puis :

1. Importer un enregistrement de dix minutes à deux voix, ou le dicter par le haut-parleur.
2. Dans la séance, rubrique « Locuteurs », toucher « Identifier les locuteurs ».
3. Relever le temps, le nombre de locuteurs trouvés, et tout rechargement de page : le modèle de voix et le moteur de transcription occupent la mémoire en même temps.

Éteindre ensuite le drapeau avec `?locuteurs=0`.

## Étape 9 : coexistence

Les deux apps installées sur l'écran d'accueil :

1. Dans Ouï-dire, changer la langue des prochaines séances et activer « Copie de secours du micro ». Ouvrir Ouï-dire Tiny : ses réglages ne doivent pas avoir changé. Faire l'essai dans l'autre sens.
2. Vérifier que les séances de l'une n'apparaissent pas dans l'autre.
3. Laisser une séance « Interrompue » dans Ouï-dire, ouvrir Ouï-dire Tiny, dicter dix secondes : la séance d'Ouï-dire doit rester intacte et reprenable.
4. Supprimer l'app Ouï-dire Tiny de l'écran d'accueil, avec ses données. Ouvrir Ouï-dire : séances, réglages et modèle doivent être là, hors connexion comprise. Réinstaller Ouï-dire Tiny ensuite.

Les deux apps partagent une origine : leurs noms de stockage sont distincts, mais ce n'est pas une isolation de sécurité (voir `ECARTS.md`).

## Fiche de relevé

Une fiche par app et par mode d'ouverture. Pour chacune :

- date, version d'iOS, app, mode d'ouverture ;
- diagnostic : isolée ou non, fils utilisés et demandés, obtention des fichiers, création des sessions, temps, rapport, texte ;
- téléchargement : taille annoncée, temps, comportement à la coupure, statut hors connexion ;
- dictée de cinq minutes : erreurs sur les repères, valeurs numériques fausses, retard maximal, durée de « Fin de la transcription » ;
- langues : temps de bascule vers l'anglais, le japonais, le français ; messages ;
- prise d'une heure : batterie avant et après, chauffe, retards toutes les dix minutes, retard à l'arrêt, écran resté allumé, espace occupé, rechargement ou fermeture, maximum de mémoire si mesuré ;
- interruptions : pour chacun des trois essais, affichage au retour, repères présents avant, pendant, après, doublons ;
- import long : temps total, batterie, chauffe, dictée servie ou non pendant l'import, état après fermeture ;
- locuteurs : temps, nombre trouvé, rechargement ;
- coexistence : chaque point, tenu ou non ;
- captures d'écran : diagnostic, fin de téléchargement, séance d'une heure (haut et bas), retour d'appel.

## Ce que chaque résultat décide

Les seuils ci-dessous sont des propositions : la décision revient à Alex.

- Une page rechargée ou une app fermée dans Ouï-dire Tiny là où Ouï-dire tient : la parité iPhone n'est pas acquise. Relever l'étape et le maximum de mémoire ; le plafond de mémoire du moteur à plusieurs fils est fixé dans `src/engine/tinyasr_shared.ts`.
- « Fils utilisés » à 1 alors que `crossOriginIsolated` vaut « oui » : les fils auxiliaires n'ont pas démarré sur l'iPhone. Brancher l'inspecteur web et relever le message « TinyASR : les fils auxiliaires n'ont pas démarré » et sa cause.
- Retard à l'arrêt d'une prise d'une heure supérieur de plus de cinq minutes à celui d'Ouï-dire : le moteur ne suit pas aussi bien la parole sur ce téléphone.
- Un texte qui n'avance plus alors que le minuteur avance, ou l'alerte « le moteur de transcription s'est arrêté » : relever la minute et le maximum de mémoire. L'audio doit être sauvegardé, et la séance proposer ensuite « Réessayer le rattrapage » ; sinon, défaut bloquant.
- Batterie consommée supérieure de plus de dix points à celle d'Ouï-dire sur la prise d'une heure, ou chauffe d'un cran au-dessus : à signaler, sans bloquer.
- Texte : plus d'erreurs qu'Ouï-dire sur les repères, ou une valeur numérique fausse de plus : reporter les phrases en cause dans `docs/comparaison-moteurs.md`.
- Un repère perdu ou doublé après une interruption dans une app et pas dans l'autre : défaut bloquant.
- Un téléchargement qui repart de zéro après une coupure dans une app et pas dans l'autre : défaut bloquant.
- Un réglage, une séance ou un modèle d'une app modifié par l'autre : défaut bloquant.
- Tout le reste égal ou meilleur : parité iPhone acquise pour le mode d'ouverture essayé. Un résultat dans Safari ne vaut pas pour l'app de l'écran d'accueil, et inversement.
