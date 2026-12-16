# Les voix de Fourvière

**Version de développement du 16 décembre 2026** · [Retour au guide de démarrage](../../README.md)

![Catia face au théâtre, illustration du jeu](../../assets/museum/fourviere.jpg)

Un galop, un éclat de rire, une note de musique. Catia prépare une exposition consacrée aux spectacles de Lugdunum. Trois indices permettent d’associer chaque scène à son décor.

## Jouer à la maison

Sous Windows avec Node 24, ouvrir PowerShell. Le clonage dans un dossier distinct préserve le dossier de travail précédent.

```powershell
git clone --branch codex/lugdunum-musee-v1 --single-branch https://github.com/zaven69-ai/vestige.git Vestige-Lugdunum
cd Vestige-Lugdunum
npm.cmd ci
npx.cmd expo start --lan --clear
```

1. Connecter le téléphone et l’ordinateur au même Wi-Fi. Utiliser une version d’Expo Go compatible avec le SDK 58. Scanner le QR avec Appareil photo sur iPhone ou dans Expo Go sur Android.
2. Ouvrir **Parcours → Essayer sans GPS → Commencer l’essai**. Les trois énigmes, les indices et les illustrations sont intégrés dans l’application. Une mauvaise réponse fait apparaître un indice. On peut réessayer librement.
3. Après la troisième énigme, ouvrir **Voir l’exposition**. Tourner les quatre fragments du dauphin, un quart de tour à la fois. L’atelier se rejoue sans chronomètre.
4. Revenir au carnet. L’essai ne modifie ni les XP, ni la collection, ni la visite en cours. Les liens externes demandent une connexion. Le serveur Metro doit rester accessible pour charger le projet dans Expo Go.

L’essai HTML autonome fourni séparément reprend les composants de jeu avec des adaptations pour le navigateur. Il se joue hors connexion dans un navigateur qui exécute JavaScript. Le guidage, la carte, le musée persistant et les comptes se testent dans l’application.

## Jouer sur place à Lyon

Ouvrir **Parcours → Lugdunum → Commencer**, puis activer le GPS au premier plan dans Explorer. Le guidage à pied transmet le départ et la destination à Valhalla / FOSSGIS et dépend du réseau. Les repères ne garantissent ni ouverture ni accès. Vérifier les horaires, les conditions d’entrée et la signalisation. Rester dans les espaces autorisés, s’arrêter à l’écart du passage avant de regarder l’écran et ne jamais prélever d’objet. Certaines liaisons présentent des pentes ou des escaliers.

| Étape conservée | Énigme | Pièce virtuelle | XP du lieu si inédit |
| --- | --- | --- | ---: |
| Musée Lugdunum | Le galop | Dauphin des jeux | 50 |
| Grand théâtre | Le rire | Théâtre de poche | 120 |
| Odéon | La note | Rosace de l’odéon | 50 |

À l’arrivée, toucher **Résoudre**. La fiche du lieu reste accessible dans le second onglet. Après une bonne réponse, passer à l’étape suivante. Si un accès est fermé ou si le GPS reste imprécis, utiliser **Options → Passer cette étape**. Une étape passée ne donne aucun objet. Il est possible de refaire le parcours plus tard.

![Illustrations du jeu pour les trois pièces de la collection](../../assets/museum/lugdunum.jpg)

**Carnet → Mon musée** affiche les conditions d’obtention et les notices. Les trois pièces cumulées, même en plusieurs visites, donnent le badge **Mémoire de Fourvière** et ouvrent l’atelier de Catia. Les XP restent ceux des lieux. Un carnet vide peut gagner 220 XP au total. Un lieu déjà découvert conserve sa date et ses XP. On peut encore obtenir sa pièce en résolvant l’énigme sur place.

## Sources et création

Le [musée Lugdunum, notice de la mosaïque des Jeux du cirque](https://lugdunum.grandlyon.com/Oeuvre/14016-Mosaique-des-Jeux-du-cirque) distingue Lyon comme lieu de découverte et la piste représentée, qui ne peut être identifiée avec certitude. La [présentation des théâtres romains](https://lugdunum.grandlyon.com/un-musee-de-sites/theatres-romains) documente la capacité, les usages, les matériaux et les remaniements des édifices. Notices consultées le 16 décembre 2026.

L’intrigue, la silhouette de Catia dans le paysage, les trois objets illustrés et leurs raretés relèvent de la création artistique. Les deux planches ont été générées pour Vestige et compressées en JPEG. Elles ne constituent ni relevés archéologiques, ni photographies de collection, ni restitutions scientifiques. Le son de découverte est un accord original de quatre notes synthétisées. Il est coupé quand la narration a la priorité ou que l’écran devient inactif.

Les trois nouveaux textes de George dans `src/data/live/stories.json` sont des brouillons d’environ 75 mots, accessibles sous cette mention en développement. Le contrôle automatique des empreintes ne vaut pas validation historique. La durée reste à chronométrer. Toute diffusion nécessite relecture humaine, approbation et vérification des droits sur l’enregistrement. Aucun fichier vocal public n’a été ajouté.

## Conservation des données et limites

- La branche `codex/lugdunum-musee-v1` part de `codex/canuts-draft-2026-12-16` à `3c8f690`, un commit après `codex/issue-13-supabase` à `8e2ab95`. L’examen initial a couvert neuf branches, les issues #6 à #13 et les PR #1 à #5 et #14. Les identifiants et l’ordre des étapes publiées restent inchangés. Le parcours médiéval et Vienne sont conservés. Les Canuts, la Résistance, les mystères et le crime restent en préparation.
- Au départ, 165 tests réussissaient et un contrôle échouait sur les empreintes du paquet de mise à jour Windows. Le manifeste cumulatif a été régénéré depuis la base historique `2916df9`. Aucune dépendance native ni migration Supabase n’a été ajoutée.
- La visite vérifie deux relevés espacés d’au moins trois secondes, à 30 m ou moins du point d’approche, avec une précision annoncée de 25 m ou meilleure. À l’attribution, le dernier relevé doit dater de 15 secondes au plus et se trouver à 100 m ou moins du lieu. Une vitesse connue supérieure à 3 m/s, une position signalée comme fictive, une simulation, une pause ou la perte du contexte de visite bloquent la récompense. Ces garde-fous locaux ne garantissent pas la détection de toute falsification.
- Le carnet et le musée restent propres à l’installation et partagés entre les utilisateurs de cet appareil. La nouvelle table SQLite `museum_v1` ne mémorise que les identifiants de pièce et de lieu et l’horodatage. L’identifiant de lieu peut révéler une visite. L’inscription du lieu et de la pièce s’effectue dans une transaction exclusive. Les objets ne sont pas synchronisés avec Supabase. Conserver les données de l’application lors des essais de mise à jour.
- [Catia et la carte](../avatars/catia/CATIA-MAP-LUGDUNUM.md) réutilisent les sprites existants. Trois fiches permettent de faire pivoter des miniatures en huit vues précalculées, par glissement ou avec les boutons. [Les défis et grades](DEFIS-LOCAUX.md) s’appuient sur le carnet local sans bonus de vitesse ni perte de série.
- [Les favoris communautaires hors ligne](../community/FAVORIS-HORS-LIGNE.md) sont facultatifs et isolés par compte. Une ancienne reprise de parcours distant sans propriétaire identifiable reste conservée, sans relance automatique. Le fond de carte et le routage peuvent demander Internet.

## Vérification de cet incrément

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run live:validate
npx.cmd expo export --platform all --max-workers 3
```

Les changements de fichiers distribués exigent de relancer `node scripts/windows/build-social-manifest.cjs` avant les tests. La génération prend aussi les fichiers non suivis. Vérifier au préalable le contenu de `git status` et exclure tout fichier privé.

| Contrôle | Résultat et portée |
| --- | --- |
| Suite Node 24 | 196 tests réussis, dont réouverture SQLite, reprise, refus GPS, annulation et doublons |
| TypeScript et lint Expo | Aucune erreur |
| Catalogue Live | 6 scripts, aucun enregistrement approuvé |
| Export Expo | Deux bundles Hermes, iOS et Android. Aucune signature, installation ou publication |
| Navigation et communauté | 15 contrôles de guidage et 17 contrôles communautaires sous Chromium, avec substituts pour les services natifs et distants |
| Essai HTML | Parcours et atelier rejoués hors ligne sous Chromium en 320 × 568, 390 × 844 et 440 × 956 |

Pour les scénarios d’intégration, Playwright et Chromium doivent être accessibles à Node. Définir `CHROMIUM_PATH` si nécessaire, puis exécuter `node scripts/developer/check-simulation-browser.cjs` et `node scripts/community/check-community-browser.cjs`. Le premier contrôle les réponses dans le composant de l’énigme, les trois arrivées avec positions injectées, le nombre de déclenchements du son, le badge, les XP et le double appui. Le second contrôle notamment le changement d’identité, la reprise et le retrait des favoris. Le contrôle des dépendances Expo a utilisé le catalogue embarqué après un délai d’attente du service en ligne.

## Avant une diffusion

1. Sur iPhone et Android de test, vérifier le refus GPS, la précision réelle aux trois repères, la fermeture éventuelle d’un accès et la reprise après interruption. Ne pas déplacer un repère publié sans versionner le parcours. Comparer les compteurs avant et après une seconde visite.
2. Sur un téléphone de milieu de gamme, mesurer la fluidité de la carte, l’usage de la batterie et les transitions de Catia. Contrôler VoiceOver ou TalkBack, les grands caractères, la réduction des animations, le mode silencieux, un appel et le retour d’arrière-plan.
3. Sur un backend de développement, [tester deux comptes confirmés](../community/SUPABASE-ISSUE-13.md), une perte de réseau, un changement de compte, puis le retrait de la copie. Ne lancer aucune migration de production. Les fonctions sociales plus larges, la synchronisation du musée et les tenues de Catia restent à développer.
