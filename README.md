# TrndySaaS

TrndySaaS aide à choisir une idée de micro-SaaS et à la valider auprès de prospects. Le domaine de marque est `trndysaas.com`.

## Démarrage local

Depuis la racine du dépôt, lancez `python3 -m http.server 8000 --directory dist`, puis ouvrez `http://localhost:8000`. L'application fonctionne sans dépendance serveur et garde les réponses et le dernier dossier dans le navigateur.

## Compte Google et Stripe en test

`npm ci` puis `npm run build` génèrent le client Supabase dans `dist/vendor/`. Le serveur statique suffit pour l’interface. Les fonctions Vercel sont nécessaires pour charger la configuration de connexion et ouvrir un paiement de test.

- Variables Vercel : `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`. Utiliser la clé publique du projet Supabase.
- Google Auth : autoriser `https://www.trndysaas.com/` dans les URL de redirection Supabase et utiliser l’URL de callback Supabase dans Google Cloud. La migration dans `supabase/migrations/` réserve la sauvegarde à son propriétaire.
- Stripe : `STRIPE_TEST_SECRET_KEY` est une variable serveur optionnelle. Les clés de production sont ignorées. Le build de production crée ou retrouve les trois tarifs par clé de recherche dans le sandbox. Checkout utilise ces tarifs réutilisables pour ouvrir ses sessions de test. Aucun paiement ne déverrouille une fonctionnalité du dossier gratuit.

Photos d’illustration : [Annie Spratt / Unsplash](https://unsplash.com/photos/group-of-people-using-laptop-computer-QckxruozjRg) et [Microsoft Surface / Unsplash](https://unsplash.com/photos/woman-in-gray-knit-sweater-using-surface-computer-o0j89X4b5BM).
