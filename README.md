# VESTIGE

Application mobile de découverte historique de Lyon et Vienne, avec carte, fiches sourcées, parcours et progression locale. Projet Expo SDK 58, React Native, TypeScript et Expo Router.

## Jouer à Lugdunum sur la branche de développement

**Les voix de Fourvière** ajoute trois énigmes originales, trois pièces virtuelles, un musée et un atelier de mosaïque au parcours lyonnais. Dans **Parcours**, toucher **Essayer sans GPS** à la maison ou **Commencer** à Fourvière. Seule la visite sur place permet de remplir le musée dans **Carnet**. [Guide de jeu, sources et protocole de test](docs/design/LUGDUNUM-MUSEE-V1.md).

Utiliser Node 24 et Expo Go compatible SDK 58. Pour préserver un dossier existant, récupérer la branche dans un nouveau dossier. Sous Windows, ouvrir PowerShell et lancer les commandes suivantes.

```powershell
git clone --branch codex/lugdunum-musee-v1 --single-branch https://github.com/zaven69-ai/vestige.git Vestige-Lugdunum
cd Vestige-Lugdunum
npm.cmd ci
npx.cmd expo start --lan --clear
```

Connecter le téléphone au même réseau Wi-Fi. Scanner le QR avec Appareil photo sur iPhone ou avec Expo Go sur Android. Si ce réseau bloque la connexion, la commande `npm.cmd run start:tunnel` peut demander une connexion à Expo. Autre possibilité, extraire le [ZIP de développement](https://github.com/zaven69-ai/vestige/archive/refs/heads/codex/lugdunum-musee-v1.zip) et commencer à la commande `npm.cmd ci` dans le dossier contenant `package.json`.

Aucune configuration Supabase n’est nécessaire pour jouer en local. Pour les essais des fonctions distantes, utiliser uniquement les paramètres publics d’un projet de test dans `.env.local` selon `.env.example`. Redémarrer Metro après un changement de configuration. Ne jamais coller une clé serveur dans l’application.

La branche isolée reprend `codex/issue-13-supabase` ([PR #14](https://github.com/zaven69-ai/vestige/pull/14)) et le brouillon des Canuts. Les étapes déjà publiées, Vienne et les règles de validation de George sont conservées.

## Fonctionnement disponible sur la branche

- Explorer accueille la carte native, les fiches, les marqueurs, les miniatures et le guidage piéton Valhalla. La géolocalisation fonctionne au premier plan avec permission explicite. Le calcul d'itinéraire nécessite Internet.
- Les découvertes réelles exigent un GPS récent et précis à proximité du lieu. Le carnet SQLite conserve les découvertes et XP, avec migration du journal précédent et protection contre les doublons.
- Le mode développeur propose joystick, téléportation et marche accélérée. La simulation reste séparée du GPS et des récompenses réelles. [Guide de simulation](docs/developer/LOCATION-SIMULATION-V1.md).
- Le catalogue réunit les huit fiches initiales, 27 fiches patrimoniales supplémentaires et 791 candidats OSM avant dédoublonnage. Les imports restent non vérifiés. Les sources et le statut éditorial sont indépendants de la découverte par le joueur.
- Lyon propose six thèmes, dont deux parcours documentés avec trois étapes chacun. Quatre thèmes sont en préparation. [Aventures lyonnaises](docs/design/LYON-AVENTURES-V1.md).
- Vienne antique propose trois étapes et trois scripts brouillons. Le catalogue public conserve zéro enregistrement approuvé. Les démonstrations privées George/Georges sont distinctes. [Pilote Vienne](docs/live/VIENNE-ANTIQUE-MVP-DELIVERY.md).
- La communauté locale permet créations, brouillons, favoris, signalements et partage/import par code. Le fil en ligne ajoute inscription, connexion, profils, publications, parcours et favoris distants. [Guide communauté](docs/design/COMMUNITY-MVP-V1.md), puis [configuration et tests Supabase](docs/community/SUPABASE-ISSUE-13.md).
- Catia est affichée sur la carte à partir de sprites. La prévisualisation GLB se teste séparément dans Profil. [Correctif de prévisualisation 3D](docs/expo-go/CATIA_IPHONE_FIX.md).

## Vérification

```powershell
npm run typecheck
npm run lint
npm test
npm run live:validate
```

Les tests automatisés contrôlent notamment GPS, carnet, migration, XP, parcours, audio, partage local et rendu des composants avec services natifs substitués. Les contrôles SQL et les résultats distants du 4 décembre 2026 sont détaillés dans le [guide Supabase](docs/community/SUPABASE-ISSUE-13.md).

## Validation restante

L'affichage MapKit, les marqueurs individuels, le GPS en promenade, les interruptions audio, les permissions et la fluidité demandent un essai physique Expo Go sur iPhone. Pour chaque résultat, conserver le commit récupéré, le modèle, la version iOS et la version Expo Go. Les étapes sont décrites dans le [protocole POI iPhone](docs/design/POI-INDIVIDUAL-IOS-V24.md).

Le partage distant attend une connexion Auth avec deux comptes confirmés et un essai de parcours entre deux iPhone. Les contrôles SQL avec deux identités ne vérifient pas les e-mails ni les sessions GoTrue. La récupération du mot de passe, les uploads photo distants et l'administration de modération restent à développer. Les photos et sources des créations locales restent locales lors de leur copie dans le fil distant.

Les scripts historiques et droits audio doivent être approuvés avant diffusion. Les accès, horaires, pentes et parcours doivent être contrôlés sur place. L'atlas hors ligne embarqué couvre un pilote autour de Vienne. Les fonds natifs hors pilote et les liens externes dépendent du réseau et de leur fournisseur.

L'icône et le splash système se vérifient dans une build native. Les guides V2/V3 et avatars décrivent des étapes historiques du projet et peuvent mentionner leur ancien état de publication. Les présents état et branche de récupération constituent la référence courante.
