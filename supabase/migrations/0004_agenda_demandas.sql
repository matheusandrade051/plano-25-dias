-- Agenda — Demandas (colegas, setores, demandas, subdemandas e responsáveis)
-- Rode este arquivo no SQL Editor do Supabase (depois do 0001, 0002 e 0003).
-- É idempotente: pode ser executado mais de uma vez sem erro (create ... if not exists,
-- drop policy/trigger if exists antes de recriar).
--
-- Padrões (iguais aos das migrations anteriores):
--   * user_id default auth.uid(), com RLS "só o dono" em select/insert/update/delete;
--   * limites de tamanho nos textos livres (check constraints);
--   * origem_id: id do registro no app antigo (Agenda em Streamlit). Só o script
--     scripts/importar-agenda.mjs preenche. A restrição unique (user_id, origem_id)
--     é o que torna a importação repetível sem duplicar (NULL não conflita com NULL).
--
-- Depende de public.set_updated_at(), criada no 0001_init.sql.

-- ===== ag_colegas: pessoas que podem ser responsáveis por demandas (sem foto) =====
create table if not exists public.ag_colegas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 80),
  genero text check (genero in ('M', 'F')),
  email text check (char_length(email) <= 120),
  origem_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, nome),
  unique (user_id, origem_id)
);

-- ===== ag_setores: lista memorizada de setores (Real, Espera...) =====
create table if not exists public.ag_setores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 60),
  created_at timestamptz not null default now(),
  unique (user_id, nome)
);

-- ===== ag_demandas =====
-- posicao: ordem de prioridade dentro da coluna do Kanban (menor = mais prioritária).
create table if not exists public.ag_demandas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 200),
  descricao text check (char_length(descricao) <= 2000),
  setor text check (char_length(setor) <= 60),
  status text not null default 'nao_iniciada' check (status in ('nao_iniciada', 'em_andamento', 'concluida')),
  prazo date,
  entrega_real date,
  posicao int not null default 0,
  origem_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, origem_id)
);

create index if not exists ag_demandas_user_status_idx on public.ag_demandas (user_id, status, posicao);

-- ===== ag_subdemandas =====
create table if not exists public.ag_subdemandas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  demanda_id uuid not null references public.ag_demandas (id) on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 200),
  responsavel_id uuid references public.ag_colegas (id) on delete set null,
  feita boolean not null default false,
  feita_em timestamptz,
  posicao int not null default 0,
  origem_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, origem_id)
);

create index if not exists ag_subdemandas_demanda_idx on public.ag_subdemandas (demanda_id, posicao);
create index if not exists ag_subdemandas_user_idx on public.ag_subdemandas (user_id);

-- ===== ag_demanda_responsaveis: quem participa de cada demanda =====
create table if not exists public.ag_demanda_responsaveis (
  demanda_id uuid not null references public.ag_demandas (id) on delete cascade,
  colega_id uuid not null references public.ag_colegas (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (demanda_id, colega_id)
);

create index if not exists ag_demanda_resp_user_idx on public.ag_demanda_responsaveis (user_id);
create index if not exists ag_demanda_resp_colega_idx on public.ag_demanda_responsaveis (colega_id);

-- ===== updated_at automático =====
drop trigger if exists ag_colegas_set_updated_at on public.ag_colegas;
create trigger ag_colegas_set_updated_at before update on public.ag_colegas
  for each row execute function public.set_updated_at();

drop trigger if exists ag_demandas_set_updated_at on public.ag_demandas;
create trigger ag_demandas_set_updated_at before update on public.ag_demandas
  for each row execute function public.set_updated_at();

drop trigger if exists ag_subdemandas_set_updated_at on public.ag_subdemandas;
create trigger ag_subdemandas_set_updated_at before update on public.ag_subdemandas
  for each row execute function public.set_updated_at();

-- ===== RLS =====
alter table public.ag_colegas enable row level security;
alter table public.ag_setores enable row level security;
alter table public.ag_demandas enable row level security;
alter table public.ag_subdemandas enable row level security;
alter table public.ag_demanda_responsaveis enable row level security;

-- ag_colegas
drop policy if exists "ag_colegas_select" on public.ag_colegas;
drop policy if exists "ag_colegas_insert" on public.ag_colegas;
drop policy if exists "ag_colegas_update" on public.ag_colegas;
drop policy if exists "ag_colegas_delete" on public.ag_colegas;
create policy "ag_colegas_select" on public.ag_colegas for select using (user_id = (select auth.uid()));
create policy "ag_colegas_insert" on public.ag_colegas for insert with check (user_id = (select auth.uid()));
create policy "ag_colegas_update" on public.ag_colegas for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ag_colegas_delete" on public.ag_colegas for delete using (user_id = (select auth.uid()));

-- ag_setores
drop policy if exists "ag_setores_select" on public.ag_setores;
drop policy if exists "ag_setores_insert" on public.ag_setores;
drop policy if exists "ag_setores_update" on public.ag_setores;
drop policy if exists "ag_setores_delete" on public.ag_setores;
create policy "ag_setores_select" on public.ag_setores for select using (user_id = (select auth.uid()));
create policy "ag_setores_insert" on public.ag_setores for insert with check (user_id = (select auth.uid()));
create policy "ag_setores_update" on public.ag_setores for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ag_setores_delete" on public.ag_setores for delete using (user_id = (select auth.uid()));

-- ag_demandas
drop policy if exists "ag_demandas_select" on public.ag_demandas;
drop policy if exists "ag_demandas_insert" on public.ag_demandas;
drop policy if exists "ag_demandas_update" on public.ag_demandas;
drop policy if exists "ag_demandas_delete" on public.ag_demandas;
create policy "ag_demandas_select" on public.ag_demandas for select using (user_id = (select auth.uid()));
create policy "ag_demandas_insert" on public.ag_demandas for insert with check (user_id = (select auth.uid()));
create policy "ag_demandas_update" on public.ag_demandas for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ag_demandas_delete" on public.ag_demandas for delete using (user_id = (select auth.uid()));

-- ag_subdemandas (a demanda e o responsável também precisam ser do próprio usuário)
drop policy if exists "ag_subdemandas_select" on public.ag_subdemandas;
drop policy if exists "ag_subdemandas_insert" on public.ag_subdemandas;
drop policy if exists "ag_subdemandas_update" on public.ag_subdemandas;
drop policy if exists "ag_subdemandas_delete" on public.ag_subdemandas;
create policy "ag_subdemandas_select" on public.ag_subdemandas for select using (user_id = (select auth.uid()));
create policy "ag_subdemandas_insert" on public.ag_subdemandas for insert with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.ag_demandas d where d.id = demanda_id and d.user_id = (select auth.uid()))
  and (responsavel_id is null or exists (select 1 from public.ag_colegas c where c.id = responsavel_id and c.user_id = (select auth.uid())))
);
create policy "ag_subdemandas_update" on public.ag_subdemandas for update
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.ag_demandas d where d.id = demanda_id and d.user_id = (select auth.uid()))
    and (responsavel_id is null or exists (select 1 from public.ag_colegas c where c.id = responsavel_id and c.user_id = (select auth.uid())))
  );
create policy "ag_subdemandas_delete" on public.ag_subdemandas for delete using (user_id = (select auth.uid()));

-- ag_demanda_responsaveis
drop policy if exists "ag_demanda_resp_select" on public.ag_demanda_responsaveis;
drop policy if exists "ag_demanda_resp_insert" on public.ag_demanda_responsaveis;
drop policy if exists "ag_demanda_resp_update" on public.ag_demanda_responsaveis;
drop policy if exists "ag_demanda_resp_delete" on public.ag_demanda_responsaveis;
create policy "ag_demanda_resp_select" on public.ag_demanda_responsaveis for select using (user_id = (select auth.uid()));
create policy "ag_demanda_resp_insert" on public.ag_demanda_responsaveis for insert with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.ag_demandas d where d.id = demanda_id and d.user_id = (select auth.uid()))
  and exists (select 1 from public.ag_colegas c where c.id = colega_id and c.user_id = (select auth.uid()))
);
create policy "ag_demanda_resp_update" on public.ag_demanda_responsaveis for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ag_demanda_resp_delete" on public.ag_demanda_responsaveis for delete using (user_id = (select auth.uid()));

-- ===== Permissões da API (a RLS acima continua restringindo cada usuário aos próprios dados) =====
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.ag_colegas to authenticated;
grant select, insert, update, delete on public.ag_setores to authenticated;
grant select, insert, update, delete on public.ag_demandas to authenticated;
grant select, insert, update, delete on public.ag_subdemandas to authenticated;
grant select, insert, update, delete on public.ag_demanda_responsaveis to authenticated;
