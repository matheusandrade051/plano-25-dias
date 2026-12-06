-- Agenda — Rotina da semana e Metas (com submetas)
-- Rode este arquivo no SQL Editor do Supabase (depois do 0004).
-- É idempotente: pode ser executado mais de uma vez sem erro.
-- Depende de public.set_updated_at(), criada no 0001_init.sql.

-- ===== ag_rotina_blocos: um bloco de horário em um dia da semana =====
-- dia: 0 = segunda ... 6 = domingo (mesma convenção do app antigo).
create table if not exists public.ag_rotina_blocos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  dia smallint not null check (dia between 0 and 6),
  inicio time not null,
  fim time not null,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 100),
  categoria text not null default 'Outros'
    check (categoria in ('Trabalho', 'Reunião', 'Estudo', 'Treino', 'Refeição', 'Pessoal', 'Descanso', 'Outros')),
  origem_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (inicio < fim),
  unique (user_id, origem_id)
);

create index if not exists ag_rotina_blocos_user_dia_idx on public.ag_rotina_blocos (user_id, dia, inicio);

-- ===== ag_metas =====
create table if not exists public.ag_metas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 200),
  categoria text not null default 'Outros'
    check (categoria in ('Carreira', 'Finanças', 'Estudos', 'Saúde', 'Pessoal', 'Família', 'Outros')),
  prazo date,
  concluida boolean not null default false,
  origem_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, origem_id)
);

create index if not exists ag_metas_user_idx on public.ag_metas (user_id, prazo);

-- ===== ag_submetas =====
create table if not exists public.ag_submetas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meta_id uuid not null references public.ag_metas (id) on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 200),
  prazo date,
  concluida boolean not null default false,
  posicao int not null default 0,
  origem_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, origem_id)
);

create index if not exists ag_submetas_meta_idx on public.ag_submetas (meta_id, posicao);
create index if not exists ag_submetas_user_idx on public.ag_submetas (user_id);

-- ===== updated_at automático =====
drop trigger if exists ag_rotina_blocos_set_updated_at on public.ag_rotina_blocos;
create trigger ag_rotina_blocos_set_updated_at before update on public.ag_rotina_blocos
  for each row execute function public.set_updated_at();

drop trigger if exists ag_metas_set_updated_at on public.ag_metas;
create trigger ag_metas_set_updated_at before update on public.ag_metas
  for each row execute function public.set_updated_at();

drop trigger if exists ag_submetas_set_updated_at on public.ag_submetas;
create trigger ag_submetas_set_updated_at before update on public.ag_submetas
  for each row execute function public.set_updated_at();

-- ===== RLS =====
alter table public.ag_rotina_blocos enable row level security;
alter table public.ag_metas enable row level security;
alter table public.ag_submetas enable row level security;

-- ag_rotina_blocos
drop policy if exists "ag_rotina_blocos_select" on public.ag_rotina_blocos;
drop policy if exists "ag_rotina_blocos_insert" on public.ag_rotina_blocos;
drop policy if exists "ag_rotina_blocos_update" on public.ag_rotina_blocos;
drop policy if exists "ag_rotina_blocos_delete" on public.ag_rotina_blocos;
create policy "ag_rotina_blocos_select" on public.ag_rotina_blocos for select using (user_id = (select auth.uid()));
create policy "ag_rotina_blocos_insert" on public.ag_rotina_blocos for insert with check (user_id = (select auth.uid()));
create policy "ag_rotina_blocos_update" on public.ag_rotina_blocos for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ag_rotina_blocos_delete" on public.ag_rotina_blocos for delete using (user_id = (select auth.uid()));

-- ag_metas
drop policy if exists "ag_metas_select" on public.ag_metas;
drop policy if exists "ag_metas_insert" on public.ag_metas;
drop policy if exists "ag_metas_update" on public.ag_metas;
drop policy if exists "ag_metas_delete" on public.ag_metas;
create policy "ag_metas_select" on public.ag_metas for select using (user_id = (select auth.uid()));
create policy "ag_metas_insert" on public.ag_metas for insert with check (user_id = (select auth.uid()));
create policy "ag_metas_update" on public.ag_metas for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ag_metas_delete" on public.ag_metas for delete using (user_id = (select auth.uid()));

-- ag_submetas (a meta-pai também precisa ser do próprio usuário)
drop policy if exists "ag_submetas_select" on public.ag_submetas;
drop policy if exists "ag_submetas_insert" on public.ag_submetas;
drop policy if exists "ag_submetas_update" on public.ag_submetas;
drop policy if exists "ag_submetas_delete" on public.ag_submetas;
create policy "ag_submetas_select" on public.ag_submetas for select using (user_id = (select auth.uid()));
create policy "ag_submetas_insert" on public.ag_submetas for insert with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.ag_metas m where m.id = meta_id and m.user_id = (select auth.uid()))
);
create policy "ag_submetas_update" on public.ag_submetas for update
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.ag_metas m where m.id = meta_id and m.user_id = (select auth.uid()))
  );
create policy "ag_submetas_delete" on public.ag_submetas for delete using (user_id = (select auth.uid()));

-- ===== Permissões da API =====
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.ag_rotina_blocos to authenticated;
grant select, insert, update, delete on public.ag_metas to authenticated;
grant select, insert, update, delete on public.ag_submetas to authenticated;
