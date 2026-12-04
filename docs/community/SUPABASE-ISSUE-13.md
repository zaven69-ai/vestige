# Communauté Supabase

Dans Vestige, ouvrez **Communauté → Communauté en ligne**. L’inscription et la connexion utilisent l’e-mail et le mot de passe. Si la confirmation par e-mail est activée, confirmez le lien avant la première connexion. Un brouillon ou un parcours créé dans le fil de l’appareil peut être copié explicitement vers le compte connecté. Le compte B actualise le fil pour voir les publications de A. Le bouton **Lancer dans Explorer** reprend les étapes connues du catalogue. Les photos et les sources restent dans les copies locales. La récupération du mot de passe dans l’app reste à intégrer.

## Migrations

- `20261111163805_vestige_community_foundation.sql` reproduit le SQL inscrit dans l’historique du projet Vestige. Sa version est déjà appliquée.
- `20261111171902_vestige_save_route.sql` ajoute la sauvegarde atomique des étapes, la validation de publication et les droits minimaux de l’API. Un itinéraire publié garde ses étapes et son ordre. L’auteur peut modifier le titre ou le récit, ou supprimer le parcours entier. La suppression retire aussi ses étapes, favoris et signalements liés. Créer un nouvel itinéraire repasse par un brouillon et la validation de publication.
- `supabase/drafts/202611110001_community.sql` est l’ancien schéma de préparation, conservé pour son test historique. Il définit un autre modèle et entre en conflit avec la table `community_reports` réelle.

Le SQL valide le format et l’ordre des identifiants. L’application vérifie aussi leur présence dans son catalogue. Les parcours communautaires ne sont jamais une source de narration automatique pour George.

## Démarrer sur Windows

Dans le dossier du dépôt, avec Node 24 et depuis PowerShell.

```powershell
git fetch origin
git switch codex/issue-13-supabase
git pull --ff-only origin codex/issue-13-supabase
npm ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
notepad .env.local
npm run start:tunnel
```

Renseignez la clé **Publishable** depuis **Supabase Dashboard → Project Settings → API Keys**. Le fichier `.env.local` est ignoré par Git. Vérifiez aussi que le fournisseur e-mail est activé dans Authentication et que le lien de confirmation mène à un site autorisé dans **URL Configuration**. Après confirmation, revenez dans Expo Go pour vous connecter. Supabase peut limiter l’envoi de confirmations avec son SMTP intégré. Configurez votre SMTP de test si nécessaire.

## Vérifier

Le test SQL utilise deux identités PostgreSQL distinctes et une base jetable PGlite.

```powershell
npm install --prefix "$env:TEMP\vestige-pg" --no-audit --no-fund @electric-sql/pglite
$env:PGLITE_MODULE = "$env:TEMP\vestige-pg\node_modules\@electric-sql\pglite"
node scripts/community/check-supabase-routes.cjs
```

Pour tester l’API Auth et le partage, utilisez un environnement Supabase de test avec la migration relue et deux comptes confirmés. Renseignez localement `VESTIGE_TEST_A_EMAIL`, `VESTIGE_TEST_A_PASSWORD`, `VESTIGE_TEST_B_EMAIL` et `VESTIGE_TEST_B_PASSWORD` comme variables d’environnement. Le script supprime le parcours et la publication temporaires après le test.

```powershell
node --env-file=.env.local scripts/community/check-supabase-accounts.mjs
```

Pour le test sur deux iPhone, connectez un compte par appareil. Publiez avec A une découverte et un parcours avec Saint-Jean et Fourvière. Avec B, actualisez le fil, ouvrez le parcours dans Explorer, enregistrez-le puis retirez-le des favoris. Déconnectez et relancez l’app pour vérifier les transitions de session.

## Vérifications du 4 décembre 2026

Le projet existant `jelmafsddwcmwdsbssms` était en pause. Il a été remis en service et son état `ACTIVE_HEALTHY` a été confirmé. Les migrations fondation et sauvegarde des parcours étaient déjà appliquées. Les six tables publiques ont RLS activé.

La migration `20261204165652_restrict_profile_trigger_execution.sql` a été ajoutée et appliquée. Elle retire à PUBLIC, anon et authenticated le droit d'appeler directement `create_profile_for_new_user`, une fonction SECURITY DEFINER utilisée par le trigger Auth. Le trigger continue de créer les profils. Après application, les contrôles Supabase sécurité, performance et santé ne remontent plus d'avertissement.

Un contrôle transactionnel sur la base hébergée a réussi avec deux identités PostgreSQL temporaires sous le rôle authenticated. Il vérifie la création automatique des profils, le brouillon privé, sa publication, la lecture de ses deux étapes par B et le refus de modification par B. La transaction a été annulée intégralement. La base conserve zéro compte Auth réel. Ce contrôle n'a envoyé aucun e-mail et ne valide pas une connexion GoTrue ou une session iPhone.

Contrôles locaux réussis sur le code de la PR #14 et les correctifs de cette livraison

- 163 tests Node, TypeScript, lint et validation du catalogue Live.
- Script SQL PGlite avec toutes les migrations, publication, immuabilité des étapes, édition du titre, favoris, signalements, isolation A/B et suppression en cascade. Le refus d'appel direct à la fonction de trigger et la création automatique des profils sont aussi vérifiés.
- Harnais React communautaire avec services natifs et requêtes distantes substitués. Les parcours locaux, leur import sur un second stockage, leur reprise dans Explorer et les protections audio/XP sont contrôlés. Le nouveau scénario vérifie l'erreur de chargement distant, la réussite après relance, la conservation des parcours lors d'un échec de rafraîchissement et l'isolation au changement de compte.

L'application affiche désormais une erreur récupérable lorsque le chargement des parcours distants échoue. Le bouton existant « Actualiser le fil » relance la requête.

Restent à effectuer avec deux comptes confirmés et sur iPhone

1. Inscription et confirmation e-mail, connexion A/B, déconnexion et restauration après relance.
2. A publie un parcours Saint-Jean → Fourvière et une découverte. B actualise, ouvre le parcours dans Explorer, l'enregistre puis le retire des favoris.
3. Vérifier les marqueurs, le guidage, le retour au GPS réel, le carnet et les XP sur la même installation Expo Go.

La récupération du mot de passe, les uploads photo distants, la modération distante et l'approbation éditoriale des narrations restent à terminer.
