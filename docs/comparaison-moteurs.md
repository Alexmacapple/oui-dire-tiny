# Comparaison des moteurs : Ouï-dire et Ouï-dire Tiny

Ce document compare les deux apps à usage égal : Ouï-dire, dont le moteur est Cohere Transcribe 2 Nano exécuté par ONNX Runtime Web, et Ouï-dire Tiny, dont le moteur est TinyASR compilé en WebAssembly. Il publie aussi les mesures qui ont fixé les réglages du moteur de Ouï-dire Tiny.

Tout a été mesuré le 28 décembre 2026 sur un poste de développement. Rien n'a été mesuré sur un téléphone : c'est l'objet de [`protocole-iphone.md`](protocole-iphone.md).

## Résultat en bref

- **Qualité en français** (49 extraits, 562 mots, taux normalisés). Ouï-dire fait moins de fautes au total : 4,1 % de mots faux en import contre 5,6 à 5,7 % pour Ouï-dire Tiny ; 2,7 à 3,0 % en dictée contre 4,7 à 5,2 %. L'écart vient des répliques de synthèse très courtes (3 à 13 mots). Sur les voix humaines (4 extraits, 197 mots), Ouï-dire Tiny fait mieux en import (3,6 à 4,6 % contre 8,1 %) et autant en dictée (3,6 à 4,6 % pour les deux).
- **Autres langues** (un extrait par langue). Ordre de grandeur voisin : 7 mots faux sur 204 pour Ouï-dire, 9 à 10 pour Ouï-dire Tiny. Trop peu pour classer.
- **Valeurs numériques.** Aucune valeur fausse pour Ouï-dire Tiny ; une à trois pour Ouï-dire selon le mode.
- **Vitesse.** Ouï-dire Tiny transcrit un fichier 11 à 14 fois plus vite sur ce poste (38 à 41 fois le temps réel, contre 3,0 à 3,5), et rafraîchit son texte provisoire trois à quatre fois plus souvent.
- **Poids.** 388 Mo à télécharger au premier lancement, contre 308 Mo. Mémoire du moteur : 89 Mio à l'ouverture, 125 Mio au plus au réglage par défaut, sous un plafond de 192 Mio ; celle d'Ouï-dire n'est pas mesurable de la même façon.
- **Tests.** Les 264 résultats de la suite de bout en bout d'Ouï-dire passent tous sur Ouï-dire Tiny, scénario par scénario, dans Chromium et dans WebKit ; avec les scénarios ajoutés, 364 passés sur 364, et 345 tests unitaires sur 345. Chaque extrait français des tests tient le seuil de 15 % de mots faux, d'un seul mot pour la copie de secours dans Chromium (14,3 %).
- **Écrans.** 32 états comparés en capture : ils ne diffèrent que par le nom, la taille annoncée, les crédits et la licence, et par ce que le moteur a produit au moment de la capture.
- **Ce que ces mesures ne disent pas.** Rien ne vaut pour un iPhone : ni les temps, ni la mémoire, ni la tenue en arrière-plan. La comparaison sur téléphone suit [`protocole-iphone.md`](protocole-iphone.md).

## Conditions de mesure

- **Poste** : Mac Studio, Apple M1 Ultra (20 cœurs, 64 Go), macOS 27.2.1, Node.js 26.15.1.
- **Navigateurs** : ceux de Playwright 1.65.1, avec les profils de la suite de tests. Chromium 159.0.8154.6 sous le profil « Pixel 7 » ; WebKit 27.2 sous le profil « iPhone 12 Pro Max ». Ce ne sont ni Safari sur un iPhone ni Chrome sur un téléphone Android : même moteur de rendu, mais le processeur, la mémoire et les limites du système sont ceux du Mac.
- **Apps** : Ouï-dire au commit `4899467`, construite dans une copie jetable de son dépôt ; Ouï-dire Tiny, ce dépôt. Chacune est servie par son propre serveur local, avec isolation cross-origin : les deux moteurs tournent à plusieurs fils, dans un worker.
- **Modèles** : lus dans un miroir local, sauf dans la section « Hébergement ».
- **Texte de référence** : il n'entre jamais dans la page. Le harnais ne donne à l'app que l'audio ; les textes obtenus sont joints aux références après coup, hors du navigateur.
- **Taux d'erreur** : par mot (WER), les mots étant mis en minuscules et la ponctuation retirée ; par caractère (CER) pour le chinois et le japonais, écrits sans espaces. Le taux **brut** compare les textes tels quels. Le taux **normalisé** ne neutralise que les écritures d'une même valeur : nombres entiers (« 3 » pour « trois »), heures (« 14h30 » pour « quatorze heures trente ») et symbole de l'euro (`tests/support/nombres.ts`). Une valeur fausse reste une erreur, et elle est listée à part. Cette neutralisation n'existe que pour le français.
- **Une mesure à la fois.** Ouï-dire a été mesurée la première, puis Ouï-dire Tiny, dans son état final (build `d03c8a7122af`), le même jour, sur le même poste, sans autre charge.

## Qualité du texte

**Corpus** : 62 extraits, 454 s de parole. En français, 49 extraits (313 s, 562 mots) de quatre familles : les 3 extraits des tests d'Ouï-dire (FLEURS, voix humaines, 64 s) ; une prise de voix réelle (32 s, 81 mots) ; 5 phrases de synthèse chargées de nombres et d'heures (36 s) ; 40 répliques de synthèse, courtes (3 à 13 mots, 181 s). Hors du français, un extrait FLEURS par langue : 13 extraits, 141 s. Chaque extrait est transcrit deux fois par chaque app : importé comme fichier, puis dicté par un faux micro qui joue le même audio. Les deux taux de chaque extrait, et les textes obtenus pour les extraits du dépôt, sont dans [`comparaison-moteurs-annexe.md`](comparaison-moteurs-annexe.md).

**Français, import de fichier.** Mots faux sur 562, taux brut, puis taux normalisé sur 558 :

- Ouï-dire : 37, soit 6,6 % ; normalisé 23, soit 4,1 % (mêmes chiffres dans les deux navigateurs) ;
- Ouï-dire Tiny : 60 dans Chromium et 61 dans WebKit, soit 10,7 % et 10,9 % ; normalisé 31 et 32, soit 5,6 % et 5,7 %.

L'écart entre brut et normalisé tient à l'écriture des nombres : TinyASR les écrit en chiffres, les références en lettres.

**Par famille**, en import, taux normalisé :

- les 3 extraits des tests (116 mots) : Ouï-dire 10,3 % ; Ouï-dire Tiny 6,0 % dans Chromium, 7,8 % dans WebKit. Pire extrait : 13,8 % pour Ouï-dire, 7,1 % et 11,9 % pour Ouï-dire Tiny. Aucun ne dépasse le seuil de 15 % ;
- la voix réelle (81 mots) : Ouï-dire 4,9 % ; Ouï-dire Tiny 0 % ;
- les 5 phrases à nombres (78 mots) : 1,3 % pour les deux apps (brut : 13,4 % et 14,6 %) ;
- les 40 répliques courtes (283 mots) : Ouï-dire 2,1 % ; Ouï-dire Tiny 8,1 % et 7,8 %.

C'est sur les répliques courtes que TinyASR fait moins bien : 9 répliques sur 40 dépassent 15 % de mots faux, contre 4 pour Ouï-dire. Ce sont des phrases de 3 à 7 secondes, où un mot faux pèse 8 à 33 points ; les fautes sont des mots composés coupés en deux et des noms de notes de musique pris pour d'autres mots. Sur la voix réelle et sur les extraits de voix humaines, plus longs, TinyASR fait jeu égal ou mieux.

**Français, dictée.** Taux normalisé sur 558 mots :

- Ouï-dire : 2,7 % dans Chromium, 3,0 % dans WebKit (15 et 17 mots faux) ;
- Ouï-dire Tiny : 4,7 % et 5,2 % (26 et 29 mots faux).

Par famille : les 3 extraits des tests, 5,2 % pour Ouï-dire, 6,0 % et 7,8 % pour Ouï-dire Tiny ; la voix réelle, 1,2 % et 3,7 % pour Ouï-dire, 0 % pour Ouï-dire Tiny ; les 5 phrases, 1,3 % pour les deux ; les 40 répliques, 2,5 % pour Ouï-dire, 6,4 % et 6,7 % pour Ouï-dire Tiny. La dictée varie d'une mesure à l'autre : rejouée deux fois sur Ouï-dire Tiny, elle a donné 26 à 29 mots faux, les mêmes extraits n'étant pas toujours en cause.

**Autres langues.** Sur les 11 extraits comptés en mots (204 mots) : Ouï-dire 7 mots faux en import comme en dictée (3,4 %) ; Ouï-dire Tiny 9 en import (4,4 %) et 10 en dictée (4,9 %). L'extrait allemand dicté atteint 3 mots faux sur 15 (20 %) avec Ouï-dire Tiny, contre 2 en import. En chinois (35 caractères) : Ouï-dire 4 caractères faux en import et 3 en dictée, Ouï-dire Tiny 2. En japonais (28 caractères) : Ouï-dire 0, Ouï-dire Tiny 2. Le détail par langue est dans l'annexe ; un extrait par langue ne permet pas de classer les langues (voir « Limites »).

**Valeurs numériques.** Une écriture différente de la même valeur n'est pas une erreur ; une valeur fausse en est une. Ouï-dire Tiny : aucune valeur fausse, en import comme en dictée. Ouï-dire : « 2 » rendu par « de » dans une réplique en import, dans deux en dictée ; et, en dictée dans Chromium, « quelques » rendu par « 4 » dans la voix réelle. Hors du français, où rien n'est neutralisé, « sechs » écrit « 6 » par Ouï-dire compte pour un mot faux alors que la valeur est juste.

## Vitesse, fils et chargement

**Import.** Temps passé dans le moteur pour les 313 s de parole française, et rapport au temps réel :

- Ouï-dire : 88,6 s dans Chromium (3,5 fois plus vite que le temps réel), 105,5 s dans WebKit (3,0 fois) ;
- Ouï-dire Tiny : 8,3 s (37,8 fois) et 7,7 s (40,6 fois).

Ouï-dire Tiny transcrit donc un fichier 11 à 14 fois plus vite sur ce poste. Vu de l'écran, du choix du fichier au texte complet : 122 s et 137 s pour Ouï-dire, 18 s et 17 s pour Ouï-dire Tiny, sur les mêmes 49 fichiers. Hors du français, Ouï-dire Tiny tombe à 23 à 25 fois le temps réel : ce temps comprend le chargement du modèle à chaque changement de langue, soit 0,2 s de plus dans le cas médian et 0,45 s au plus. L'allemand, qui partage le modèle du français, et l'italien, qui suit l'espagnol et partage le sien, sont transcrits en 0,15 s.

**Dictée.** Le moteur relit l'énoncé en cours pour afficher le texte provisoire : sur les 49 extraits français, Ouï-dire fait 236 et 215 relectures, Ouï-dire Tiny 791 et 793. Le texte provisoire est donc rafraîchi trois à quatre fois plus souvent. À l'arrêt, 1,5 s après la fin de la parole, la séance s'affiche en 0,1 s dans les deux apps dans le cas médian ; dans le pire cas, Ouï-dire met 9,4 s et 8,4 s à finir sa transcription, Ouï-dire Tiny 0,12 s et 0,17 s.

**Page de diagnostic**, extrait de référence de 10,5 s, troisième mesure : 1,94 s et 2,25 s pour Ouï-dire (rapport 0,18 et 0,21), 0,13 s et 0,12 s pour Ouï-dire Tiny (rapport 0,01).

**Fils.** Les deux apps tournent à 4 fils, en page isolée, dans les deux navigateurs : c'est le réglage par défaut d'Ouï-dire, repris tel quel.

**Chargement.** Sur le serveur local, donc sans débit limité :

- premier lancement, jusqu'à l'app prête : 2,9 s et 2,6 s pour Ouï-dire, 115 fichiers et 325,7 Mo servis, dont 307,8 Mo de modèles ; 1,4 s et 1,6 s pour Ouï-dire Tiny, 121 fichiers et 407,6 Mo servis, dont 387,6 Mo de modèles ;
- lancement suivant : 1,8 s et 1,9 s pour Ouï-dire, 0,8 s et 0,9 s pour Ouï-dire Tiny ; aucun octet servi, ni d'app ni de modèle.

Ouï-dire Tiny transfère 80 Mo de plus au premier lancement : c'est le prix des 14 langues réparties en onze modèles. Le téléchargement depuis l'hébergement réel est dans la section « Hébergement ».

## Mémoire

Ce que la mesure établit : la taille de la mémoire WebAssembly de TinyASR dans le pire cas de l'app, et le plafond qui en découle. `tests/comparaison/memoire.spec.ts` fait reconnaître 300 s de parole (la plus longue tranche que l'app confie au moteur) à chacun des onze modèles, l'un après l'autre dans le même moteur, et relève la mémoire après chacun.

- Chromium, moteur dans un worker, 4 fils (le réglage par défaut) : 89 Mio à l'ouverture, 122,1 Mio au plus.
- Chromium, worker, 20 fils (`?threads=64`, borné aux cœurs) : 105 Mio, puis 160,9 Mio.
- Chromium, moteur replié sur la page, 4 fils : 90 Mio, puis 140,1 Mio.
- Chromium, page, 20 fils : 106 Mio, puis 165,2 Mio.
- WebKit, worker, 4 fils : 89 Mio, puis 125,2 Mio.
- WebKit, worker, 8 fils (WebKit n'annonce pas plus de 8 cœurs) : 93 Mio, puis 151,3 Mio.
- WebKit, page, 4 fils : 90 Mio, puis 140,1 Mio.
- WebKit, page, 8 fils : 94 Mio, puis 152,3 Mio.

La mémoire WebAssembly ne rétrécit jamais : ces maximums sont atteints au troisième ou au neuvième modèle, puis ne bougent plus. Un seul modèle est en mémoire à la fois ; c'est vérifié par la suite (`tests/e2e/moteur.spec.ts`), qui fait trois tours des 14 langues dans le même moteur : 116 Mio à plusieurs fils et 113 Mio à un fil, stables d'un tour à l'autre, 42 chargements. Hors navigateur, huit tours des onze modèles, avec 300 s de parole reconnues à chaque tour, laissent la mémoire à 112,9 Mio après 88 chargements.

**Plafond.** La mémoire partagée du binaire à plusieurs fils est bornée à 192 Mio (`SHARED_MEMORY_PAGES`, `src/engine/tinyasr_shared.ts`). C'est 16 % au-dessus du pire cas mesuré (165,2 Mio, 20 fils sur la page) et 37 % au-dessus du pire cas au réglage par défaut (140,1 Mio). La démo d'origine de TinyASR réserve un gigaoctet. Le binaire à un fil gère sa propre mémoire, sans plafond fixé ici.

**Sous un plafond trop bas**, le moteur s'arrête et l'app le dit. Avec un plafond de 80 Mio, inférieur aux 89 Mio de l'ouverture, l'app affiche « Le modèle n'a pas pu être chargé. » et la raison « le moteur de transcription s'est arrêté (mémoire insuffisante, le plus souvent) », sans rester en chargement (`tests/e2e/moteur.spec.ts`). Avant correction, la raison affichée était le mot « unreachable », que le navigateur donne à l'arrêt d'un binaire.

**Après un arrêt, le moteur est rouvert.** Un binaire arrêté n'est plus sûr : il n'est plus jamais rappelé, et l'appel suivant ouvre un moteur neuf, recharge le modèle et transcrit. Essai dans les deux navigateurs (`tests/e2e/moteur.spec.ts`) : sous un plafond de 96 Mio, le moteur s'ouvre (89 Mio), s'arrête en recevant un audio de 323 s, dont la première tranche de 300 s, remise d'un bloc, en demande 18 de plus, et l'erreur rendue est la phrase ci-dessus ; l'extrait court confié ensuite est transcrit par un moteur rouvert, à 4 fils et 89 Mio. Sans la réouverture, le même essai échoue : le second appel rend l'erreur de l'arrêt. L'audio long que l'arrêt a interrompu n'est pas relancé de lui-même : comme après toute erreur du moteur, l'app garde l'audio, affiche l'échec et propose « Réessayer le rattrapage ». Non vérifié : ce bouton après un arrêt réel ; l'essai appelle le moteur directement, pas par l'écran.

**Plus de fils ne va pas plus vite.** Sur ces 3 300 s de parole, Chromium calcule 55 fois plus vite que le temps réel à 4 fils et 37 fois à 20 fils. Le réglage par défaut (la moitié des cœurs, quatre au plus) est celui d'Ouï-dire.

Ce que la mesure n'établit pas : la mémoire de la page entière (tas JavaScript, audio en attente, modèle de voix des locuteurs), ni celle d'Ouï-dire, dont le moteur n'expose pas sa mémoire. La comparaison de mémoire entre les deux apps se fait sur l'iPhone, étape 8 du protocole.

## Langues

Chacune des 14 langues est essayée par la suite (`tests/e2e/langues.spec.ts`) sur un extrait de parole humaine tiré de FLEURS (Google, CC BY 4.0), 13 extraits de 8,5 à 12,9 s en plus des extraits français. Les identifiants, les textes de référence et les licences sont dans `tests/fixtures/audio/langues/references.json` et `tests/fixtures/audio/LICENCES.md`. Chaque essai vérifie trois choses : le fichier `.tzf` réellement lu, la langue que TinyASR déclare avoir utilisée, et le texte obtenu.

Taux d'erreur en import de fichier, identiques dans Chromium et dans WebKit :

- allemand : 13,3 % de mots faux ;
- anglais : 0 % ;
- arabe : 6,3 % ;
- chinois : 5,7 % de caractères faux ;
- coréen : 5,0 % ;
- espagnol : 6,7 % ;
- français : 0 % ;
- grec : 0 % ;
- italien : 0 % ;
- japonais : 7,1 % de caractères faux ;
- néerlandais : 12,5 % ;
- polonais : 0 % ;
- portugais : 0 % ;
- vietnamien : 2,6 %.

En dictée, par un faux micro qui joue le même extrait : français 0 %, anglais 0 %, espagnol 6,7 %, italien 0 %, portugais 0 %, et allemand 33,3 % dans Chromium, 20,0 % dans WebKit, contre 13,3 % en import. L'extrait allemand compte 15 mots : l'écart est de un à trois mots, et il illustre la sensibilité décrite plus bas, la dictée découpant l'audio autrement que l'import.

**Changement de langue.** Les enchaînements français, allemand, français et espagnol, italien, portugais sont vérifiés en dictée et en import, dans le même moteur, sans rechargement de la page ni téléchargement. Un témoin fait échouer l'essai si le moteur garde la langue précédente : l'extrait allemand reconnu en français donne 100 % de mots faux. Une séance française interrompue, puis une dictée anglaise, puis le rattrapage de la séance française utilisent chacun leur modèle (rattrapage : 5,6 % de mots faux, trois chargements de modèle en tout). Le passage du français au japonais puis au français ne télécharge rien, y compris après un redémarrage hors connexion.

Le chinois est reconnu par TinyASR sous le code `zh-Hans` ; l'app garde `zh` dans ses séances, comme Ouï-dire.

## Largeur de faisceau

TinyASR peut garder plusieurs hypothèses pendant le décodage : c'est la largeur de faisceau (1 : décodage glouton, le plus rapide). Deux mesures hors navigateur, sur le binaire à un fil que les navigateurs exécutent, l'ont fixée à 4.

**Première mesure : 63 extraits reconnus tels quels** (341 s : les 3 extraits français des tests, 14 extraits FLEURS, une voix réelle, 45 extraits de synthèse). Elle ne départage rien. Les largeurs 1, 2 et 4 font 84, 82 et 79 erreurs sur 850 mots (caractères pour le chinois et le japonais) avec le binaire « relaxed SIMD », et 80, 79 et 81 avec le binaire SIMD 128 bits : l'écart entre deux largeurs est du même ordre que l'écart entre deux binaires du même code. La largeur 4 demande 12 à 20 % de calcul de plus que la largeur 1, selon le binaire.

**Seconde mesure : les mêmes extraits sous dix variantes**, sans importance pour l'oreille : tel quel, silence de 0,1 s, 0,25 s, 0,5 s ou 1 s ajouté en tête, gain divisé ou multiplié par deux, aller-retour par Opus à 32 kbit/s, Opus à 96 kbit/s et AAC à 64 kbit/s (ce que fait la copie de secours). La règle de décision a été écrite avant la mesure :

1. le moins de cas (extrait, variante) au-dessus de 15 % de mots faux parmi les 3 extraits français des tests ;
2. à égalité, le moins d'erreurs au total ;
3. si l'écart du point 2 est inférieur à 1 % des erreurs, la plus petite largeur.

Résultat :

- largeur 1 : 830 erreurs, 181 s de calcul, 1 cas sur 30 au-dessus de 15 % (`fr-une-voix.wav` après AAC : 21,4 %) ;
- largeur 2 : 807 erreurs, 205 s, aucun cas au-dessus de 15 % ;
- largeur 4 : 795 erreurs, 213 s, aucun cas au-dessus de 15 %.

Les largeurs 2 et 4 sont à égalité sur le premier point ; 4 fait 1,5 % d'erreurs de moins que 2, plus que le seuil de 1 % : **4 est retenue**. Elle fait 4 % d'erreurs de moins que le décodage glouton, pour 18 % de calcul en plus.

**Ce que cette mesure montre de TinyASR.** Sur un même extrait, une variante que l'oreille n'entend pas déplace le taux d'erreur de plusieurs points. `fr-une-voix.wav` (42 mots), à la largeur 4 : 11,9 % tel quel, 7,1 % avec 0,1 à 0,5 s de silence en tête, 9,5 % avec 1 s, 11,9 % après un changement de gain ou un aller-retour par Opus, 14,3 % après AAC. La copie de secours enregistrée par les navigateurs donne 14,3 % dans Chromium et 7,1 % dans WebKit ; avec le décodage glouton, celle de Chromium donnait 16,7 %, au-dessus du seuil. Dans le même test, Ouï-dire fait 7,1 % dans les deux navigateurs. Le seuil de 15 % est donc tenu par Ouï-dire Tiny, mais un mot faux de plus dans la copie de secours de Chromium le dépasserait.

## Fin de phrase d'un audio coupé

TinyASR ferme la dernière phrase de l'audio qu'on lui confie : par un point s'il juge la phrase finie, par « ... » sinon. Or l'app coupe l'audio en pleine parole : relectures du texte provisoire, énoncé coupé d'office à 20 s, arrêt de l'enregistrement.

Mesure, sur les 3 extraits français des tests : l'audio est coupé après chaque mot suivi d'au moins 0,1 s de silence, au milieu de ce silence, puis reconnu. Sur 21 coupes :

- 4 tombent à une vraie fin de phrase : TinyASR pose un point les 4 fois ;
- 17 tombent en milieu de phrase : TinyASR pose un point 12 fois (« la cuisine. », « les piments. »), et rien 5 fois.

Le point de TinyASR ne dit donc pas si la phrase est finie quand l'audio s'arrête juste après un mot. La règle retenue (`closeCut`, `src/engine/asr.ts`) garde le point seulement si l'audio compte au moins 0,48 s de silence après le dernier mot : c'est le silence au bout duquel TinyASR tient lui-même une phrase pour finie. Avec cette règle, sur les 21 coupes : aucun point parasite, et 3 vraies fins sur 4 gardent leur point. La quatrième (« chrétienté. », suivie de 0,28 s de silence, coupée à 0,14 s) le perd : c'est le compromis. Les points de suspension, eux, sont retirés quand l'audio s'arrête moins de 0,75 s après le dernier mot.

**En chinois et en japonais**, le modèle écrit lui-même son point (« 。 ») à la fin de tout audio coupé. Les extraits FLEURS de ces deux langues, coupés à 30 %, 40 %… 90 % de leur durée : 14 coupes, 14 fois « 。 », dont 9 en pleine phrase (0,21 à 0,31 s après le dernier caractère) et 5 après la fin réelle (0,51 s et plus). La même règle de 0,48 s retire donc les 9 points parasites et garde les 5 autres.

**Ce que la règle ne couvre pas.** À la fin d'un audio remis en entier au moteur, le point reste : le moteur ne sait pas si une suite existe. C'est le cas d'un fichier importé, et aussi de chaque bloc d'un rattrapage ou d'un import de plus de cinq minutes, que l'app remet au moteur par blocs de 300 s au plus, coupés à l'instant le plus calme des cinq dernières secondes (`blockEnd`, `src/catchup.ts`, inchangé). Si cette coupe tombe en milieu de phrase, un point posé par TinyASR peut rester à la fin du bloc, et le bloc suivant commencer par une majuscule : une fois toutes les cinq minutes au plus. Non mesuré : la ponctuation d'Ouï-dire aux limites de ses propres tranches, de 35 s.

## Reprise d'une reconnaissance

L'app confie parfois la suite d'un audio long à une reconnaissance neuve : quand le direct change de modèle entre deux phrases d'un rattrapage, et quand un rattrapage interrompu repart (une dictée lancée pendant ce temps, l'app fermée en route, un arrêt du moteur). D'où la faire partir ?

TinyASR annonce où il place la suite (`tinyasr_file_position`). Mais il date ses coupes de l'instant où le modèle écrit un mot, environ 0,32 s après que ce mot a été dit (`LAG`, `vendor/tinyasr/src/text.rs`). La bibliothèque n'en perd rien : elle redonne au morceau suivant une à quatre secondes de l'audio d'avant, puis écarte les mots déjà rendus. Une reconnaissance neuve n'a pas cet audio. Sur 234 coupes relevées, le mot suivant commence avant le point annoncé dans 76.

**Mesure**, hors navigateur, sur le binaire à un fil, à la largeur 4. Une parole longue est lue d'un seul tenant : cela donne les coupes de TinyASR et le texte de référence. Puis, à chaque coupe, la suite est confiée à une reconnaissance neuve, partie de cinq points différents. Une reprise est juste si ses trois premiers mots (ses six premiers caractères en chinois et en japonais) sont ceux de la lecture d'un seul tenant. Deux matériaux, dans les 14 langues : des extraits entiers mis bout à bout à 0,05 ou 0,1 s d'écart (les extraits français des tests, la voix réelle, les 45 extraits de synthèse, et l'extrait FLEURS de chaque langue répété 8 ou 14 fois), soit 144 reprises ; puis le milieu de ces extraits (70 % de leur durée), bout à bout de la même façon, pour que les raccords tombent en pleine parole, soit 84 reprises.

Reprises justes, sur 228 :

- à la coupe annoncée : 191 (134 sur les extraits entiers, 57 sur les milieux) ;
- à la fin du dernier mot rendu : 192 (129 et 63) ;
- 0,32 s avant la coupe, sans remonter avant la fin du dernier mot : 217 (142 et 75) ;
- 4 s avant la coupe, les mots d'avant écartés, à la façon de la bibliothèque : 213 (142 et 71) ;
- au début du mot suivant, que l'app ne connaît pas au moment de reprendre : 216 (141 et 75) ;
- **règle retenue** (`resumePoint`, `src/engine/asr.ts`) : 220 (142 et 78). C'est la troisième ligne, sauf pour un morceau chinois ou japonais écrit jusqu'à sa limite (voir plus bas). Son compte se déduit des lignes dont elle est faite : elle n'a pas été rejouée à part.

Ce que les deux premières perdent :

- **à la coupe**, l'attaque du mot suivant : « Maintenant largement disponible » devient « largement disponible dans » en français, et « وبموجب القانون » perd son « و » en arabe, 13 fois sur 24 ;
- **à la fin du dernier mot**, ce mot est réécrit : « được » deux fois de suite en vietnamien (7 reprises sur 7), « يتم » en arabe (11 sur 24) ; en japonais, le modèle écrit « はい » sur le silence qui suit (7 sur 7).

Les 8 reprises que la règle retenue ne rend pas à l'identique : une perd des mots (en italien, « telefonare a qualcuno a », après un raccord en plein mot) ; une réécrit le dernier mot (« een », en néerlandais) ; six diffèrent sans rien perdre de la suite attendue (« pistons » pour « piston », « e » pour « è », ou des mots que la lecture d'un seul tenant n'avait pas rendus, comme « tentan establecer cuán » pour « establecer cuán »).

**Chinois et japonais.** Ces langues s'écrivent sans espaces : un morceau entier est un seul mot pour TinyASR, qui ne coupe qu'entre deux mots. Vingt secondes de parole sans pause y sont donc écrites jusqu'au bout, et la suite repart exactement là : sur les 3 coupes chinoises de ce genre, la reprise à la coupe est juste 3 fois, et toute reprise antérieure réécrit un ou deux caractères. La règle reconnaît ce cas à deux signes : le morceau n'est fait que d'unités collées, et son dernier caractère finit moins de 0,4 s avant la coupe. Sur les 234 coupes, cet écart vaut 0,44 s ou plus dans 228 (une pause, que TinyASR attend 0,48 s, à une trame près) ; les 6 autres sont ces 3 coupes chinoises (0,28 ; 0,32 ; 0,28 s) et 3 coupes entre deux mots, en français, en espagnol et en polonais.

**Dans l'app** (`tests/e2e/moteur.spec.ts`). Trois phrases françaises, la troisième suivant la deuxième à 0,1 s, sont lues d'un seul tenant, puis une seconde fois avec un énoncé anglais entre la première et la suite, qui ferme la reconnaissance. Dans Chromium et dans WebKit, la troisième phrase commence par « Maintenant, largement disponible » les deux fois. Avec une reprise à la coupe, elle commence par « Largement disponible dans » et le test échoue.

**Parole perdue sur une boucle artificielle.** Sur le milieu d'un extrait répété 14 fois, TinyASR perd lui-même de la parole dans trois langues, dès la lecture d'un seul tenant. En grec : 52 unités rendues sur les 252 dites, 176 au décodage glouton, et aucune quand 0,3 s de silence sépare les répétitions, alors que l'extrait seul en rend 18. En japonais : le premier morceau, de 20 s, n'a de texte que jusqu'à 3,9 s. En vietnamien : le début de chaque répétition manque (« vệ tinh nói » pour « điện thoại vệ tinh nói »), ce qui retire à cette lecture sa valeur de référence ; ses 6 reprises sont hors du total. Les extraits entiers de ces trois langues, répétés de la même façon, sont rendus sans perte : 8 morceaux pour 8 répétitions. Et 40 répliques françaises différentes, bout à bout, sont mieux reconnues d'un seul tenant (30 mots faux sur 283) qu'une à une (43). La cause n'est pas établie. Ce matériau, une même parole tronquée et répétée à l'identique, ne ressemble pas à une prise réelle ; le constat est à signaler aux auteurs de la bibliothèque.

## Lecture au fil des envois

L'API de TinyASR permet de lui envoyer l'audio par morceaux et de lire les phrases au fur et à mesure. L'app ne s'en sert pas : chaque passage lui confie tout son audio, puis lit les phrases. Deux mesures hors navigateur, à la largeur 4, disent pourquoi.

**Lire les phrases entre deux envois change le texte.** Sur 14 extraits FLEURS, un par langue, envoyés par morceaux de 5 s, 2 s, 1 s, 0,5 s et 0,1 s, avec une lecture après chaque envoi : le texte dépend de la taille des morceaux dans 6 langues (« sechs Mal » devient « sechs Meilen » en allemand, « Il n'avait pas » perd « Il » en français, « 200만 » devient « 이백만 » en coréen ; l'anglais, le grec et le portugais changent aussi), le japonais ne rend plus aucune phrase dès que les morceaux font 2 s ou moins, et 3 autres langues (arabe, néerlandais, vietnamien) gardent leur texte mais déplacent le début du premier mot. Seuls le chinois, le polonais, l'espagnol et l'italien sont stables.

**La taille des envois seule n'y change rien.** Sur 5 extraits français, envoyés par morceaux de 10 s, 1 s ou 0,1 s sans aucune lecture avant la fin : le texte est identique à celui d'un envoi unique dans les 15 cas.

C'est une limite de la bibliothèque, et pour le japonais un défaut, à signaler à ses auteurs. D'après la lecture de son code (`vendor/tinyasr/src/file.rs`), en lecture au fil de l'eau elle écarte du silence déjà reçu avant d'y avoir reconnu le début d'une phrase. Cela n'a pas de conséquence dans l'app, qui n'utilise pas ce mode.

## Texte provisoire et direct

Le direct est celui d'Ouï-dire, inchangé (`src/engine/live.ts`) : pendant qu'une phrase est dite, l'énoncé en cours est relu par le moteur, et son texte s'affiche comme provisoire ; à la pause, l'énoncé est validé et son texte devient définitif.

Relevé de `tests/e2e/direct.spec.ts` sur l'extrait `fr-une-voix.wav` (17 s, une phrase continue) :

- Chromium : 32 textes provisoires différents avant la première validation, 36 relectures, 1 validation ;
- WebKit : 34 textes provisoires, 38 relectures, 1 validation.

Les mêmes tests vérifient qu'aucun texte provisoire n'est sauvegardé comme définitif après un arrêt en pleine phrase, une erreur du moteur ou une interruption, et qu'un énoncé coupé d'office à 20 s s'enchaîne avec le suivant sans points de suspension ni majuscule ajoutés.

**Priorité au direct.** Pendant le rattrapage d'un audio de 323 s, une dictée lancée puis arrêtée est servie d'abord : le rattrapage avait traité 36 s au début de la dictée, et toujours 36 s à sa fin. Il reprend ensuite, sauvegarde sa progression (62 s à la fermeture de la page dans Chromium, 72 s dans WebKit) et finit après la réouverture, sans perte ni doublon : 36 segments (`tests/e2e/rattrapage-long.spec.ts`).

## Hébergement

Les modèles viennent de Hugging Face, dépôt `TelegramMessenger/TinyASR`, révision `7a22af6ecb5b28aab96afb92be6b528b079a4d7d`. `tests/hebergement/hebergement.spec.ts` fait télécharger les vrais fichiers par le code de l'app, dans sa page, donc sous sa politique de sécurité de contenu : 12 scénarios passés sur 12, 6 par navigateur.

- **Redirection et lecture** : `huggingface.co` redirige vers `us.aws.cdn.hf.co`, que la politique autorise (`https://*.hf.co`) ; la réponse est lisible depuis une autre origine (type `cors`).
- **Fichiers reçus encore compressés** : les octets reçus commencent par la signature de gzip, ont la taille et le sha256 du manifeste, et leur décompression rend le même fichier que le miroir local. L'hébergeur ne déclare donc pas de `Content-Encoding` que le navigateur appliquerait : c'est l'app qui décompresse.
- **Seconde lecture** : le fichier vient de l'appareil, sans aucune demande au réseau.
- **Coupure** : le flux de `ar.tzf.gz` (31,3 Mo) est coupé au tiers. L'app envoie une demande partielle à partir de l'octet où le flux s'est arrêté. Dans Chromium, Hugging Face répond 206 avec la plage demandée (`Content-Range: bytes 10441939-31288179/31288180`) et le téléchargement reprend. Dans le WebKit de Playwright, la même demande reçoit 200 et le fichier entier : il repart du début. Le fichier arrive entier et vérifié dans les deux cas.
- **Reprise refusée, reprise ignorée** : quand la demande partielle échoue, ou reçoit 200, le fichier repart du début et arrive entier.
- **Empreinte ou taille fausse** : le fichier distant est refusé (`IntegrityError`) et rien n'en est gardé sur l'appareil.
- **Premier lancement complet** (`?models=hub`) : les 12 fichiers viennent de Hugging Face, aucun du miroir local, deux à la fois au plus, en 4 s dans Chromium et 5 s dans WebKit sur la connexion du poste. L'app est ensuite relancée hors connexion et transcrit une dictée (0 % de mots faux).

Le précache du service worker ne contient aucun fichier de modèle (`tests/e2e/moteur.spec.ts`).

Non vérifié : le site publié, qui n'existe pas. `tests/e2e/en-ligne.spec.ts` vise la future adresse et n'a pas été exécuté contre GitHub Pages. Non vérifié non plus : la reprise après coupure dans Safari sur iPhone (étape 2 du protocole).

## Coexistence

Publiées par le même compte GitHub Pages, les deux apps auront la même origine et deux chemins : `/oui-dire/` et `/oui-dire-tiny/`. Le navigateur leur donne alors un seul stockage ; seuls leurs noms les séparent. Ce n'est pas une isolation de sécurité (`ECARTS.md`, section « Coexistence »).

`tests/coexistence/coexistence.spec.ts` sert les deux apps sous une même origine et joue dix scénarios, chacun dans les deux sens (ce que fait Ouï-dire ne change rien pour Ouï-dire Tiny, puis l'inverse) :

- **installation et modèles** : deux services workers, un par chemin ; chaque app garde son cache et ses modèles, et se relance sans redemander un fichier ;
- **premier lancement** : la seconde app ouverte s'annonce comme une première ouverture, et non comme un modèle effacé par le navigateur ;
- **locuteurs** : l'identification des locuteurs allumée dans une app reste éteinte dans l'autre ;
- **isolation** : sur un hébergement sans en-têtes d'isolation, comme GitHub Pages, chaque app s'isole par son service worker et tourne à plusieurs fils, même si l'autre a laissé sa marque de rechargement dans l'onglet ;
- **réglages** : la langue et la copie de secours choisies dans une app ne changent pas celles de l'autre ;
- **séances** : une dictée faite dans une app n'apparaît pas dans l'autre, et sa suppression n'efface rien dans l'autre ;
- **verrous** : les deux apps enregistrent en même temps, puis transcrivent chacune un fichier importé en même temps ;
- **diagnostic** : la page de diagnostic d'une app ne liste pas les séances de l'autre, et chacune mesure son moteur ;
- **mise à jour** : une nouvelle version d'une app remplace son cache sans toucher à celui de l'autre ni à ses modèles ;
- **effacement** : quand les modèles d'une app disparaissent de l'appareil, l'autre garde les siens.

Résultat : 40 scénarios passés sur 40, 20 par navigateur.

**L'essai voit-il ce qu'il prétend voir ?** Chacun des dix noms de stockage d'Ouï-dire Tiny (base des séances, stockage des modèles, cache de l'app, verrous d'enregistrement et de rattrapage, clés de la langue, de la copie de secours, des locuteurs, du modèle déjà chargé et du rechargement d'isolation) a été ramené, seul, au nom qu'il porte dans Ouï-dire, puis l'essai rejoué. Sept ont fait échouer l'essai d'emblée. Trois ne l'ont pas fait : ils ne s'écrivent que dans un état que l'essai ne jouait pas. Les scénarios « premier lancement », « locuteurs » et « isolation » ont été ajoutés pour eux, et les dix noms font maintenant échouer l'essai.

La mutation du rechargement d'isolation a montré une différence entre navigateurs. Dans Chromium, avec un nom commun, Ouï-dire ouverte après Ouï-dire Tiny dans le même onglet reste non isolée, donc à un seul fil, alors qu'aucun rechargement n'a été interrompu. Dans WebKit, ce cas passe : il faut un rechargement interrompu de la première app pour gêner la seconde. Avec des noms distincts, les deux navigateurs isolent les deux apps, dans les deux sens.

Non vérifié : la coexistence sur un iPhone, entre deux apps installées (étape 9 du protocole).

## Parité des tests

**Tests de bout en bout.** La suite d'Ouï-dire compte 132 scénarios, joués dans Chromium et dans WebKit, soit 264 résultats. Sur Ouï-dire au commit `4899467`, dans sa copie jetable : 264 passés. Sur Ouï-dire Tiny dans son état final (`npm test`, 57 minutes) : les mêmes 264 résultats sont là, sous le même fichier, le même titre et le même navigateur, et tous passent. Aucun scénario d'Ouï-dire ne manque, n'a un résultat différent ou n'est sauté.

Ouï-dire Tiny ajoute 50 scénarios, joués dans les deux navigateurs, soit 100 résultats, tous passés : 5 pour le texte provisoire et le direct, 21 pour les langues, 18 pour le moteur, 6 pour le rattrapage long. Total : 364 passés sur 364.

**Tests unitaires.** 345 passés sur 345, aucun sauté. Sur les 307 tests d'Ouï-dire, 304 sont repris tels quels ; les 3 autres, propres au tokenizer et à l'alignement de Cohere, sont remplacés par des garanties équivalentes sur TinyASR (`ECARTS.md`, section « Tests »).

**Seuil de 15 % de mots faux.** La suite relève 34 taux sur ses extraits français, dans tous ses modes (dictée, import, séance, rattrapage, copie de secours, à un fil et à plusieurs). Tous tiennent le seuil. Le plus haut est celui de la copie de secours dans Chromium : 6 mots faux sur 42, soit 14,3 %, un mot sous le seuil ; le suivant est 11,9 %. Hors du français, la suite ne tient pas ce seuil pour l'allemand dicté (33,3 % dans Chromium, 20,0 % dans WebKit) : voir « Langues ».

**Essais lancés à part**, rejoués sur l'état final : hébergement, 12 passés sur 12 ; coexistence, 40 passés sur 40.

## Écrans

Les deux apps passent par le même harnais de captures (`tests/captures/captures.spec.ts`), dans WebKit sous le profil « iPhone 12 Pro Max » : 32 états, du premier lancement à la page de diagnostic. Chaque état donne une image de la vue et le texte affiché ; 25 donnent aussi une image de la page entière. `tests/comparaison/ecrans.ts` compare les images pixel à pixel et les textes ligne à ligne.

Sur 57 images, 9 sont identiques au pixel. Aucun des 32 textes n'est identique, puisque le nom de l'app figure dans chacun. Ils se rangent ainsi :

- **15 ne diffèrent que par le nom** : accueil vide, stockage refusé, micro refusé, réglages, les quatre séances stockées, les deux confirmations de suppression, les cinq états des locuteurs ;
- **3 par le nom et la taille annoncée** (388 Mo au lieu de 308 Mo, 500 Mo au lieu de 400 Mo) : l'explication du premier lancement, l'accueil avec séances, l'accueil au modèle non conservé ;
- **1 par le nom, les crédits et la licence** : « À propos » ;
- **3 par le nom, la taille et la progression du téléchargement**, que le harnais fige en retenant le plus gros fichier : 70 Mo sur 308 (22 %) dans Ouï-dire, dont le plus gros fichier pèse 237,5 Mo ; 349 Mo sur 388 (89 %) dans Ouï-dire Tiny, où il pèse 38,8 Mo ;
- **2 par le nom et les durées mesurées** : la page de diagnostic, avant et après une mesure ;
- **8 par ce que le moteur a produit au moment de la capture** : le texte transcrit, l'horloge, l'heure de la séance, le temps restant et, pour quatre d'entre elles, le message d'état (expliqué plus bas). Ce sont les cinq vues d'enregistrement, les deux fins d'enregistrement et l'import en cours.

Six pages entières n'ont pas la même hauteur : « À propos » (crédits plus longs), l'import en cours (texte plus ou moins avancé) et les quatre vues du premier lancement, plus hautes de 75 à 78 points d'image dans Ouï-dire Tiny alors que leur texte est le même au nom et à la taille près. Déduction, non vérifiée à l'œil : le nom plus long fait passer un paragraphe sur une ligne de plus.

**Trois différences d'état, toutes à code identique.**

- **L'alerte de silence.** Dans quatre vues d'enregistrement, Ouï-dire affiche « Aucun son détecté depuis au moins 5 secondes » et Ouï-dire Tiny « Enregistrement démarré. ». La capture est déclenchée par l'arrivée du texte : celui d'Ouï-dire Tiny arrive 7 à 10 s plus tôt (à 18 s d'horloge contre 27 s sur la première vue), avant que le micro se soit tu 5 s. Les deux images de la vue « écran non maintenu » ont été regardées : même avertissement, même mention « L'écran peut s'éteindre », l'alerte de silence en plus dans Ouï-dire. Une cinquième capture attend, dans les deux apps, que l'alerte soit à l'écran : elle y est dans les deux, et les deux images ne diffèrent que sur 1,2 % de leurs pixels, par l'horloge, l'âge de la sauvegarde et le texte transcrit.
- **Le texte provisoire en fin d'enregistrement.** Sur la vue du rattrapage, Ouï-dire Tiny montre en gris la phrase en cours, Ouï-dire non : son moteur, plus lent, n'a pas encore rendu de texte provisoire. L'horloge (36 s), le retard annoncé (8 s) et le reste à transcrire (9 s) sont les mêmes.
- **Le message du maintien de l'écran au premier lancement.** L'explication du premier lancement est capturée une demi-seconde après l'affichage de la taille, au moment où arrive la réponse du navigateur à la demande de garder l'écran allumé. Jouée seule, la capture précède le message dans les deux apps. Jouée après une autre capture, trois fois par app : Ouï-dire a affiché deux fois « L'écran n'a pas pu être maintenu allumé » et une fois « L'écran est maintenu allumé » ; Ouï-dire Tiny, trois fois le second. Ouï-dire seule montre donc les deux messages d'une passe à l'autre : c'est le navigateur de test qui varie. Le code qui demande le maintien et affiche le message est identique dans les deux apps, et les deux messages sont vérifiés par la suite (`tests/e2e/audit-ux.spec.ts`). La comparaison retient la passe où les deux apps sont dans le même état. Non établi : pourquoi le WebKit de test refuse parfois le maintien, et si trois passes suffisent à dire que les deux apps y sont exposées autant ; l'étape 2 du protocole iPhone relève ce message sur un vrai téléphone.

## Option non retenue : le français d'abord

La décision prise est que les 14 langues fonctionnent hors connexion dès la première installation : le premier téléchargement comprend donc les 12 fichiers, 387 617 687 octets (388 Mo), contre 307 818 325 octets (308 Mo) pour Ouï-dire.

L'autre choix aurait été de ne télécharger d'abord que le détecteur de parole et le modèle du français :

- **Premier téléchargement** : 34 211 454 octets (34,2 Mo), soit 8,8 % du total. Le modèle du français est aussi celui de l'allemand.
- **Chaque autre langue** : 31,3 à 38,8 Mo, téléchargés à son premier usage. L'espagnol, l'italien et le portugais partagent un fichier.
- **Temps, par le calcul et non par la mesure**, à 10 Mbit/s : 27 s au lieu de 5 min 10 s ; Ouï-dire : 4 min 6 s.
- **Ce que ce choix coûterait** : une langue jamais utilisée ne fonctionnerait pas hors connexion, ce qui contredit la décision. Il faudrait aussi dire dans les réglages quelles langues sont sur le téléphone, proposer de les télécharger, et expliquer le refus hors connexion : trois écrans de plus qu'Ouï-dire n'a pas, donc une différence visible entre les deux apps.

Il n'est pas appliqué.

## Refaire la mesure

Il faut ce dépôt construit (`npm run build`, `npm run fetch-model`) et un clone d'Ouï-dire au commit `4899467`, construit lui aussi, avec son miroir de modèles. Chaque app est servie par son propre serveur, sur ses propres ports ; une seule mesure tourne à la fois, sans autre charge sur le poste.

```bash
# les deux serveurs, chacun dans son dépôt
OUI_DIRE_PORT_ISOLE=19291 OUI_DIRE_PORT_SIMPLE=19292 node scripts/serve.mjs    # ici
OUI_DIRE_PORT_ISOLE=19391 OUI_DIRE_PORT_SIMPLE=19392 node scripts/serve.mjs    # dans le clone d'Ouï-dire

# le corpus : les extraits publics du dépôt, plus deux dossiers privés facultatifs (ffmpeg requis pour ceux-là)
node tests/comparaison/corpus.ts /chemin/hors-git/corpus

# une app à la fois, dans les deux navigateurs
COMPARAISON_APP=oui-dire-tiny COMPARAISON_ORIGINE=http://127.0.0.1:19291/oui-dire-tiny/ COMPARAISON_RACINE="$PWD" \
  COMPARAISON_CORPUS=/chemin/hors-git/corpus/corpus.json COMPARAISON_SORTIE=/chemin/hors-git/resultats \
  npx playwright test -c tests/comparaison/playwright.config.ts moteurs
COMPARAISON_APP=oui-dire COMPARAISON_ORIGINE=http://127.0.0.1:19391/oui-dire/ COMPARAISON_RACINE=/chemin/du/clone \
  COMPARAISON_CORPUS=/chemin/hors-git/corpus/corpus.json COMPARAISON_SORTIE=/chemin/hors-git/resultats \
  npx playwright test -c tests/comparaison/playwright.config.ts moteurs

# le bilan : totaux, taux par extrait, textes obtenus
node tests/comparaison/bilan.ts /chemin/hors-git/corpus/corpus.json /chemin/hors-git/resultats /chemin/hors-git/bilan
```

Le bilan écrit quatre fichiers : `bilan.json`, `bilan.md` (totaux), `par-extrait.md` (les taux, sans aucun texte) et `textes-bruts.md` (chaque texte obtenu). L'annexe [`comparaison-moteurs-annexe.md`](comparaison-moteurs-annexe.md) reprend `par-extrait.md` en entier et, de `textes-bruts.md`, les seuls extraits du dépôt : les textes des extraits privés restent hors du dépôt.

Les autres mesures :

- **mémoire** : `OUI_DIRE_PORT_ISOLE=19291 OUI_DIRE_PORT_SIMPLE=19292 COMPARAISON_SORTIE=/chemin/hors-git/memoire npx playwright test -c tests/comparaison/playwright.config.ts memoire`, serveur de l'app lancé ;
- **écrans** : dans chaque dépôt, `CAPTURES_ETAT=apres CAPTURES_SORTIE=/chemin/hors-git/captures-de-cette-app npx playwright test -c tests/captures/playwright.config.ts` (ici avec `CAPTURES_PORT=18891`, pour ne pas prendre le port d'Ouï-dire), puis `node tests/comparaison/ecrans.ts <captures d'Ouï-dire> <captures d'Ouï-dire Tiny> <sortie>`. Le harnais d'Ouï-dire au commit `4899467` ne connaît pas `CAPTURES_SORTIE` et ne capture ni la page de diagnostic ni l'alerte de silence : appliquer d'abord `tests/comparaison/captures-oui-dire.patch` dans le clone (`git apply`) ;
- **coexistence et hébergement** : commandes dans [`fonctionnement.md`](fonctionnement.md), section « Essais lancés à part ».

Le dossier de résultats ne doit contenir que les fichiers d'une même campagne : le bilan lit tous ceux qu'il y trouve.

## Limites

- **Un poste, deux navigateurs de test.** Aucun chiffre de ce document ne vaut pour un iPhone : ni les temps, ni la mémoire, ni le comportement en arrière-plan.
- **Des extraits courts.** Le plus long fait 36 s. Une réunion d'une heure, avec plusieurs voix, des hésitations et du bruit, n'est pas mesurée ici.
- **Une voix de synthèse pour une part du corpus** : 45 des 62 extraits. Elle est plus régulière qu'une voix réelle.
- **Un extrait par langue** hors du français : le taux d'une langue repose sur 12 à 39 mots (28 et 35 caractères pour le japonais et le chinois). Un seul mot faux y pèse 2,6 à 8,3 points : ces taux situent un ordre de grandeur, ils ne classent pas les langues.
