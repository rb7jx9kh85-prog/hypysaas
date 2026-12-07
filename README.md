# TrndySaaS

TrndySaaS aide à choisir une idée de micro-SaaS et à la valider auprès de prospects. Le domaine de marque est `trndysaas.com`.

## Démarrage local

Depuis la racine du dépôt, lancez `python3 -m http.server 8000 --directory dist`, puis ouvrez `http://localhost:8000`. L'application fonctionne sans dépendance serveur et garde les réponses et le dernier dossier dans le navigateur.

## Connexion et facturation

`npm ci` puis `npm run build` génèrent le client Supabase dans `dist/vendor/`. Le serveur statique suffit pour l’interface. Les fonctions Vercel sont nécessaires pour charger la configuration de connexion et ouvrir un paiement de test.

- Variables Vercel : `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`. Utiliser la clé publique du projet Supabase.
- Google Auth : autoriser `https://www.trndysaas.com/` dans les URL de redirection Supabase et utiliser l’URL de callback Supabase dans Google Cloud. La migration dans `supabase/migrations/` réserve la sauvegarde à son propriétaire.
- Stripe : `STRIPE_TEST_SECRET_KEY` active Checkout en sandbox. Le build retrouve ou crée les trois tarifs. Le paiement confirmé déverrouille le studio dans le mode correspondant.

Photos d’illustration : [Annie Spratt / Unsplash](https://unsplash.com/photos/group-of-people-using-laptop-computer-QckxruozjRg) et [Microsoft Surface / Unsplash](https://unsplash.com/photos/woman-in-gray-knit-sweater-using-surface-computer-o0j89X4b5BM).

## Studio et paiements

Le studio affiche un aperçu après connexion Google. Le serveur fabrique une page HTML autonome à partir du brief et vérifie le paiement Stripe avant de fournir le fichier, les prompts et les cinq idées de contenu. Les sessions ouvertes sont conservées dans Supabase, ce qui permet de récupérer l’accès sans dépendre d’un retour immédiat depuis Stripe.

Le projet reste en mode test avec `STRIPE_TEST_SECRET_KEY`. Pour activer les encaissements, le compte Stripe doit être vérifié, le portail client Stripe doit être configuré, puis Vercel doit recevoir `STRIPE_LIVE_SECRET_KEY` (sensible) et `STRIPE_MODE=live` en Production. Le build refuse le passage en live si Stripe n’autorise pas les encaissements, et le serveur ne reconnaît aucun paiement sandbox en mode live.

## Vérifications avant livraison

Lancer `npm test`. Sur une instance Stripe en test : créer un projet avec Google, vérifier que l’export est bloqué, revenir de Checkout, recharger le studio, télécharger le fichier HTML et ouvrir le portail pour un abonnement. N’utiliser qu’une carte de test.
