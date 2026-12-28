# Écarts avec Ouï-dire

Ouï-dire Tiny est une copie d'Ouï-dire, prise au commit `4899467` de son dépôt, dans laquelle un seul élément change par intention : le moteur de transcription. Cohere Transcribe 2 Nano, exécuté par ONNX Runtime Web, est remplacé par TinyASR, compilé en WebAssembly.

Ce document liste chaque fichier qui diffère d'Ouï-dire, la raison de l'écart, et ce qui prouve qu'il ne change rien pour l'utilisateur en dehors du modèle. Il se vérifie depuis la racine du dépôt :

```bash
git diff 4899467 --stat -M     # les fichiers repris d'Ouï-dire et modifiés
git diff 4899467 --name-status -M --diff-filter=ADR   # ajoutés, supprimés, renommés
```

Les résultats cités renvoient à `docs/comparaison-moteurs.md` pour les mesures. Tout ce qui n'a pas pu être vérifié est écrit « non vérifié », avec la raison, dans la dernière section.

## Ce qui change pour l'utilisateur

Six choses, et elles seules, sont visibles à l'écran.

- **Le texte transcrit, sa vitesse et sa mémoire.** C'est le modèle : TinyASR n'écrit pas comme Cohere (il écrit par exemple les nombres en chiffres) et ne se trompe pas aux mêmes endroits. La comparaison mesurée est dans `docs/comparaison-moteurs.md`.
- **Le nom** : « Ouï-dire Tiny » au lieu de « Ouï-dire », dans les titres de page, le nom installé sur l'écran d'accueil, l'en-tête et les phrases qui nomment l'app.
- **Les langues** : le français et l'anglais seulement, au lieu de 14, par décision d'Alex du 28 décembre 2026 (voir « Deux langues au lieu de quatorze »).
- **La taille annoncée** : 68 Mo au lieu de 308 Mo au premier lancement, et « Libérez environ 100 Mo » au lieu de « 400 Mo » quand la place manque. Les deux chiffres suivent le total réel des trois fichiers, 67 612 389 octets.
- **Les mentions du modèle et les crédits**, dans « À propos » : TinyASR, Silero VAD et les données que TinyASR déclare remplacent Cohere Transcribe 2 ; ONNX Runtime Web reste cité pour le seul modèle des voix ; FLEURS est cité pour les extraits de test.
- **La licence** : GPL-3.0-or-later au lieu d'Apache-2.0, avec un lien vers le code source.

Tout le reste est celui d'Ouï-dire : écrans, langues gardées hors connexion, enregistrement, texte provisoire, sauvegarde, reprise, rattrapage, import, copie de secours, diagnostic, garanties de confidentialité.

## Différences à connaître, avec une proposition

Aucune fonction d'Ouï-dire n'est retirée, masquée ou affaiblie. Les points suivants ne sont pas des fonctions en moins, mais des conséquences du changement de moteur qu'un utilisateur attentif peut remarquer. Ils sont soumis à Alex.

1. **Le changement de langue charge un autre modèle.** Ouï-dire a un seul modèle pour ses 14 langues. TinyASR en a un par groupe de langues : à la première reconnaissance dans une langue d'un autre groupe, l'app relit le fichier de cette langue dans le stockage de l'appareil et libère le précédent. Rien n'est retéléchargé, y compris hors connexion. Sur le poste de mesure, ce chargement prend environ un quart de seconde (42 chargements et 42 reconnaissances d'une seconde en 11 à 12 s). Sur iPhone : non vérifié, étape 4 de `docs/protocole-iphone.md`. Proposition : accepter, c'est le prix de modèles plus petits en mémoire.
2. **Le premier téléchargement est plus gros** : 388 Mo en douze fichiers, au lieu de 308 Mo. C'est la décision prise (les 14 langues hors connexion dès l'installation). L'autre choix, le français d'abord, est chiffré dans `docs/comparaison-moteurs.md` sans être appliqué.
3. **TinyASR est sensible à des détails que l'oreille n'entend pas.** Sur un même extrait, un silence de tête, un gain ou un codec différent fait varier son taux d'erreur de plusieurs points. Le seuil de 15 % de mots faux est tenu sur chaque extrait français des tests, mais sans marge pour la copie de secours dans Chromium : 6 mots faux sur 42, soit 14,3 %, quand Ouï-dire en fait 3, soit 7,1 % ; un mot faux de plus dépasserait le seuil. La largeur de faisceau a été choisie pour cette raison (voir `docs/comparaison-moteurs.md`, section « Largeur de faisceau »). Proposition : juger sur la prise réelle d'une heure du protocole iPhone, pas sur ces extraits courts.
4. **Le lien « code source » d'« À propos » pointe vers `https://github.com/Alexmacapple/oui-dire-tiny`**, dépôt qui n'existe pas encore : le lien ne devient vrai qu'à la publication, qui revient à Alex. La GPL demande que le code source soit offert avec l'app publiée. Proposition : créer le dépôt sous ce nom, ou me donner l'adresse retenue pour corriger `app/index.html`, `NOTICE` et `README.md`.
5. **Les deux apps partagent l'espace de stockage** si elles sont publiées sous la même origine (`alexmacapple.github.io`) : le navigateur compte ensemble leurs modèles (308 Mo et 388 Mo), leurs séances et leurs copies de secours. Aucune ne peut effacer les données de l'autre par ses propres chemins de code (voir « Coexistence »), mais un téléphone presque plein refusera plus tôt. Proposition : le dire dans le protocole iPhone (c'est fait, 3 Go libres demandés).
6. **Le nom court installé** (`short_name` du manifeste) est « Ouï-dire Tiny », 13 caractères : iOS peut le tronquer sous l'icône. Proposition : le garder, pour distinguer les deux icônes côte à côte.
7. **L'avancement d'un import ou d'un rattrapage progresse phrase par phrase.** Cohere rend l'audio par segments d'environ 30 s ; TinyASR le rend par phrases de 20 s au plus. La barre d'avancement et le texte avancent donc plus souvent, et la progression sauvegardée est plus fine : après une fermeture, moins d'audio est à refaire. Proposition : accepter, c'est à l'avantage de l'utilisateur.
8. **Un point peut rester toutes les cinq minutes dans un rattrapage long.** L'app remet l'arriéré au moteur par blocs de 300 s au plus (`src/catchup.ts`, identique à Ouï-dire). TinyASR ferme par un point la dernière phrase de l'audio qu'il reçoit ; si la limite d'un bloc tombe en milieu de phrase, ce point reste et le bloc suivant commence par une majuscule. Non mesuré : ce que fait Ouï-dire à la même limite. Proposition : accepter. Le corriger demanderait que le rattrapage dise au moteur qu'une suite existe, donc de modifier `src/catchup.ts` et le contrat du moteur, tous deux identiques à Ouï-dire aujourd'hui.
9. **Hors connexion, l'app ne s'ouvre que si les douze fichiers sont sur l'appareil**, y compris ceux des langues qu'on n'utilise pas. C'est la règle d'Ouï-dire (tous les fichiers du modèle), appliquée à la décision prise : les 14 langues hors connexion dès l'installation. Un premier téléchargement interrompu se termine donc en ligne, dans les deux apps. Proposition : accepter ; l'autre choix est celui du point 2.
10. **Un fil de calcul qui meurt en cours de route n'est pas détecté.** Le moteur vérifie que ses fils auxiliaires démarrent, et se replie sur un seul fil sinon. Si le navigateur tuait un fil après ce démarrage, la reconnaissance en cours attendrait sans fin ; le rattrapage, lui, abandonne après deux minutes de silence du moteur et demande de fermer puis de rouvrir l'app, comme dans Ouï-dire. Ce cas n'a pas été observé et n'a pas pu être provoqué : non vérifié. Proposition : le surveiller pendant la prise d'une heure du protocole iPhone.

## Deux langues au lieu de quatorze

Décision d'Alex du 28 décembre 2026, prise après la première publication : ne télécharger que le petit modèle, pour comparer Ouï-dire Tiny à Ouï-dire, avec le français et l'anglais seuls. Ce choix remplace la décision initiale (les 14 langues hors connexion dès l'installation) et rend sans objet les points 2 et 9 ci-dessus, écrits avant lui.

- **Téléchargé** : trois fichiers, le détecteur de parole (1,9 Mo), le modèle du français (`fr-de`, 32,3 Mo) et celui de l'anglais (`en-ru-uk`, 33,4 Mo), soit 67 612 389 octets, au lieu de douze fichiers et 387 617 687 octets. Le modèle du français reconnaît aussi l'allemand, mais l'allemand n'est pas proposé.
- **Fichiers modifiés** : `app/assets/model.json` (deux langues, trois fichiers), `src/languages.ts` (deux langues), les tailles de `app/index.html`, `src/main.ts`, `app/sw.js`, `NOTICE`, `README.md`, `PRODUCT.md`, `docs/fonctionnement.md` et `docs/protocole-iphone.md`.
- **Une langue choisie avant le changement** (allemand, japonais…) et restée dans le stockage du navigateur ramène au français : `chosenLanguage` ne rend qu'une langue connue. Test : `tests/unit/langues-modele.test.ts`, qui échoue avec l'ancienne liste.
- **Tests adaptés.** Les tests des langues retirées n'ont plus d'objet : les transitions français, allemand, français et espagnol, italien, portugais de `tests/e2e/langues.spec.ts`, et les écritures sans espaces (chinois, japonais) de `tests/e2e/rattrapage-long.spec.ts`, sont retirés. Remplacés là où la garantie reste : la transition français, anglais, français (import et dictée, trois chargements, rien de retéléchargé) ; le redémarrage hors connexion sur l'anglais au lieu du japonais ; la lecture du seul fichier de la langue au changement (`tests/e2e/moteur.spec.ts`) ; l'indépendance des réglages des deux apps avec les seules langues qu'elles partagent (`tests/coexistence/coexistence.spec.ts`). Le témoin « un extrait allemand reconnu en français » est gardé : il ne demande pas l'allemand à l'app. Comptes ajustés : trois fichiers au miroir au lieu de douze, deux langues au menu au lieu de quatorze ; le fichier altéré du contrôle d'intégrité est celui de l'anglais au lieu du japonais (toujours un fichier qui ne sert pas tout de suite). Deux tests dépendaient de la taille sans le dire : la barre de progression suit le libellé à un mégaoctet près, écrit tel quel au lieu d'une précision relative qui ne laissait plus que 0,3 Mo sur 68 Mo ; la mémoire du moteur se stabilise après un tour d'échauffement (quatre tours au lieu de trois, égalité exigée sur les trois derniers), car un seul tour des deux langues ne passe plus par toutes les tailles de modèle.
- **Non repris** : les mesures de `docs/comparaison-moteurs.md` portent encore sur les 14 langues et sur 388 Mo ; elles restent valables pour le français et l'anglais, que ce changement ne touche pas. Le corpus du harnais de comparaison (`tests/comparaison/corpus.ts`) ne garde plus que les extraits des langues de `model.json`, pour les deux apps ; le harnais n'a pas été relancé après ce changement.

## Moteur (`src/engine/`)

C'est le changement voulu. Le contrat que le reste de l'app utilise ne bouge pas : `live.ts` (`LiveSession`), `types.ts`, `rpc.ts`, `ortlock.ts`, `engine_worker.ts`, `ort.ts`, `fbank.ts`, `speaker.ts` et `speakers.ts` sont identiques à l'octet à ceux d'Ouï-dire (`git diff 4899467 --stat -- src/engine/live.ts` et les autres ne rendent rien).

- `src/engine/asr.ts`, réécrit. Même classe `Transcriber`, mêmes méthodes (`load`, `transcribeChunk`, `transcribe`), mêmes types de résultat. Dedans : le chargement des douze fichiers, deux à la fois ; un seul modèle en mémoire, remplacé quand la langue change de fichier ; l'audio long reconnu par tranches de 300 s, une phrase à la fois, la main rendue entre deux phrases pour que le direct passe ; la langue reconnue vérifiée contre la langue demandée ; un moteur neuf rouvert après un arrêt du binaire ; et quatre ajustements de ce que rend TinyASR, décrits plus bas.
- `src/engine/tinyasr.ts`, nouveau. Charge le binaire WebAssembly de TinyASR, choisit sa variante (un fil ou plusieurs, avec ou sans relaxed SIMD), crée la mémoire partagée et les fils auxiliaires, et expose les appels de la bibliothèque.
- `src/engine/tinyasr_shared.ts`, nouveau. Bornes de la mémoire partagée et bloc de contrôle des fils, lus aussi par le build.
- `src/engine/tinyasr_thread.ts`, nouveau. Le fil auxiliaire. Il n'importe aucun module à l'exécution : dans WebKit, quand l'isolation vient du service worker, l'import d'un module par un worker ouvert par un autre worker est refusé. Ses constantes lui arrivent dans le message de démarrage.
- `src/engine/features.ts`, réduit à `SAMPLE_RATE`. TinyASR calcule lui-même ses caractéristiques audio. Le fichier garde son nom pour que `live.ts` et `src/audio.ts`, qui en importent cette constante, restent identiques.
- `src/engine/align.ts` et `src/engine/tokenizer.ts`, supprimés : l'alignement des mots et le tokenizer étaient propres au modèle Cohere. TinyASR rend ses mots avec leurs temps.
- `src/engine/modelstore.ts`. Le nom du stockage des modèles devient `oui-dire-tiny-modeles-v1`. Ajout de `ensureStored`, qui met un fichier sur l'appareil sans le garder en mémoire, pour les onze fichiers qui ne servent pas tout de suite. Le téléchargement, la reprise après coupure et le contrôle de taille et de sha256 sont inchangés.
- `src/engine/engine.ts` et `src/engine/host.ts`. Ajout de `state()` : le modèle chargé, la langue de la dernière reconnaissance, les fils et la mémoire. Les tests et la comparaison s'en servent ; l'app publiée ne l'affiche pas.

Quatre ajustements de ce que rend TinyASR, pour que le direct et le rattrapage d'Ouï-dire se comportent comme avant :

- **Fin de phrase d'un audio coupé** (`closeCut`). TinyASR ferme le dernier mot par « ... » ou par un point quand l'audio s'arrête. Or l'app coupe l'audio en pleine parole : relectures du texte provisoire, énoncé coupé d'office à 20 s, arrêt, limite d'une tranche de 300 s. Les points de suspension sont retirés quand l'audio finit moins de 0,75 s après le dernier mot, le point quand il finit moins de 0,48 s après (le silence au bout duquel TinyASR tient une phrase pour finie) ; le point que les modèles chinois et japonais écrivent eux-mêmes (« 。 ») suit la même règle. À la fin d'un audio remis en entier, le point reste. Le compromis : une phrase vraiment finie, suivie de moins de 0,48 s de silence avant une coupe, perd son point. La mesure est dans `docs/comparaison-moteurs.md`, section « Fin de phrase d'un audio coupé ».
- **Majuscule à la reprise.** Quand une phrase est coupée par la limite d'une tranche de 300 s ou par un changement de modèle, la suite ne reprend pas par une majuscule.
- **Mots d'une écriture sans espaces.** TinyASR rend une unité par caractère en chinois et en japonais, chacune marquée « collée à la précédente » : elles sont réunies en un mot horodaté, pour que le découpage aux pauses de 2 s n'insère pas d'espace.
- **Point de reprise** (`resumePoint`). Une reconnaissance d'audio long est fermée quand le direct change de modèle, et l'app reprend un rattrapage interrompu là où le dernier segment finissait. TinyASR annonce où il place la suite, mais ce point tombe souvent dans le mot suivant, dont l'attaque serait perdue : la reprise se fait 0,32 s plus tôt, sans remonter avant la fin du dernier mot rendu. La mesure, sur 14 langues, est dans `docs/comparaison-moteurs.md`, section « Reprise d'une reconnaissance ».

Le repli sur un seul fil n'est jamais silencieux : si les fils auxiliaires ne démarrent pas dans une page isolée, le moteur l'écrit dans la console (`console.error`) et le diagnostic affiche un fil.

À court de mémoire, le binaire s'arrête au lieu de rendre une erreur, et le navigateur ne rapporte qu'un mot (« unreachable »). Le pilote traduit cet arrêt : l'alerte de l'app, la même que dans Ouï-dire, donne pour raison « le moteur de transcription s'est arrêté (mémoire insuffisante, le plus souvent) ». L'appel pendant lequel le binaire s'est arrêté rend cette erreur. Un binaire arrêté n'est plus jamais rappelé, son état n'étant plus sûr ; à l'appel suivant, un moteur neuf est ouvert et le modèle rechargé. Un audio long que le direct avait suspendu entre deux phrases reprend alors d'où il en était.

Preuve : `tests/unit/moteur-tinyasr.test.ts` (21 tests), `tests/unit/moteur-asr.test.ts` (12 tests), `tests/e2e/moteur.spec.ts`, `tests/e2e/direct.spec.ts`, `tests/e2e/rattrapage-long.spec.ts`, `tests/e2e/langues.spec.ts`. Une passe de mutations retire ces règles une à une et vérifie qu'un test échoue à chaque fois (voir « Les tests gardent ce qu'ils vérifient »).

## Reste de l'app (`src/`, `app/`)

Hors du moteur, douze modules sur vingt-deux sont identiques à ceux d'Ouï-dire : `audio.ts`, `backup.ts`, `dom.ts`, `format.ts`, `import.ts`, `management.ts`, `player.ts`, `review.ts`, `sessions.ts`, `share.ts`, `speakers.ts`, `trace.ts`. Les autres ne changent que par ce qui suit.

Noms de stockage, un par ligne modifiée :

- `src/store.ts` : base IndexedDB `oui-dire-tiny`.
- `src/recorder.ts` : verrou `oui-dire-tiny:enregistrement`.
- `src/catchup.ts` : verrou `oui-dire-tiny:rattrapage:<séance>` ; deux commentaires, qui décrivaient le découpage du moteur d'Ouï-dire (un segment par tranche de 35 s), décrivent celui de TinyASR (un segment par phrase). Aucune ligne de code ne change.
- `src/install.ts` : clé `oui-dire-tiny:modele-pret`.
- `src/isolation.ts` : clé de session `oui-dire-tiny:isolation-reload`.
- `src/languages.ts` : clé `oui-dire-tiny:langue`, et un commentaire d'en-tête.
- `src/config.ts` : clé `oui-dire-tiny:locuteurs`, et le nom dans le message affiché quand l'app est ouverte dans le cadre d'un autre site.
- `src/main.ts` : clé `oui-dire-tiny:secours`, le nom dans le titre de page et dans le message d'installation, « 500 Mo » au lieu de « 400 Mo », et la langue choisie passée au chargement du modèle (`loadModel(…, chosenLanguage())`), pour que le fichier de cette langue soit celui qui est chargé.
- `src/diagnostic.ts` : le nom dans l'en-tête du journal d'essai.
- `src/transcription.ts` : `loadModel` reçoit la langue, et transmet au moteur le fichier de détection de parole et la table des langues lus dans `model.json`.

Page et ressources :

- `app/index.html` : le nom ; « 388 Mo » ; les crédits et la licence d'« À propos » ; et, dans la politique de sécurité de contenu, l'adresse du dépôt de modèles. Les onze autres directives sont identiques, mot pour mot : `worker-src 'self'` n'est pas ouvert à `blob:`, et `connect-src` remplace seulement `https://huggingface.co/rjwittams/cohere-transcribe-2-nano-onnx-q4/resolve/` par `https://huggingface.co/TelegramMessenger/TinyASR/resolve/`.
- `app/diagnostic.html` : la même politique, le nom dans le titre et dans le lien de retour.
- `app/manifest.webmanifest` : `name` et `short_name`.
- `app/sw.js` : le préfixe du cache de l'app (`oui-dire-tiny-app-`), et un commentaire (388 Mo). Le précache ne contient aucun fichier de modèle, comme dans Ouï-dire.
- `app/assets/model.json` : le manifeste des fichiers de TinyASR que l'app télécharge, deux modèles et le fichier de détection de parole (dépôt, révision épinglée, taille et sha256 de chacun), et, pour chaque langue de l'app, son fichier et le code que TinyASR lui donne. Le code de langue stocké dans les séances reste celui d'Ouï-dire (`zh`, jamais `zh-Hans`).
- `app/assets/tokenizer.json`, `app/assets/ctc_tokenizer.json`, `app/assets/mel_filters.bin`, supprimés : données du modèle Cohere.

Preuve : la suite de tests d'Ouï-dire passe sur Ouï-dire Tiny, scénario par scénario (`docs/comparaison-moteurs.md`, section « Parité des tests »), et les écrans des deux apps sont comparés état par état (section « Écrans » ci-dessous).

## Build, serveur et configuration

- `vendor/tinyasr/`, nouveau : le code source de TinyASR au commit `39021c5372df3d311c9968583c60331e03ab097b`, 33 fichiers, sans ses modèles. C'est ce que demande la GPL pour les binaires diffusés, et ce qui permet de tout reconstruire. Preuve : les 33 fichiers sont identiques à ceux de l'archive du commit amont.
- `scripts/build-wasm.mjs`, nouveau : compile les quatre binaires depuis `vendor/tinyasr/web/wasm`. Aucun `.wasm` n'est versionné ni repris de l'amont. Le build échoue si un binaire contient le chemin du dépôt sur le poste.
- `scripts/install-rust.mjs` et `rust-toolchain.toml`, nouveaux : la chaîne Rust (nightly datée, `rust-src`, cible `wasm32-unknown-unknown`), installée par `rustup` dans `.rust/`, propre au projet. `rustup-init` est téléchargé à une version épinglée et son sha256 contrôlé.
- `scripts/build.mjs` : appelle la compilation du moteur et copie `LICENSES/` dans le site.
- `scripts/fetch-model.mjs` : une ligne, pour créer le sous-dossier `models/` du dépôt de TinyASR.
- `scripts/serve.mjs` : le chemin servi `/oui-dire-tiny/`, et une troisième aide de test, `/__test/introuvable`, qui rend un fichier introuvable. Elle sert à jouer la panne d'un fil auxiliaire, dont le script est demandé par un worker ouvert par un autre worker : l'interception de Playwright ne la voit pas. Ce serveur n'est jamais publié.
- `scripts/ports.ts`, `playwright.config.ts`, `tests/captures/playwright.config.ts` : le chemin servi et le nom.
- `package.json` et `package-lock.json` : le nom, la licence, le script `install-rust`. Aucune dépendance npm ajoutée ni retirée. TinyASR n'a aucune dépendance Cargo.
- `.gitignore` : `*.tzf`, `*.tzf.gz`, `*.onnx`, `*.onnx.gz` (aucun fichier de modèle n'est versionné, quelle que soit sa taille) et `.rust/`. Le `Cargo.lock` de `vendor/tinyasr/` est ignoré par le `.gitignore` de l'amont : TinyASR n'ayant aucune dépendance, il ne verrouille rien.
- `.github/workflows/pages.yml` : une étape `npm run install-rust` avant le build.

**Reconstruction depuis un clone propre.** Un `git clone` du dépôt commité, auquel seule la chaîne Rust du poste est apportée : `npm ci --ignore-scripts`, `npm run check`, `npm run test:unit` (345 passés sur 345) et `npm run build` réussissent, et les quatre binaires y sont recompilés depuis `vendor/tinyasr/`. Sur le site construit dans ce clone, avec le miroir des modèles, 84 tests de navigateur passent sur 84 (moteur, dictée et langues, dans Chromium et dans WebKit). Limite : les binaires compilés dans deux dossiers différents ont la même taille et ne contiennent aucun chemin du poste, mais pas la même empreinte ; au même endroit, deux builds donnent la même version du site. La cause n'est pas établie ; hypothèse à vérifier : Cargo dérive l'identifiant d'une crate du chemin absolu de ses sources.

## Tests

Aucun test n'est supprimé ni sauté. Les fichiers de test d'Ouï-dire se répartissent ainsi.

Inchangés : dix fichiers de bout en bout sur vingt-deux (`audit-ux`, `continuite`, `import`, `isolation`, `locuteurs`, `micro-muet`, `modele-absent`, `partage`, `rattrapage`, `reprise`) et vingt fichiers unitaires sur vingt-sept.

Modifiés par la seule répercussion du nom, du chemin servi ou du préfixe de stockage, sans toucher à une assertion de comportement : `tests/e2e/csp.spec.ts` (plus l'adresse du dépôt de modèles dans la politique attendue), `tests/e2e/diagnostic.spec.ts`, `tests/e2e/ecritures-tardives.spec.ts`, `tests/e2e/espace.spec.ts`, `tests/e2e/logique.spec.ts`, `tests/e2e/main-robustesse.spec.ts`, `tests/e2e/seance.spec.ts`, `tests/e2e/installation.spec.ts` (plus le motif des fichiers de modèle interceptés), `tests/e2e/en-ligne.spec.ts` (l'adresse future, douze fichiers), `tests/unit/cache.test.ts`, `tests/unit/config.test.ts`, `tests/unit/isolation.test.ts`, `tests/unit/langues-modele.test.ts`, `tests/unit/modele-stockage.test.ts`.

Modifiés sur le fond, parce que ce qu'ils vérifiaient a changé de forme :

- `tests/e2e/dictee.spec.ts`. Le binaire WebAssembly attendu est celui de TinyASR, à plusieurs fils en page isolée et à un fil sinon (au lieu de celui d'ONNX Runtime) ; douze fichiers de modèle au lieu de six ; et le fichier altéré d'un octet est `ja.tzf.gz` au lieu d'`align.onnx`. Ce dernier point renforce le test : le fichier altéré n'est pas celui de la langue chargée, ce qui prouve que tous les fichiers sont contrôlés.
- `tests/e2e/premier-lancement.spec.ts`. 388 Mo au lieu de 308 ; les crédits attendus sont ceux de TinyASR. L'assertion sur le crédit de Cohere est remplacée par celles sur TinyASR, ses données d'entraînement et Silero VAD ; s'y ajoutent ONNX Runtime Web, FLEURS, la police, la licence et le lien vers le code source.
- `tests/e2e/hors-connexion.spec.ts`. Préfixes, et une attente ajoutée à la mise en place du test « avec réseau, une transcription ne fait aucune requête ». Le navigateur redemande `sw.js` environ deux secondes après le chargement, dans les deux apps (mesuré : 2,2 s dans Chromium pour l'une comme pour l'autre). Avec Cohere, l'app n'était prête qu'après ; avec TinyASR elle l'est avant, et cette demande tombait dans la fenêtre comptée. Le test attend donc cette demande avant de commencer à compter. Ses assertions sont inchangées.
- `tests/unit/moteur-asr.test.ts`. Trois tests étaient propres aux composants disparus : l'alignement des mots en échec, et l'absence de `tokenizer.json` et de `ctc_tokenizer.json`. Ils sont remplacés par les garanties équivalentes sur TinyASR : le texte et les temps des mots sortent des mêmes unités ; le binaire du moteur absent donne une erreur qui nomme le fichier et le statut. Les 304 autres titres de tests unitaires d'Ouï-dire sont repris tels quels (307 titres dans Ouï-dire, 304 identiques dans Ouï-dire Tiny).
- `tests/unit/wer.test.ts` et `tests/support/wer.ts`. Ajout du taux par caractère, pour le chinois et le japonais. Le taux par mot est inchangé.
- `tests/support/app.ts`. Chemins et préfixes, et des aides ajoutées pour les nouveaux tests. Le garde réseau gagne un témoin émis depuis le worker du moteur : il prouve que le garde voit aussi les requêtes d'un worker.
- `tests/captures/captures.spec.ts`. Chemins, 388 Mo, nom du stockage ; et, pour la comparaison des écrans, un dossier de sortie au choix (`CAPTURES_SORTIE`), le texte de chaque écran écrit à côté de sa capture, la page de diagnostic, l'alerte de silence (un état que la vitesse du moteur ne déplace pas) et le port (`CAPTURES_PORT`). Sans ces variables, il capture les mêmes écrans qu'avant, plus ceux-là. Les mêmes ajouts sont appliqués au harnais d'Ouï-dire, dans sa copie jetable, par `tests/comparaison/captures-oui-dire.patch`.

Nouveaux :

- `tests/unit/moteur-tinyasr.test.ts` (21 tests) et `tests/unit/nombres.test.ts` (9 tests), avec `tests/support/nombres.ts`.
- `tests/e2e/moteur.spec.ts` : binaire et fils dans les quatre cas (worker ou page, isolée ou non), plafond de mémoire trop bas, arrêt du binaire en pleine transcription puis moteur rouvert, diagnostic, témoin réseau du worker, mémoire après tous les modèles, téléchargements simultanés, fichiers lus à l'ouverture, précache, reprise d'une reconnaissance fermée par un changement de langue.
- `tests/e2e/direct.spec.ts` : texte provisoire, coupe d'office à 20 s, rien de provisoire sauvegardé comme définitif.
- `tests/e2e/rattrapage-long.spec.ts` : pauses de 2 s, silence final, reprise après cinq minutes, mots liés, écriture sans espaces, priorité au direct.
- `tests/e2e/langues.spec.ts` : les 14 langues sur parole réelle, les transitions de langue, le modèle réellement chargé.
- `tests/fixtures/audio/langues/` : treize extraits FLEURS (CC BY 4.0), 4,3 Mo, et leurs textes de référence ; identifiants et licences dans `tests/fixtures/audio/LICENCES.md`.
- `tests/coexistence/`, `tests/hebergement/`, `tests/comparaison/` : essais lancés à part, hors de `npm test`. Le premier demande une copie d'Ouï-dire, le deuxième le réseau ; le troisième mesure (corpus, moteurs, mémoire, écrans, bilan) et produit les chiffres de `docs/comparaison-moteurs.md`.

### Les tests gardent ce qu'ils vérifient

Vingt-trois règles du moteur ont été retirées une à une, chacune devant faire échouer un test nommé d'avance. Vingt sont attrapées par les tests unitaires. Pour la vingt et unième (la main rendue entre deux phrases d'un audio long), aucun test unitaire n'échouait : un test a été ajouté, qui passe sur le code intact et échoue sans cette ligne. Les deux dernières (ne lire en mémoire que les fichiers qui servent) relèvent du test de navigateur de `moteur.spec.ts`, qui échoue quand on retire l'une ou l'autre.

Douze autres mutations portent sur les règles ajoutées après une relecture indépendante du moteur : neuf sur le point de reprise (reprise à la coupe, à la fin du dernier mot, avant cette fin ; l'exception du morceau d'un seul mot retirée ou élargie ; le seuil de pause abaissé ou relevé ; un autre retard que celui de la bibliothèque), une sur la réouverture du moteur après un arrêt, une sur le refus de rappeler un binaire arrêté, une sur le point chinois et japonais. Chacune fait échouer de un à neuf tests unitaires. Deux ont été rejouées dans les navigateurs, sur une app construite avec la mutation : la reprise à la coupe et l'absence de réouverture font chacune échouer leur test de bout en bout dans Chromium et dans WebKit.

Les dix noms de stockage ont subi la même épreuve : chacun, ramené au nom qu'il porte dans Ouï-dire, doit faire échouer l'essai de coexistence. Sept l'ont fait d'emblée. Trois ne l'ont pas fait : le drapeau des locuteurs, le témoin du modèle déjà chargé et la marque de rechargement d'isolation, qui ne s'écrivent que dans un état que l'essai ne jouait pas. Trois scénarios ont été ajoutés, et le serveur de l'essai a gagné un second port sans en-têtes d'isolation, comme GitHub Pages ; les trois noms font maintenant échouer l'essai dans Chromium et dans WebKit.

## Coexistence

Servies par la même origine sous deux chemins, les deux apps partagent tout le stockage du navigateur. Elles ne sont séparées que par leurs noms : base, caches, fichiers de l'OPFS, clés et verrous d'Ouï-dire Tiny commencent tous par `oui-dire-tiny`.

**Cette séparation des noms n'est pas une isolation de sécurité.** Un code servi par la même origine peut lire, modifier et effacer les données des deux apps. Elle empêche les deux apps de se gêner par accident, rien de plus. Seules deux origines distinctes les isoleraient.

Preuve : `tests/coexistence/coexistence.spec.ts` sert les deux apps sous une même origine et joue dix scénarios dans les deux sens : installation et modèles, premier lancement, drapeau des locuteurs, isolation par le service worker sur un hébergement sans en-têtes d'isolation, réglages, séances et suppression, verrous d'enregistrement et de rattrapage, diagnostic, mise à jour, effacement des modèles. Résultat : 40 scénarios passés sur 40, 20 dans Chromium et 20 dans WebKit. Pour vérifier que cet essai n'est pas aveugle, les noms de stockage d'Ouï-dire ont été remis un à un dans Ouï-dire Tiny : voir « Les tests gardent ce qu'ils vérifient » ci-dessus, et `docs/comparaison-moteurs.md`, section « Coexistence ».

## Hébergement

Les modèles viennent de Hugging Face, dépôt `TelegramMessenger/TinyASR`, à la révision épinglée `7a22af6ecb5b28aab96afb92be6b528b079a4d7d`. Ce choix est celui d'Ouï-dire, dépôt mis à part : même hôte, même téléchargement, mêmes contrôles.

Preuve : `tests/hebergement/hebergement.spec.ts` fait télécharger les vrais fichiers par le code de l'app, dans sa page, donc sous sa politique de sécurité de contenu. Résultat : 12 scénarios passés sur 12, 6 par navigateur. Le détail (redirection, lecture depuis une autre origine, fichiers reçus encore compressés, coupure et reprise, reprise refusée ou ignorée, empreinte fausse, décompression, premier lancement complet puis relance hors connexion) est dans `docs/comparaison-moteurs.md`, section « Hébergement ».

Un constat à connaître : dans Chromium, une demande de reprise reçoit le morceau demandé (réponse 206) et le téléchargement continue où il s'était arrêté. Dans le WebKit de Playwright, la même demande reçoit le fichier entier (réponse 200) et le fichier repart du début. Le code d'Ouï-dire prévoit ce cas, et le fichier arrive entier et vérifié. Ce comportement ne vient pas de cette copie : il tient au navigateur et à l'hébergeur. Sa conséquence est plus légère ici que dans Ouï-dire, dont le plus gros fichier est plusieurs fois plus lourd : au pire, un fichier de 39 Mo est à reprendre. Sur iPhone : non vérifié, étape 2 du protocole.

## Écrans

Les écrans des deux apps sont capturés par le même harnais, dans les mêmes états et avec les mêmes données, sur des ports distincts, puis comparés au texte et au pixel (`tests/comparaison/ecrans.ts`).

Résultat, sur 32 états : 15 ne diffèrent que par le nom ; 3 par le nom et la taille annoncée ; « À propos » par le nom, les crédits et la licence ; 3 vues du premier lancement par le nom, la taille et la progression du téléchargement ; les 2 vues du diagnostic par le nom et les durées mesurées ; 8 vues d'enregistrement, de fin d'enregistrement et d'import par ce que le moteur a produit au moment de la capture (texte, horloge, temps restant).

Trois différences d'état ont été examinées, toutes à code identique dans les deux apps : l'alerte de silence, que le texte plus rapide d'Ouï-dire Tiny devance (une capture prise quand l'alerte est à l'écran la montre dans les deux apps) ; le texte provisoire visible en fin d'enregistrement ; et le message du maintien de l'écran au premier lancement, qui varie d'une passe à l'autre dans le navigateur de test, pour Ouï-dire seule comprise. Détail, chiffres et limites dans `docs/comparaison-moteurs.md`, section « Écrans ».

## Documentation et licences

- `LICENSE` : le texte de la GPL version 3. L'ancien `LICENSE` (Apache-2.0) est gardé sous `LICENSES/Apache-2.0.txt`, pour le code repris d'Earshot et d'Ouï-dire.
- `NOTICE` : TinyASR (GPL-3.0-or-later), Silero VAD (MIT), les données d'entraînement que TinyASR déclare, le code repris d'Earshot (Apache-2.0), WeSpeaker (CC BY 4.0), ONNX Runtime Web (MIT), les polices, les extraits FLEURS (CC BY 4.0). Chaque licence a été relue à sa source.
- `README.md`, `AGENTS.md`, `PRODUCT.md`, `docs/fonctionnement.md`, `docs/guide.md`, `CHANGELOG.md` : décrivent TinyASR, les installations npm et Rust, et ce qu'il faut pour reconstruire.
- `docs/comparaison-moteurs.md`, son annexe `docs/comparaison-moteurs-annexe.md` (taux de chaque extrait, textes obtenus pour les extraits du dépôt), `docs/protocole-iphone.md`, `ECARTS.md` : nouveaux.

Laissés tels quels, parce qu'ils racontent l'histoire d'Ouï-dire et non l'état d'Ouï-dire Tiny : `DESIGN.md`, `GLOSSARY.md`, `docs/bilan-v1.md`, `docs/suivi.md`, `docs/goal-v1.md`, `docs/adr/`, `docs/agents/`, `docs/audit-ux/`, `docs/images/`, `docs/maquettes/`, `docs/preuves/`, `docs/protocoles/`, `docs/signalements/`, `natif/`, et les entrées de `CHANGELOG.md` antérieures au 28 décembre 2026. Leurs mesures, leurs captures et leurs liens d'issues concernent Ouï-dire et le modèle Cohere.

## Ce qui n'a pas été recopié

Les fichiers non suivis du dépôt d'Ouï-dire ne sont pas dans celui-ci : `site/`, `models/`, `test-results/`, `.claude/`, `.scratch/`. Le dépôt vient d'un `git clone`, qui ne les prend pas.

## Non vérifié

- **Sur iPhone** : tout. La parité prouvée ici est locale, dans le WebKit et le Chromium de Playwright sur un Mac. Mémoire, prise d'une heure, chauffe, batterie, interruptions et reprise sont dans `docs/protocole-iphone.md`, à mener par Alex.
- **Le site publié** : il n'existe pas. `tests/e2e/en-ligne.spec.ts` vise la future adresse et n'a pas été exécuté contre GitHub Pages.
- **Le workflow Pages sur Linux** : `npm run install-rust` et la compilation du moteur n'ont été exécutés que sur macOS.
- **La relance par l'écran après un arrêt réel du moteur** : la réouverture du moteur est prouvée par un appel direct, dans les deux navigateurs ; le bouton « Réessayer le rattrapage » n'a pas été joué après un tel arrêt.
- **La ponctuation d'Ouï-dire à la limite d'un bloc de cinq minutes** (point 8 des différences) : non mesurée, faute d'un essai long sur les deux apps.
- **Un fil de calcul tué en cours de route** (point 10) : le cas n'a été ni observé ni provoqué.
- **Le refus intermittent du maintien de l'écran dans le WebKit de test**, au premier lancement : sa cause n'est pas établie ; il a été observé deux fois sur trois passes dans Ouï-dire, aucune fois sur trois dans Ouï-dire Tiny (`docs/comparaison-moteurs.md`, section « Écrans »).
