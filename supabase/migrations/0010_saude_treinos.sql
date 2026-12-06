-- Minha Saúde — Treinos: treinos do usuário (A, B, C...), exercícios de cada treino e registro de cargas.
-- O catálogo de exercícios fica no código (src/lib/saude/exercicios.ts); aqui guardamos só o slug.
-- Rode no SQL Editor do Supabase depois do 0009. É idempotente.

create table if not exists public.sd_treinos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 60),
  foco text check (foco is null or char_length(foco) <= 120),
  posicao int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sd_treinos_user_idx on public.sd_treinos (user_id, posicao);

create table if not exists public.sd_treino_itens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  treino_id uuid not null references public.sd_treinos (id) on delete cascade,
  exercicio text not null check (exercicio ~ '^[a-z0-9-]{1,60}$'),
  series int not null default 3 check (series between 1 and 10),
  reps text not null default '10-12' check (char_length(btrim(reps)) between 1 and 20),
  descanso_seg int not null default 90 check (descanso_seg between 0 and 600),
  carga_kg numeric(6,2) check (carga_kg is null or (carga_kg >= 0 and carga_kg <= 1000)),
  obs text check (obs is null or char_length(obs) <= 200),
  posicao int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sd_treino_itens_treino_idx on public.sd_treino_itens (treino_id, posicao);
create index if not exists sd_treino_itens_user_idx on public.sd_treino_itens (user_id);

create table if not exists public.sd_cargas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exercicio text not null check (exercicio ~ '^[a-z0-9-]{1,60}$'),
  data date not null default current_date,
  carga_kg numeric(6,2) not null check (carga_kg >= 0 and carga_kg <= 1000),
  reps int not null check (reps between 1 and 100),
  series int not null default 1 check (series between 1 and 20),
  created_at timestamptz not null default now()
);
create index if not exists sd_cargas_user_ex_idx on public.sd_cargas (user_id, exercicio, data);

drop trigger if exists sd_treinos_set_updated_at on public.sd_treinos;
create trigger sd_treinos_set_updated_at before update on public.sd_treinos
  for each row execute function public.set_updated_at();
drop trigger if exists sd_treino_itens_set_updated_at on public.sd_treino_itens;
create trigger sd_treino_itens_set_updated_at before update on public.sd_treino_itens
  for each row execute function public.set_updated_at();

alter table public.sd_treinos enable row level security;
alter table public.sd_treino_itens enable row level security;
alter table public.sd_cargas enable row level security;

drop policy if exists "sd_treinos_select" on public.sd_treinos;
drop policy if exists "sd_treinos_insert" on public.sd_treinos;
drop policy if exists "sd_treinos_update" on public.sd_treinos;
drop policy if exists "sd_treinos_delete" on public.sd_treinos;
create policy "sd_treinos_select" on public.sd_treinos for select using (user_id = (select auth.uid()));
create policy "sd_treinos_insert" on public.sd_treinos for insert with check (user_id = (select auth.uid()));
create policy "sd_treinos_update" on public.sd_treinos for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "sd_treinos_delete" on public.sd_treinos for delete using (user_id = (select auth.uid()));

-- Itens: o treino-pai também precisa ser do próprio usuário.
drop policy if exists "sd_treino_itens_select" on public.sd_treino_itens;
drop policy if exists "sd_treino_itens_insert" on public.sd_treino_itens;
drop policy if exists "sd_treino_itens_update" on public.sd_treino_itens;
drop policy if exists "sd_treino_itens_delete" on public.sd_treino_itens;
create policy "sd_treino_itens_select" on public.sd_treino_itens for select using (user_id = (select auth.uid()));
create policy "sd_treino_itens_insert" on public.sd_treino_itens for insert with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.sd_treinos t where t.id = treino_id and t.user_id = (select auth.uid()))
);
create policy "sd_treino_itens_update" on public.sd_treino_itens for update
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.sd_treinos t where t.id = treino_id and t.user_id = (select auth.uid()))
  );
create policy "sd_treino_itens_delete" on public.sd_treino_itens for delete using (user_id = (select auth.uid()));

drop policy if exists "sd_cargas_select" on public.sd_cargas;
drop policy if exists "sd_cargas_insert" on public.sd_cargas;
drop policy if exists "sd_cargas_update" on public.sd_cargas;
drop policy if exists "sd_cargas_delete" on public.sd_cargas;
create policy "sd_cargas_select" on public.sd_cargas for select using (user_id = (select auth.uid()));
create policy "sd_cargas_insert" on public.sd_cargas for insert with check (user_id = (select auth.uid()));
create policy "sd_cargas_update" on public.sd_cargas for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "sd_cargas_delete" on public.sd_cargas for delete using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.sd_treinos to authenticated;
grant select, insert, update, delete on public.sd_treino_itens to authenticated;
grant select, insert, update, delete on public.sd_cargas to authenticated;
