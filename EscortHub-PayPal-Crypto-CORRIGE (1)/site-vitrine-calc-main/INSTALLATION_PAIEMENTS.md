# EscortHub — Mise en place PayPal / crypto

Cette version conserve les comptes, les annonces, le portefeuille et l'historique. Les nouvelles demandes de paiement utilisent uniquement PayPal ou crypto.

## 1. Mettre à jour Supabase

1. Ouvrir le tableau de bord Supabase du projet EscortHub.
2. Ouvrir **SQL Editor**, puis **New query**.
3. Ouvrir le fichier `supabase/MIGRATION_PAYPAL_CRYPTO.sql` présent dans ce ZIP.
4. Copier tout le SQL dans l'éditeur Supabase et cliquer sur **Run**.
5. Vérifier que Supabase affiche une exécution réussie.

Cette migration étend les types de paiement, ajoute la référence de transaction, limite les demandes aux deux méthodes autorisées et protège le crédit du portefeuille contre les doublons. Les anciennes opérations sont conservées sous le libellé `legacy`.

## 2. Configurer les coordonnées de réception

1. Ouvrir EscortHub et se connecter avec le compte administrateur.
2. Ouvrir le **Dashboard / Administration**.
3. Dans **Coordonnées de paiement**, renseigner l'adresse e-mail PayPal.
4. Renseigner l'adresse publique du portefeuille crypto et le réseau exact accepté (par exemple, le réseau réellement utilisé pour l'USDT).
5. Cliquer sur **Enregistrer les coordonnées**.

Ne jamais saisir ni partager une phrase de récupération, une clé privée ou un mot de passe de portefeuille.

## 3. Fonctionnement des recharges

1. L'utilisateur ouvre **Mon portefeuille** et saisit le montant.
2. Il choisit PayPal ou crypto, effectue le paiement vers les coordonnées affichées et indique sa référence de transaction.
3. La demande apparaît **En attente** dans le tableau de bord admin. Le solde ne change pas à cette étape.
4. L'administrateur vérifie le paiement auprès du prestataire ou sur le réseau blockchain, puis clique sur **Valider & créditer**.
5. Le solde est crédité par la base de données, une seule fois. Un refus ne crédite rien.

Les paiements ne sont pas encore confirmés automatiquement par une API PayPal ou un fournisseur crypto : la vérification par l'administrateur est volontairement manuelle.

## 4. Test obligatoire avant ouverture

Faire un test avec un petit montant et un compte utilisateur de test : vérifier qu'une demande reste en attente, qu'un refus ne modifie pas le solde, et qu'une validation crédite exactement le montant une seule fois.

Le système d'abonnement payant n'est pas présent dans l'application principale : aucun abonnement n'est proposé dans cette version.


## Contrôles de sécurité ajoutés (version EscortHub)

- Les nouvelles demandes de paiement utilisent uniquement PayPal ou crypto.
- Les demandes de recharge restent `pending` jusqu'à validation explicite par un administrateur.
- Le solde est crédité par le trigger SQL lors du passage à `accepted`, une seule fois.
- Une référence de transaction ne peut pas être réutilisée pour la même méthode.
- Un utilisateur ne peut pas modifier lui-même son rôle, son solde ou le total crédité.
- Les anciennes opérations restent dans l'historique sous le type `legacy` ; elles ne sont pas supprimées.

Exécuter `supabase/FULL_SETUP_FIXED.sql` uniquement pour une base EscortHub neuve, puis
`supabase/MIGRATION_PAYPAL_CRYPTO.sql`. Si le schéma EscortHub est déjà installé, exécuter
uniquement la migration. Ne jamais exécuter ces scripts sur Point Store.
