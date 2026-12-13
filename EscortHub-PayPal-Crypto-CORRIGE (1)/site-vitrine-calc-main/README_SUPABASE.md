# Supabase - Guide Complet EscortHub

## 1. Tables

### profiles
- id uuid PK FK auth.users
- full_name text
- username text unique
- role text ('user','admin') default 'user'
- created_at, updated_at

### products
- id uuid PK
- nom text
- age int >=18
- lieu text
- prix numeric >0
- image text (url public)
- created_at, updated_at

### ads
- id uuid PK
- user_id uuid FK profiles
- title text
- text text
- media_type text ('text','image','video')
- media_url text
- status text ('pending','active','declined')
- created_at, updated_at

### payments
- id uuid PK
- user_id uuid FK profiles
- product_id uuid FK products nullable
- ad_id uuid FK ads nullable
- target text ('product','ad','recharge')
- amount numeric
- method text (`paypal` ou `crypto` pour les nouvelles demandes ; `legacy` pour l’historique ancien)
- transaction_reference text (référence unique par moyen de paiement)
- status ('pending','accepted','declined')
- validation ('pending','valid','invalid')
- transaction_reference text (référence unique) + proof_url text facultatif (chemin storage)
- created_at, updated_at

### settings
- key text PK
- value text
- created_at, updated_at
- Contient `payment_redirect_url`, `payment_paypal_email`, `payment_crypto_address` et `payment_crypto_network`

## 2. Buckets Storage

- **product-images** : public true
  - Utilisé pour images produits + médias annonces
  - Chemin produits: `products/{uuid}.{ext}`
  - Chemin annonces: `ads/{user_id}/{uuid}.{ext}`

- **payment-proofs** : public false
  - Justificatifs PayPal / crypto
  - Chemin: `{user_id}/{uuid}.{ext}`
  - Accès via signed URL 300s générée par backend admin

## 3. Triggers

- `handle_updated_at()` : met à jour updated_at avant chaque UPDATE
- `handle_new_user()` : après INSERT dans auth.users, crée ligne dans profiles avec role user

## 4. RLS

Activé sur toutes les tables.

- **profiles** : lecture selon les politiques du projet ; les utilisateurs ne peuvent pas modifier leur rôle ni leurs champs financiers
- **products** : lecture publique, écriture admin seulement
- **ads** : lecture si active OU owner OU admin, création owner, admin tout
- **payments** : owner voit ses paiements, création owner, admin tout
- **settings** : lecture publique, écriture admin

Fonction helper `is_admin()` : check si auth.uid() a role admin dans profiles (security definer).

## 5. Installation SQL sécurisée

Pour une base EscortHub neuve, ouvrir Supabase > SQL Editor > New query, puis exécuter **un seul fichier** :

`supabase/ESCORTHUB_INSTALLATION_COMPLETE.sql`

Ce script combine la création des tables et les protections PayPal/crypto du portefeuille. Il est destiné à une base EscortHub neuve. Ne pas exécuter `FULL_SETUP_FIXED.sql` séparément, ni les migrations de l'ancien projet (`MIGRATION_FIX_DESGFXQ.sql`).

Si le schéma EscortHub existe déjà, ne pas relancer l'installation complète : exécuter uniquement `supabase/MIGRATION_PAYPAL_CRYPTO.sql` après sauvegarde.

Ne jamais exécuter ces fichiers sur Point Store.

## 6. Vérifications

```sql
-- Vérifier tables
select table_name from information_schema.tables where table_schema='public';

-- Vérifier profiles
select * from profiles limit 5;

-- Vérifier buckets
select * from storage.buckets;

-- Vérifier RLS activé
select tablename, rowsecurity from pg_tables where schemaname='public';
```

## 7. Créer le compte administrateur

Créer d'abord un compte dans Supabase > Authentication > Users. Ensuite utiliser le script `node scripts/create-admin.js` avec les variables d'environnement nécessaires, ou promouvoir le compte depuis une session SQL d'administrateur de confiance en remplaçant l'UUID par celui du compte concerné. Ne jamais placer un mot de passe réel dans ce fichier ni dans le dépôt.

## 8. Tester API

```bash
curl https://TON_PROJET.supabase.co/rest/v1/products -H "apikey: PUBLISHABLE_KEY"
```

Mais mieux via backend `/api/products`

## 9. Sécurité production

- Ne JAMAIS exposer SECRET_KEY côté frontend
- PUBLISHABLE_KEY est safe en frontend (avec RLS)
- Active Email confirmation si besoin
- Ajoute rate limiting dans Supabase > Auth > Rate limits
- Pour payment-proofs, garde privé et utilise signed URLs seulement

## 10. Migration depuis ancien code

Ancien code stockait tout en localStorage. Nouveau :

- Supabase est source de vérité
- localStorage garde seulement cache user + notices + redirect url
- HydrateState fetch depuis Supabase à chaque load + onAuthStateChange

Si tu avais des données locales, elles sont perdues (volontaire, pour passer en prod propre).


## Paiements PayPal / crypto
Pour une base neuve, utiliser le script complet `supabase/ESCORTHUB_INSTALLATION_COMPLETE.sql`. Pour une base déjà initialisée, exécuter `supabase/MIGRATION_PAYPAL_CRYPTO.sql` après sauvegarde. Les demandes de recharge restent en attente; le déclencheur SQL crédite le portefeuille une seule fois lors du passage de `pending` à `accepted`. La référence de transaction est unique par moyen de paiement pour bloquer les doublons. Un marqueur `balance_credited` protège aussi contre un second crédit accidentel.
