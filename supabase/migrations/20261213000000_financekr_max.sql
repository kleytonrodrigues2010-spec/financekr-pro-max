-- FINANCEKR PRO MAX — Fase 1
-- Rode no SQL Editor do seu projeto Supabase gratuito. Não execute com service_role no app:
-- o app usa só a chave pública (anon/publishable) e cada usuário só enxerga os próprios dados (RLS).

create extension if not exists pgcrypto;

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  kind text not null default 'Outro',
  balance_cents bigint not null default 0,
  color text not null default '#7c5cff',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('receita', 'despesa', 'transferencia')),
  description text not null,
  category text not null default 'Outros',
  amount_cents bigint not null check (amount_cents > 0),
  date date not null default current_date,
  due_date date,
  paid boolean not null default true,
  account_id uuid references public.accounts (id) on delete set null,
  to_account_id uuid references public.accounts (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  emoji text not null default '🎯',
  goal_cents bigint not null check (goal_cents > 0),
  saved_cents bigint not null default 0 check (saved_cents >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists transactions_user_date_idx on public.transactions (user_id, date desc);
create index if not exists accounts_user_idx on public.accounts (user_id);
create index if not exists pots_user_idx on public.pots (user_id);

alter table public.accounts enable row level security;
alter table public.transactions enable row level security;
alter table public.pots enable row level security;

do $$
declare t text;
begin
  foreach t in array array['accounts', 'transactions', 'pots'] loop
    execute format('drop policy if exists "dono le" on public.%I', t);
    execute format('drop policy if exists "dono insere" on public.%I', t);
    execute format('drop policy if exists "dono atualiza" on public.%I', t);
    execute format('drop policy if exists "dono apaga" on public.%I', t);
    execute format('create policy "dono le" on public.%I for select using (auth.uid() = user_id)', t);
    execute format('create policy "dono insere" on public.%I for insert with check (auth.uid() = user_id)', t);
    execute format('create policy "dono atualiza" on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    execute format('create policy "dono apaga" on public.%I for delete using (auth.uid() = user_id)', t);
  end loop;
end $$;
