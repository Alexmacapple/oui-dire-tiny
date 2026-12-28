# Ouï-dire Tiny

Repartir d'une réunion avec le texte de ce qui s'est dit, sans prendre de notes, et sans confier sa voix ni ses propos à un service en ligne.

Ouï-dire Tiny est une copie d'[Ouï-dire](https://github.com/Alexmacapple/oui-dire) où seul le moteur de transcription change : [TinyASR](https://github.com/dkaraush/tinyasr), compilé en WebAssembly, remplace Cohere Transcribe 2 Nano. Mêmes écrans, mêmes fonctions, mêmes garanties de confidentialité : elle sert à comparer les deux moteurs côte à côte, à usage égal.

- [`ECARTS.md`](ECARTS.md) : chaque fichier qui diffère d'Ouï-dire, et pourquoi.
- [`docs/comparaison-moteurs.md`](docs/comparaison-moteurs.md) : la comparaison mesurée des deux apps.
- [`docs/protocole-iphone.md`](docs/protocole-iphone.md) : le protocole comparatif à exécuter sur iPhone.

**[Guide d'utilisation](docs/guide.md)** · [Journal des changements](CHANGELOG.md) · Site : non publié ; adresse prévue <https://alexmacapple.github.io/oui-dire-tiny/>

<p>
  <img src="docs/images/enregistrement-en-cours.png" width="240" alt="Écran d’enregistrement avec le bandeau rouge « Enregistrement en cours », le minuteur, le texte transcrit et le bouton « Arrêter ».">
  <img src="docs/images/seance-terminee.png" width="240" alt="Écran d'une séance terminée : date, début, durée et langue, boutons « Partager le texte » et « Copier », lecteur audio et texte de la réunion.">
</p>

## Pourquoi

Prendre des notes en réunion, c'est écouter à moitié. Les services de transcription envoient l'audio sur leurs serveurs : la voix des participants et le contenu des échanges partent ailleurs.

Ouï-dire Tiny transcrit la parole directement sur le téléphone, dans le navigateur.

- **Tout reste sur le téléphone** : l'audio et le texte ne quittent jamais l'appareil, sauf le texte que vous partagez.
- **Hors connexion**, en français et en anglais, après un premier téléchargement de 68 Mo.
- **Aucun compte**, aucun serveur, aucune télémétrie.

Pour qui assiste à des réunions et veut en garder le texte, avec un iPhone posé sur la table. La première version a été conçue pour l'usage d'Alex, sur un iPhone 12 Pro Max.

Ce que ça fait : enregistrer une réunion, dicter, importer un fichier audio ou vidéo, copier ou partager le texte, réécouter l'audio, reprendre après une coupure. Le mode d'emploi est dans le [guide](docs/guide.md).

## Installer

Ouvrir l'adresse sur le téléphone : l'app montre d'abord comment l'ajouter à l'écran d'accueil, avant tout téléchargement.

- **iPhone** : ouvrir le site dans Safari, Partager, « Sur l'écran d'accueil », Ajouter.
- **Android** : ouvrir le site dans Chrome, toucher « Installer Ouï-dire Tiny », ou menu ⋮, « Installer l'application ». Non testé sur un vrai téléphone ([#18](https://github.com/Alexmacapple/oui-dire/issues/18)).

Ouvrir ensuite l’app depuis son icône, en Wi-Fi pour le premier téléchargement (68 Mo). Si le modèle est effacé, il faudra le télécharger à nouveau. Sur iPhone, l’app installée et Safari conservent leurs séances séparément.

**Si vous devez changer d’app sur iPhone**, testez d’abord la [copie de secours dans Safari](docs/guide.md#changer-dapp-sur-iphone). Elle peut conserver la parole si le traitement en direct se fige. Pour une réunion importante, gardez Ouï-dire Tiny au premier plan.

**Sur Android**, essayez l’écran partagé si vous devez consulter une autre application. Gardez Chrome visible. Quand Android rend le micro muet, le direct et la copie peuvent tous les deux perdre la parole.

Pour terminer la prise, touchez **Arrêter**, puis **Oui, arrêter**. Le bouton **Continuer** permet de poursuivre la séance sans coupure.

Après l’arrêt, utilisez **Passages à vérifier** pour écouter les moments signalés sur chaque piste disponible. [Comment vérifier une prise](docs/guide.md#vérifier-une-prise).

## État et limites

Ouï-dire Tiny n'est pas publiée : la création du dépôt et la mise en ligne reviennent à Alex. La parité avec Ouï-dire est établie sur poste de développement, dans WebKit et Chromium ; sur iPhone, elle reste à constater avec [`docs/protocole-iphone.md`](docs/protocole-iphone.md).

Les constats ci-dessous sont ceux d'Ouï-dire, dont le [suivi des essais et des issues](docs/suivi.md) et le [bilan de la première version](docs/bilan-v1.md) sont repris tels quels. Aucun n'a été refait avec TinyASR sur un téléphone.

- **iPhone.** Après plusieurs changements d’app, la prise de cinq minutes a été retrouvée après rattrapage. Lors d’un autre essai, les paroles absentes du texte original étaient audibles sur la copie de secours. La transcription pendant l’absence reste à vérifier ([#20](https://github.com/Alexmacapple/oui-dire/issues/20)).
- **Réunions longues.** Les relevés sur une heure restent à compléter ([#15](https://github.com/Alexmacapple/oui-dire/issues/15)). L’identification des locuteurs reste masquée en attendant les mesures sur iPhone ([#16](https://github.com/Alexmacapple/oui-dire/issues/16)).
- **Android.** Sur émulateur, l’économiseur d’énergie a interrompu une prise dans l’app installée ([#28](https://github.com/Alexmacapple/oui-dire/issues/28)). L’installation guidée reste à vérifier sur les deux plateformes ([#18](https://github.com/Alexmacapple/oui-dire/issues/18)).
- **Confidentialité** : le site est publié sous `alexmacapple.github.io`, adresse partagée avec d'autres sites du même compte, qui pourraient lire les données d'Ouï-dire Tiny dans le navigateur. Ouï-dire et Ouï-dire Tiny, servies par cette même adresse, rangent leurs données sous des noms distincts ; ce n'est pas une isolation de sécurité. Une adresse dédiée est prévue.

## Pour contribuer ou tester

Fonctionnement technique, code et tests : [`docs/fonctionnement.md`](docs/fonctionnement.md). Consignes pour les agents : [`AGENTS.md`](AGENTS.md). Prérequis : Node.js 26, et environ 1 Go libre pour la chaîne Rust et ses compilations (954 Mo mesurés sur macOS).

```bash
npm ci --ignore-scripts
npm run install-rust    # chaîne Rust du projet, dans .rust/ : rien n'est installé ailleurs
npx playwright install chromium webkit
npm test                # suite complète, en local
npm run test:en-ligne   # test de fumée contre le site publié
```

Le build compile TinyASR en WebAssembly depuis son code source, intégré dans `vendor/tinyasr/` au commit `39021c5` : aucun binaire n'est versionné ni repris de l'amont. La chaîne Rust (nightly datée, `rust-src`, cible `wasm32-unknown-unknown`) est déclarée dans `rust-toolchain.toml` et s'installe par `rustup` dans `.rust/`. Les modèles ne sont pas dans le dépôt : `npm run fetch-model` en fait un miroir local pour les tests, contrôlé par taille et par empreinte.

## Licences et crédits

Ouï-dire Tiny est sous licence GPL-3.0-or-later (`LICENSE`), celle de TinyASR, dont le site diffuse les binaires. Le détail des reprises et des attributions est dans `NOTICE` : TinyASR et ses modèles (Telegram, GPL-3.0-or-later), Silero VAD (MIT), Earshot (Robert Wittams, Apache-2.0, `LICENSES/Apache-2.0.txt`), WeSpeaker (CC BY 4.0), ONNX Runtime Web (Microsoft, MIT), la police Barlow Condensed (OFL 1.1), et les extraits FLEURS (Google, CC BY 4.0) des tests.

Idée de départ : [l'article de Simon Willison du 7 décembre 2026](https://simonwillison.net/2026/Dec/7/transcribe-2/).
