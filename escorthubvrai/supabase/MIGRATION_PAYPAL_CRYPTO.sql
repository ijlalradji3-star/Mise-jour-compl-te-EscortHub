-- EscortHub : PayPal + crypto uniquement pour les nouvelles demandes.
-- A executer une seule fois dans Supabase > SQL Editor avant de mettre le site en ligne.

alter table public.profiles add column if not exists balance numeric not null default 0;
alter table public.profiles add column if not exists total_credited numeric not null default 0;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

-- Les anciennes opérations sont conservées dans l'historique sous le libellé « legacy ».
do $$
declare c record;
begin
  for c in select conname from pg_constraint where conrelid='public.payments'::regclass and contype='c'
    and (pg_get_constraintdef(oid) ilike '%method%' or pg_get_constraintdef(oid) ilike '%target%')
  loop execute format('alter table public.payments drop constraint %I', c.conname); end loop;
end $$;

update public.payments set method='legacy' where method not in ('paypal','crypto','legacy');
alter table public.payments add constraint payments_method_allowed_check
  check (method in ('paypal','crypto','legacy'));
alter table public.payments add constraint payments_target_allowed_check
  check (target in ('product','ad','recharge'));
alter table public.payments alter column method set default 'paypal';
alter table public.payments add column if not exists transaction_reference text;
alter table public.payments add column if not exists balance_credited boolean not null default false;
-- Les anciennes recharges déjà acceptées ne doivent pas être recréditées.
update public.payments set balance_credited=true where target='recharge' and status='accepted';
create unique index if not exists payments_method_reference_unique
  on public.payments(method, lower(trim(transaction_reference)))
  where transaction_reference is not null and length(trim(transaction_reference)) > 0;

-- Le crédit est effectué dans la transaction SQL du changement de statut, une seule fois.
create or replace function public.credit_user_balance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.target = 'recharge' and new.status = 'accepted'
     and old.status is distinct from 'accepted'
     and not coalesce(new.balance_credited,false) then
    update public.profiles
       set balance = coalesce(balance,0) + new.amount,
           total_credited = coalesce(total_credited,0) + new.amount,
           updated_at = now()
     where id = new.user_id;
    if not found then raise exception 'Profil utilisateur introuvable pour la recharge'; end if;
    update public.payments set balance_credited=true where id=new.id and balance_credited=false;
  end if;
  return new;
end;
$$;

drop trigger if exists on_payment_accepted_credit on public.payments;
create trigger on_payment_accepted_credit
  after update of status on public.payments
  for each row execute function public.credit_user_balance();

-- Désactive l'ancien trigger d'achat au solde : il n'est plus utilisé dans le parcours de paiement.
drop trigger if exists on_balance_purchase on public.payments;

-- Fonction de contrôle administrateur utilisée par les politiques RLS.
create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path=public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin');
$$;

-- Empêche un utilisateur de se promouvoir administrateur ou de modifier son solde.
-- Les changements légitimes par l'administrateur ou le service_role restent autorisés.
create or replace function public.guard_profile_sensitive_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role
       or new.balance is distinct from old.balance
       or new.total_credited is distinct from old.total_credited
       or (to_jsonb(new) ? 'total_spent' and to_jsonb(new)->>'total_spent' is distinct from to_jsonb(old)->>'total_spent') then
      raise exception 'Modification interdite : rôle et données financières protégés.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_sensitive_fields on public.profiles;
create trigger guard_profile_sensitive_fields
before update on public.profiles
for each row execute function public.guard_profile_sensitive_fields();

-- Remplace les anciennes règles trop permissives pour les paiements.
alter table public.payments enable row level security;
drop policy if exists "Users can create payments" on public.payments;
drop policy if exists "Users can insert own payments" on public.payments;
drop policy if exists "Users can view own payments" on public.payments;
drop policy if exists "Admin can view all payments" on public.payments;
drop policy if exists "Admin can manage payments" on public.payments;
drop policy if exists "Admins can update payments" on public.payments;
create policy "Users can create PayPal crypto requests" on public.payments for insert to authenticated
  with check (auth.uid() = user_id and status = 'pending' and validation = 'pending' and method in ('paypal','crypto') and target in ('recharge','ad') and transaction_reference is not null and length(trim(transaction_reference)) between 3 and 180 and (target = 'recharge' or (target = 'ad' and amount = 1 and ad_id is not null and exists (select 1 from public.ads a where a.id = ad_id and a.user_id = auth.uid()))));
create policy "Users can view own payments" on public.payments for select to authenticated
  using (auth.uid() = user_id or public.is_admin());
create policy "Admins can update payments" on public.payments for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Coordonnées de paiement configurables depuis le tableau de bord admin.
insert into public.settings(key,value) values
 ('payment_paypal_email',''),('payment_crypto_address',''),('payment_crypto_network','')
on conflict (key) do nothing;
