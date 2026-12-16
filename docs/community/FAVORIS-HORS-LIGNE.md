# Emporter un parcours communautaire

## Utilisation

Dans **Communauté → Communauté en ligne**, avec une session active, choisissez un parcours publié puis **Enregistrer le parcours**. Le filtre **Mes favoris en ligne** retrouve les parcours enregistrés. Touchez ensuite **Télécharger les étapes**. Cet enregistrement supplémentaire est volontaire.

La section **Mes étapes hors ligne** liste les lieux dans l’ordre choisi par l’auteur. **Explorer ces étapes** ouvre le guidage habituel. La liste se lit depuis le catalogue de l’appareil, même après un redémarrage si la session du même compte est restaurée. Un fond de carte à jour et le calcul du trajet piéton peuvent nécessiter le réseau. La présence GPS réelle reste requise. L’origine communautaire est indiquée et George ne lit aucun récit communautaire.

**Retirer la copie hors ligne** garde le favori en ligne. Sur cet appareil, retirer le favori dans le fil retire également sa copie. Une actualisation réussie écarte les itinéraires absents ou dont les étapes ne correspondent plus au catalogue en ligne reçu. En mode déconnecté, ces changements peuvent ne pas être connus avant la prochaine actualisation. Un échec de requête ne vide pas la liste. Une copie corrompue peut être réinitialisée après confirmation, sans effacer le carnet ni les favoris en ligne.

## Données et reprise

- Le stockage local AsyncStorage est non chiffré. La clé `@vestige/offline-routes-v1/<compte>` est propre au compte. Le contenu est limité à 50 identifiants de parcours accompagnés chacun de 2 à 20 identifiants de lieux publics distincts du catalogue. Le titre hors ligne est reconstitué à partir du premier et du dernier lieu. Ni texte libre, ni profil, ni photo, ni position GPS ne sont téléchargés avec la copie.
- Les copies sont masquées à la déconnexion et au changement de compte. Elles restent sur l’appareil pour la reconnexion du même compte. Le fil local historique reste commun à l’appareil.
- Les nouvelles reprises en ligne utilisent la clé locale de visite `online:<compte>:<parcours>`. Les anciennes reprises distantes au seul UUID du parcours sont conservées sans attribution automatique à un compte, car leur propriétaire est inconnu. Elles ne reprennent donc pas automatiquement. Les parcours locaux gardent leur identifiant. Une visite communautaire indisponible ou masquée ne bloque plus la restauration des autres visites. Les points de reprise sont conservés et les étapes contrôlées avant réutilisation.
- Le partage d’une création locale par code inclut le pseudo et l’avatar. L’auteur peut joindre sa bio et sa ville pour un envoi. Un tiers ne peut pas les retransmettre dans un nouveau code. Un bouton de développement distinct permet de joindre l’adresse du serveur Expo Go. Le texte et les liens saisis par l’auteur restent sous son contrôle.
- Aucun changement du schéma serveur, des droits Supabase ou des clés du carnet. Les signalements locaux restent sur l’appareil et bloquent aussi la sélection du parcours dans le guidage.

## Vérification

Depuis la racine du dépôt sous Node 24, après `npm ci`, lancer les tests ciblés.

```powershell
node --experimental-strip-types --test tests/community.test.ts tests/community-offline.test.ts tests/explorer-guidance.test.ts tests/live.test.ts
npm run typecheck
npm run lint
```

Si Playwright et Chromium sont disponibles dans l’environnement de validation, utiliser aussi `node scripts/community/check-community-browser.cjs`. Définir `CHROMIUM_PATH` si nécessaire. Le harnais charge les écrans React et les fournisseurs réels avec des substituts pour le rendu natif, les capteurs, le stockage et Supabase. Il contrôle notamment le redémarrage sans réseau, la reprise après changement de compte et le retrait d’une copie.

Sur appareils iOS et Android de test, vérifier avec deux comptes distincts et un backend de développement la connexion, la restauration de session, la perte de réseau, les autorisations GPS, la feuille de partage et l’absence de reprise croisée. Pour un redémarrage sans réseau, employer une version installée avec son bundle intégré ou couper uniquement le réseau des services distants en gardant Metro accessible. Un test dans le harnais ne valide pas ces conditions physiques.
