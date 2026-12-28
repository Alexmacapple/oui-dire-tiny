# AGENTS.md : Ouï-dire Tiny

Consignes pour tout agent (Claude Code, Codex…) qui travaille dans ce dépôt. Répondre et documenter en français, avec accents ; le code et les identifiants restent en anglais.

## Le projet

Ouï-dire Tiny est une web app installable sur téléphone, à ajouter à l'écran d'accueil. Elle transcrit la parole en texte directement sur l'appareil, sans serveur et hors connexion après la première ouverture.

C'est une copie d'[Ouï-dire](https://github.com/Alexmacapple/oui-dire), prise au commit `4899467`, où seul le moteur de transcription change : TinyASR, compilé en WebAssembly, remplace Cohere Transcribe 2 Nano. Elle sert à comparer les deux moteurs à usage égal. Deux règles en découlent :

- hors de `src/engine/`, ne modifier que ce que le changement de moteur impose, et justifier chaque fichier dans [`ECARTS.md`](ECARTS.md) ;
- aucune fonction d'Ouï-dire retirée, masquée ou dégradée ; aucun test supprimé, sauté ni affaibli.

- **Cas directeur** : enregistrer une réunion longue, téléphone posé sur la table, écran allumé.
- **Autres usages** : dictée courte, import d'un fichier audio ou vidéo.
- **Appareil de référence** — iPhone 12 Pro Max, Safari et app installée. Les essais Android de la web app ont été réalisés sur émulateur.

## État

- Ouï-dire Tiny n'est pas publiée et n'a pas de dépôt distant : la création du dépôt GitHub et la mise en ligne reviennent à Alex. Les points suivants, les issues et les essais sur téléphone sont ceux d'Ouï-dire ; aucun n'a été refait avec TinyASR sur un appareil ([protocole](docs/protocole-iphone.md)).
- La première version d'Ouï-dire a été livrée le 10 décembre 2026. Voir le [bilan initial](docs/bilan-v1.md) et le [journal des changements](CHANGELOG.md).
- Le [suivi des issues et des essais](docs/suivi.md) recense 23 issues fermées et 5 ouvertes au 13 décembre 2026. Vérifier les états dans GitHub avant de les modifier.
- Trois tickets `ready-for-human` sont réservés aux essais humains. Ne pas traiter [#15](https://github.com/Alexmacapple/oui-dire/issues/15) (réunion d’une heure), [#16](https://github.com/Alexmacapple/oui-dire/issues/16) (locuteurs) et [#18](https://github.com/Alexmacapple/oui-dire/issues/18) (installation guidée).
- Les deux autres tickets ouverts portent sur la [qualification du direct en arrière-plan](https://github.com/Alexmacapple/oui-dire/issues/20) et le [rechargement de l’app installée par Chrome](https://github.com/Alexmacapple/oui-dire/issues/28). Distinguer capture du micro, copie de secours et texte sauvegardé avant le retour. Voir le [protocole](docs/protocoles/arriere-plan-telephone.md).
- **Fonctionnement technique** (code, stockage, tests, paramètres de développement) : [`docs/fonctionnement.md`](docs/fonctionnement.md). Le `README.md` s'adresse aux utilisateurs.

## Base technique

- **Moteur** : [TinyASR](https://github.com/dkaraush/tinyasr) (Telegram, GPL-3.0-or-later), compilé en WebAssembly.
  - Son code source est intégré sans modification dans `vendor/tinyasr/`, au commit `39021c5372df3d311c9968583c60331e03ab097b`, sans ses modèles ni ses binaires. Le build le compile (`scripts/build-wasm.mjs`) : aucun `.wasm` n'est versionné ni repris de l'amont. C'est ce qu'exige la GPL pour les binaires diffusés, et ce qui permet au workflow Pages de tout reconstruire.
  - La chaîne Rust (nightly datée, `rust-src`, cible `wasm32-unknown-unknown`) est déclarée dans `rust-toolchain.toml` et s'installe par `npm run install-rust`, avec `rustup`, dans `.rust/`. Aucune commande Homebrew.
  - L'app pilote TinyASR par `src/engine/tinyasr.ts` (binaire, mémoire, fils) et `src/engine/asr.ts` (modèles, langues, mise en forme du texte). Le reste de `src/engine/` (direct, stockage du modèle, appels entre la page et le worker, locuteurs) vient d'Earshot (Robert Wittams, Apache-2.0), dépôt [`rjwittams/earshot`](https://github.com/rjwittams/earshot) au commit `1fae56383b5d5eb9ac553cd78278004aaefd6445`.
  - Le dossier `.claude/` d'un dépôt tiers s'inspecte en mode zero-trust ; n'en reprendre aucun réglage ni hook.
  - Conserver les licences et les attributions : `NOTICE` et l'écran « À propos ». Le modèle WeSpeaker des étiquettes de locuteurs est sous CC BY 4.0 : afficher son attribution.
- **Moteur CPU (WebAssembly) imposé, sans WebGPU.** Un fil sans isolation cross-origin, plusieurs avec ; le moteur dit en console quand il retombe sur un fil, et le diagnostic affiche les fils qui calculent vraiment. Les fils auxiliaires sont un fichier du site (`tinyasr_thread.js`) : la politique de sécurité n'ouvre pas `worker-src` à `blob:`. ONNX Runtime Web (variante WebAssembly seule, servie depuis le site, jamais depuis un CDN) n'exécute plus que le modèle WeSpeaker.
- **Modèles** : trois fichiers téléchargés depuis Hugging Face (`TelegramMessenger/TinyASR`, révision `7a22af6ecb5b28aab96afb92be6b528b079a4d7d`), 67 612 389 octets (68 Mo) : les modèles du français (`fr-de`) et de l'anglais (`en-ru-uk`), seules langues proposées (décision d'Alex du 28 décembre 2026, voir `ECARTS.md`), et le détecteur de parole Silero. Chacun est contrôlé en taille et en sha256 contre `app/assets/model.json`, et reste compressé sur l'appareil ; un seul modèle est chargé à la fois. Ne jamais versionner un fichier de modèle (`.tzf`, `.onnx`, `.gz`), même sous 100 Mo.
- **Hébergement** : GitHub Pages, publié par un workflow GitHub Actions qui construit le TypeScript à chaque push sur `main`. Aucun fichier compilé n'est versionné.
  - L'isolation cross-origin (COOP et COEP) est une **optimisation** : elle permet plusieurs fils. L'app doit fonctionner aussi sans elle, à un seul fil.
  - GitHub Pages n'envoie pas ces en-têtes : un service worker les ajoute, à la manière de `coi-serviceworker`, avec `require-corp`. Safari ne reconnaît pas `credentialless`.

## Décisions de périmètre (première version)

1. Enregistrement dans l'app, écran maintenu allumé (Screen Wake Lock). Le verrouillage, le changement d'app et les appels ne sont pas contournés.
2. Sauvegarde toutes les 5 secondes, par tranches indépendantes. Après une coupure, l'arriéré non transcrit est rattrapé, puis on reprend l'enregistrement dans la même séance. Seule une séance interrompue se reprend ; aucune suppression pendant un enregistrement ; un seul contexte enregistre à la fois (Web Locks). Les séances stockées portent une version de schéma et migrent sans perte.
3. Étiquettes de locuteurs en option, désactivées par défaut. Le code est livré masqué derrière un drapeau, et activé seulement après une mesure sur l'iPhone de référence (ticket humain).
4. Sortie : copier le texte et le partager par la feuille de partage du système. Pas d'export de fichier, pas de compte rendu automatique.
5. Conservation : le texte est toujours gardé ; l'audio l'est jusqu'à suppression manuelle, avec l'espace occupé affiché. En fin de réunion, rappeler de partager le texte.
6. 100 % téléphone : aucun appel réseau autre que le téléchargement du modèle et des ressources. L'audio et le texte ne quittent jamais l'appareil.
7. Hors périmètre de la première version : bascule vers un serveur Mac (prévue en deuxième version), exports Markdown, Word ou SRT, contournement du multitâche iOS.

## Interface

- Concevoir et construire l'interface avec le skill `impeccable` : style propre et sobre, pensé pour un téléphone posé en réunion, grand bouton d'enregistrement. Pas de DSFR.
- Auditer l'interface rendue avec le skill `ux-checklist` et sa liste `references/anti-patterns-ux.md`, sur des captures réelles. Ce skill audite, il ne conçoit pas.
- Interface en français, langue de transcription réglée sur le français par défaut.

## Tests

- Playwright, en local sur le Mac, dans WebKit (proche de Safari) et Chromium (proche d'Android), par une commande unique (`npm test`) documentée dans le README et dans `docs/fonctionnement.md`.
- Le workflow Pages (`.github/workflows/pages.yml`) lance la vérification des types et les tests unitaires avant chaque publication ; les tests de bout en bout ne tournent qu'en local.
- Serveur de test qui sert l'app avec et sans en-têtes COOP et COEP.
- Modèle servi depuis un miroir local ; un seul test de fumée vise le site en ligne.
- Micro remplacé par des fichiers audio de référence (technique du faux micro d'Earshot) ; taux d'erreur sur les mots (WER) inférieur ou égal à 15 % pour le français. Chacune des deux langues est vérifiée sur un extrait de parole réelle (`tests/e2e/langues.spec.ts`).
- La définition de « terminé » de la première version est dans la spec, issue #1.

## Commentaires dans le code

Ne pas ajouter d'historique, d'audit, de relecture ni de numéro de ticket dans les commentaires : les mettre dans le commit ou l'issue. Ne supprimer aucune explication existante sans l'avoir d'abord déplacée dans la documentation.

## Preuves exigées

- Ne déclarer une fonction faite qu'avec sa preuve : test automatisé qui passe, ou mesure sur téléphone réel nommée (appareil, version d'iOS, durée, résultat).
- Un test sur Mac ou dans un simulateur ne prouve pas le comportement sur iPhone. Les tickets qui dépendent de l'appareil portent l'étiquette `ready-for-human`.
- À mesurer sur l'iPhone de référence avant toute promesse : vitesse de transcription, tenue sur une heure, chauffe et batterie, Screen Wake Lock, isolation cross-origin (`crossOriginIsolated`) et nombre de cœurs.

## Git

- Aucun remote pour l'instant : le dépôt prévu, `git@github.com:Alexmacapple/oui-dire-tiny.git`, est à créer par Alex. SSH uniquement ; tester `ssh -o BatchMode=yes -T git@github.com` avant tout push.
- Ouï-dire (`git-hors-workflow/oui-dire`) se lit, et ne se modifie pas depuis ce dépôt.
- Commits en français, forme nominale, première ligne de 50 caractères au plus. Aucune ligne d'attribution d'agent.

## Agent skills

### Issue tracker

Les issues citées dans ce dépôt sont celles de `Alexmacapple/oui-dire` (CLI `gh`, voir `docs/agents/issue-tracker.md`) : les lire, ne pas y écrire pour Ouï-dire Tiny. Ouï-dire Tiny aura les siennes quand son dépôt existera.

### Triage labels

Les cinq étiquettes canoniques (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). Voir `docs/agents/triage-labels.md`.

### Domain docs

Un seul contexte : `GLOSSARY.md` à la racine et les décisions dans `docs/adr/`. Voir `docs/agents/domain.md`.

### Chaîne de travail

`cuisine-moi` (décisions), `to-spec` (spec), `to-tickets` (tickets), `implement-spec` (code), avec `impeccable` pour l'interface et `ux-checklist` pour l'audit.

Ces skills sont ceux de l'espace de travail `~/Claude` : lancer l'agent depuis `~/Claude` pour y avoir accès. À défaut, lire directement leur `SKILL.md` dans `~/Claude/.claude/skills/<nom>/`.
