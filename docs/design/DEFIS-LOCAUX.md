# Défis et grades locaux

L’onglet **Défis** lit le carnet SQLite existant. Il fonctionne hors connexion et n’enregistre aucune donnée supplémentaire. Seule la première découverte enregistrée d’un identifiant du catalogue compte. Le calcul ignore les doublons, les dates invalides ou futures et les identifiants absents du catalogue. Le GPS de démonstration et la lecture de George ne fournissent aucune donnée à ce module.

## Règles de jeu

- L’objectif du jour est de découvrir un lieu. Deux lieux distincts dans la semaine suffisent pour le défi hebdomadaire, même s’ils ont été découverts le même jour. Les objectifs s’adaptent s’il reste moins de lieux à découvrir.
- La journée change à minuit, la semaine le lundi à minuit, dans le fuseau du téléphone. Un changement de fuseau peut donc déplacer une découverte d’une période à l’autre. L’écran recalcule ses limites au retour dans l’onglet et au premier plan. Une seule échéance locale déclenche le passage à minuit lorsque l’onglet reste ouvert.
- Les objectifs sont facultatifs. Aucune série à maintenir, aucun bonus d’XP et aucune perte de progression à la fin de la période.
- Les grades s’obtiennent à 1, 4, 10 et 20 découvertes dans chaque ville. Seuls les paliers atteignables avec le catalogue local sont proposés. Lyon et Vienne sont visibles dès le départ. Les autres communes apparaissent avec leur première découverte. Les grades indiquent une activité de jeu et ne certifient aucune expertise.
- Les périodes affichées reprennent les libellés historiques du catalogue. Les mentions « Époque à vérifier » et « Période non précisée » restent hors du décompte. Les succès permanents existants sont conservés.
- Les calculs dépendent de l’horloge et du carnet de cet appareil. Ils n’ont aucun effet sur les comptes en ligne ou les classements.

## Contrôle local

Depuis la racine du dépôt avec Node 24, après installation des dépendances, dans PowerShell ou un terminal compatible.

```powershell
node --experimental-strip-types --test tests/challenges.test.ts
npm run typecheck
npm run lint
```

Sur téléphone, ouvrir Défis avant et après une découverte autorisée, vérifier le changement de grade, quitter puis rouvrir l’application hors ligne. Contrôler ensuite le retour depuis l’arrière-plan, les grands caractères et la lecture des barres de progression. En mode simulation, vérifier que les nouveaux déplacements ne modifient ni les compteurs réels ni les XP. Ces contrôles sur téléphone restent à effectuer.
