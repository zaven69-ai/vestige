# VESTIGE

Application mobile de découverte historique de Lyon et Vienne, avec carte, fiches sourcées, parcours et progression locale. Projet Expo SDK 58, React Native, TypeScript et Expo Router.

## Version à récupérer

Le développement cumulatif, les comptes et le partage en ligne sont sur `codex/issue-13-supabase`, dans la [PR #14](https://github.com/zaven69-ai/vestige/pull/14). La branche `main` contient encore le README initial. Les PR précédentes restent ouvertes.

```powershell
git fetch origin
git switch codex/issue-13-supabase
git pull --ff-only origin codex/issue-13-supabase
npm ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
notepad .env.local
npm run start:tunnel
```

Utiliser Node 24 et Expo Go compatible SDK 58. Renseigner la clé publique Publishable dans `.env.local` depuis les paramètres API du projet Supabase existant. Ce fichier est ignoré par Git. Redémarrer Metro après un changement de configuration. Le tunnel Expo peut demander `npx expo login`. Sur le même réseau, `npx expo start --lan --clear` est aussi disponible.

Pour une première récupération sans Git, télécharger le [ZIP de la branche complète](https://github.com/zaven69-ai/vestige/archive/refs/heads/codex/issue-13-supabase.zip), puis exécuter les commandes à partir de `npm ci` dans le dossier contenant `package.json`. Pour mettre à jour un dossier ZIP existant, consulter la procédure cumulative dans les guides. Conserver les données de l'application pour vérifier la migration du carnet.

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
