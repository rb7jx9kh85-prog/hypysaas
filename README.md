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

### Parcours après paiement et OpenAI

Après confirmation Stripe, le compte choisit une idée, répond à six questions et lance la construction du site. Le tableau de bord affiche une simulation de chiffre d’affaires et le nombre de clients nécessaires. Les préférences PayPal, Revolut, BoursoBank et Pixpay ne créent aucune connexion à un compte bancaire.

Ajouter `OPENAI_API_KEY` comme variable sensible dans Vercel (Production), puis redéployer. Un appel maximum par compte authentifié est réservé atomiquement dans Supabase. Il génère le projet automatique après les deux questions du brief. Le studio réutilise cette génération pour créer le dossier après paiement. Les anciens projets sans génération automatique conservent leur fonctionnement après paiement. Le modèle fixe est `gpt-5.4-mini-2026-03-17`, sans outil, avec 1 400 tokens de sortie au maximum. Le corps de la requête est borné à 5 000 octets. Avec les tarifs publics standard de 0,75 USD / million de tokens en entrée et 4,50 USD / million en sortie, le coût maximum estimé reste sous 0,02 USD par compte (hors taxes et selon les tarifs du fournisseur), en comptant une marge d'encadrement. Le HTML est généré par le serveur à partir de textes échappés. Une clé absente ou un échec OpenAI donne un site à partir du catalogue local. Aucun second appel n’est facturé après réservation du quota.

Ajouter `STUDIO_SUPPORT_EMAIL` pour afficher le contact de remboursement en mode réel. Les formules supérieures livrent des scripts vidéo, prêts à adapter. Le studio ne produit pas de fichiers vidéo et ne fournit pas de suivi humain. Marques affichées comme choix de préférence. PayPal et Revolut proviennent de Simple Icons, BoursoBank et Pixpay de leurs sites officiels.
