-- Agenda — Finanças no estilo To Do: cada receita é uma lista, e as despesas são itens dela.
-- Rode no SQL Editor do Supabase depois do 0007. É idempotente.
-- A visão mensal antiga (ag_fin_transacoes) continua existindo, separada.

create table if not exists public.ag_fin_listas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 80),
  receita numeric(14,2) not null default 0 check (receita >= 0 and receita < 1000000000),
  posicao int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ag_fin_listas_user_idx on public.ag_fin_listas (user_id, posicao);

create table if not exists public.ag_fin_itens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lista_id uuid not null references public.ag_fin_listas (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 120),
  valor numeric(14,2) not null default 0 check (valor >= 0 and valor < 1000000000),
  pago boolean not null default false,
  importante boolean not null default false,
  posicao int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ag_fin_itens_lista_idx on public.ag_fin_itens (lista_id, posicao);
create index if not exists ag_fin_itens_user_idx on public.ag_fin_itens (user_id);

drop trigger if exists ag_fin_listas_set_updated_at on public.ag_fin_listas;
create trigger ag_fin_listas_set_updated_at before update on public.ag_fin_listas
  for each row execute function public.set_updated_at();
drop trigger if exists ag_fin_itens_set_updated_at on public.ag_fin_itens;
create trigger ag_fin_itens_set_updated_at before update on public.ag_fin_itens
  for each row execute function public.set_updated_at();

alter table public.ag_fin_listas enable row level security;
alter table public.ag_fin_itens enable row level security;

drop policy if exists "ag_fin_listas_select" on public.ag_fin_listas;
drop policy if exists "ag_fin_listas_insert" on public.ag_fin_listas;
drop policy if exists "ag_fin_listas_update" on public.ag_fin_listas;
drop policy if exists "ag_fin_listas_delete" on public.ag_fin_listas;
create policy "ag_fin_listas_select" on public.ag_fin_listas for select using (user_id = (select auth.uid()));
create policy "ag_fin_listas_insert" on public.ag_fin_listas for insert with check (user_id = (select auth.uid()));
create policy "ag_fin_listas_update" on public.ag_fin_listas for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ag_fin_listas_delete" on public.ag_fin_listas for delete using (user_id = (select auth.uid()));

-- Itens: a lista-pai também precisa ser do próprio usuário.
drop policy if exists "ag_fin_itens_select" on public.ag_fin_itens;
drop policy if exists "ag_fin_itens_insert" on public.ag_fin_itens;
drop policy if exists "ag_fin_itens_update" on public.ag_fin_itens;
drop policy if exists "ag_fin_itens_delete" on public.ag_fin_itens;
create policy "ag_fin_itens_select" on public.ag_fin_itens for select using (user_id = (select auth.uid()));
create policy "ag_fin_itens_insert" on public.ag_fin_itens for insert with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.ag_fin_listas l where l.id = lista_id and l.user_id = (select auth.uid()))
);
create policy "ag_fin_itens_update" on public.ag_fin_itens for update
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.ag_fin_listas l where l.id = lista_id and l.user_id = (select auth.uid()))
  );
create policy "ag_fin_itens_delete" on public.ag_fin_itens for delete using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.ag_fin_listas to authenticated;
grant select, insert, update, delete on public.ag_fin_itens to authenticated;
