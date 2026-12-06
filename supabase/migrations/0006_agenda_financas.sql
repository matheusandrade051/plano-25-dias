-- Agenda — Finanças pessoais (categorias, transações e pagamentos de recorrentes)
-- Rode este arquivo no SQL Editor do Supabase (depois do 0004 e do 0005).
-- É idempotente: pode ser executado mais de uma vez sem erro.
-- Depende de public.set_updated_at(), criada no 0001_init.sql.
--
-- Modelo (igual ao financas.json do app antigo):
--   * categoria e subcategoria ficam como texto na transação (apagar uma categoria
--     não altera o histórico);
--   * transação recorrente = mensal, a partir de "data" até "data_fim" (opcional);
--     o app projeta os meses seguintes na tela, sem gravar linhas virtuais;
--   * ag_fin_pagamentos guarda "pago" por mês das recorrentes; para as não recorrentes
--     vale a coluna "pago" da própria transação.

-- ===== ag_fin_categorias =====
create table if not exists public.ag_fin_categorias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('receita', 'despesa')),
  nome text not null check (char_length(btrim(nome)) between 1 and 60),
  subcategorias text[] not null default '{}'
    check (cardinality(subcategorias) <= 50 and char_length(array_to_string(subcategorias, ',')) <= 2000),
  created_at timestamptz not null default now(),
  unique (user_id, tipo, nome)
);

-- ===== ag_fin_transacoes =====
create table if not exists public.ag_fin_transacoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('receita', 'despesa')),
  descricao text not null check (char_length(btrim(descricao)) between 1 and 120),
  valor numeric(14,2) not null check (valor > 0 and valor < 1000000000),
  categoria text not null check (char_length(categoria) between 1 and 60),
  subcategoria text check (char_length(subcategoria) <= 60),
  data date not null,
  recorrente boolean not null default false,
  data_fim date,
  contracheque boolean not null default false,
  pago boolean not null default false,
  receita_associada text check (char_length(receita_associada) <= 120),
  origem_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, origem_id)
);

create index if not exists ag_fin_transacoes_user_data_idx on public.ag_fin_transacoes (user_id, data);
create index if not exists ag_fin_transacoes_user_rec_idx on public.ag_fin_transacoes (user_id) where recorrente;

-- ===== ag_fin_pagamentos (pago por mês, só para recorrentes) =====
create table if not exists public.ag_fin_pagamentos (
  transacao_id uuid not null references public.ag_fin_transacoes (id) on delete cascade,
  mes text not null check (mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  pago boolean not null default true,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (transacao_id, mes)
);

create index if not exists ag_fin_pagamentos_user_idx on public.ag_fin_pagamentos (user_id);

-- ===== updated_at automático =====
drop trigger if exists ag_fin_transacoes_set_updated_at on public.ag_fin_transacoes;
create trigger ag_fin_transacoes_set_updated_at before update on public.ag_fin_transacoes
  for each row execute function public.set_updated_at();

-- ===== RLS =====
alter table public.ag_fin_categorias enable row level security;
alter table public.ag_fin_transacoes enable row level security;
alter table public.ag_fin_pagamentos enable row level security;

-- ag_fin_categorias
drop policy if exists "ag_fin_categorias_select" on public.ag_fin_categorias;
drop policy if exists "ag_fin_categorias_insert" on public.ag_fin_categorias;
drop policy if exists "ag_fin_categorias_update" on public.ag_fin_categorias;
drop policy if exists "ag_fin_categorias_delete" on public.ag_fin_categorias;
create policy "ag_fin_categorias_select" on public.ag_fin_categorias for select using (user_id = (select auth.uid()));
create policy "ag_fin_categorias_insert" on public.ag_fin_categorias for insert with check (user_id = (select auth.uid()));
create policy "ag_fin_categorias_update" on public.ag_fin_categorias for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ag_fin_categorias_delete" on public.ag_fin_categorias for delete using (user_id = (select auth.uid()));

-- ag_fin_transacoes
drop policy if exists "ag_fin_transacoes_select" on public.ag_fin_transacoes;
drop policy if exists "ag_fin_transacoes_insert" on public.ag_fin_transacoes;
drop policy if exists "ag_fin_transacoes_update" on public.ag_fin_transacoes;
drop policy if exists "ag_fin_transacoes_delete" on public.ag_fin_transacoes;
create policy "ag_fin_transacoes_select" on public.ag_fin_transacoes for select using (user_id = (select auth.uid()));
create policy "ag_fin_transacoes_insert" on public.ag_fin_transacoes for insert with check (user_id = (select auth.uid()));
create policy "ag_fin_transacoes_update" on public.ag_fin_transacoes for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ag_fin_transacoes_delete" on public.ag_fin_transacoes for delete using (user_id = (select auth.uid()));

-- ag_fin_pagamentos (a transação-pai também precisa ser do próprio usuário)
drop policy if exists "ag_fin_pagamentos_select" on public.ag_fin_pagamentos;
drop policy if exists "ag_fin_pagamentos_insert" on public.ag_fin_pagamentos;
drop policy if exists "ag_fin_pagamentos_update" on public.ag_fin_pagamentos;
drop policy if exists "ag_fin_pagamentos_delete" on public.ag_fin_pagamentos;
create policy "ag_fin_pagamentos_select" on public.ag_fin_pagamentos for select using (user_id = (select auth.uid()));
create policy "ag_fin_pagamentos_insert" on public.ag_fin_pagamentos for insert with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.ag_fin_transacoes t where t.id = transacao_id and t.user_id = (select auth.uid()))
);
create policy "ag_fin_pagamentos_update" on public.ag_fin_pagamentos for update
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.ag_fin_transacoes t where t.id = transacao_id and t.user_id = (select auth.uid()))
  );
create policy "ag_fin_pagamentos_delete" on public.ag_fin_pagamentos for delete using (user_id = (select auth.uid()));

-- ===== Permissões da API =====
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.ag_fin_categorias to authenticated;
grant select, insert, update, delete on public.ag_fin_transacoes to authenticated;
grant select, insert, update, delete on public.ag_fin_pagamentos to authenticated;
