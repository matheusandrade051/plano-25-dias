-- Minha Saúde — Agendamentos (revisões de saúde) no estilo To Do: listas e itens (consultas/exames).
-- Rode no SQL Editor do Supabase depois do 0010. É idempotente.

create table if not exists public.sd_rev_listas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 80),
  posicao int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sd_rev_listas_user_idx on public.sd_rev_listas (user_id, posicao);

create table if not exists public.sd_rev_itens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lista_id uuid not null references public.sd_rev_listas (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 120),
  data date,
  obs text check (obs is null or char_length(obs) <= 200),
  feito boolean not null default false,
  importante boolean not null default false,
  posicao int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sd_rev_itens_lista_idx on public.sd_rev_itens (lista_id, posicao);
create index if not exists sd_rev_itens_user_idx on public.sd_rev_itens (user_id);

drop trigger if exists sd_rev_listas_set_updated_at on public.sd_rev_listas;
create trigger sd_rev_listas_set_updated_at before update on public.sd_rev_listas
  for each row execute function public.set_updated_at();
drop trigger if exists sd_rev_itens_set_updated_at on public.sd_rev_itens;
create trigger sd_rev_itens_set_updated_at before update on public.sd_rev_itens
  for each row execute function public.set_updated_at();

alter table public.sd_rev_listas enable row level security;
alter table public.sd_rev_itens enable row level security;

drop policy if exists "sd_rev_listas_select" on public.sd_rev_listas;
drop policy if exists "sd_rev_listas_insert" on public.sd_rev_listas;
drop policy if exists "sd_rev_listas_update" on public.sd_rev_listas;
drop policy if exists "sd_rev_listas_delete" on public.sd_rev_listas;
create policy "sd_rev_listas_select" on public.sd_rev_listas for select using (user_id = (select auth.uid()));
create policy "sd_rev_listas_insert" on public.sd_rev_listas for insert with check (user_id = (select auth.uid()));
create policy "sd_rev_listas_update" on public.sd_rev_listas for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "sd_rev_listas_delete" on public.sd_rev_listas for delete using (user_id = (select auth.uid()));

-- Itens: a lista-pai também precisa ser do próprio usuário.
drop policy if exists "sd_rev_itens_select" on public.sd_rev_itens;
drop policy if exists "sd_rev_itens_insert" on public.sd_rev_itens;
drop policy if exists "sd_rev_itens_update" on public.sd_rev_itens;
drop policy if exists "sd_rev_itens_delete" on public.sd_rev_itens;
create policy "sd_rev_itens_select" on public.sd_rev_itens for select using (user_id = (select auth.uid()));
create policy "sd_rev_itens_insert" on public.sd_rev_itens for insert with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.sd_rev_listas l where l.id = lista_id and l.user_id = (select auth.uid()))
);
create policy "sd_rev_itens_update" on public.sd_rev_itens for update
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.sd_rev_listas l where l.id = lista_id and l.user_id = (select auth.uid()))
  );
create policy "sd_rev_itens_delete" on public.sd_rev_itens for delete using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.sd_rev_listas to authenticated;
grant select, insert, update, delete on public.sd_rev_itens to authenticated;
