-- Agenda — Favoritos (atalhos para sites e apps que o dono usa sempre)
-- Rode no SQL Editor do Supabase depois do 0006. É idempotente.
-- Padrões iguais aos das migrations anteriores: user_id default auth.uid(),
-- RLS "só o dono" e limites de tamanho nos textos.

create table if not exists public.ag_favoritos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 60),
  url text not null check (char_length(url) <= 500 and url ~* '^https?://'),
  posicao int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ag_favoritos_user_pos_idx on public.ag_favoritos (user_id, posicao);

drop trigger if exists ag_favoritos_set_updated_at on public.ag_favoritos;
create trigger ag_favoritos_set_updated_at before update on public.ag_favoritos
  for each row execute function public.set_updated_at();

alter table public.ag_favoritos enable row level security;

drop policy if exists "ag_favoritos_select" on public.ag_favoritos;
drop policy if exists "ag_favoritos_insert" on public.ag_favoritos;
drop policy if exists "ag_favoritos_update" on public.ag_favoritos;
drop policy if exists "ag_favoritos_delete" on public.ag_favoritos;
create policy "ag_favoritos_select" on public.ag_favoritos for select using (user_id = (select auth.uid()));
create policy "ag_favoritos_insert" on public.ag_favoritos for insert with check (user_id = (select auth.uid()));
create policy "ag_favoritos_update" on public.ag_favoritos for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ag_favoritos_delete" on public.ag_favoritos for delete using (user_id = (select auth.uid()));
