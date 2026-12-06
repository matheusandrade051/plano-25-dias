-- Aniversariantes (cadastrados em Ajustes): lembrete no app e presente agendado nas Finanças.
-- Rode no SQL Editor do Supabase depois do 0011. É idempotente.

create table if not exists public.ag_aniversarios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 80),
  dia int not null check (dia between 1 and 31),
  mes int not null check (mes between 1 and 12),
  -- Ano de nascimento (opcional): para mostrar quantos anos a pessoa faz.
  ano int check (ano is null or ano between 1900 and 2100),
  -- Quanto pretende gastar no presente (opcional).
  presente numeric(12,2) check (presente is null or (presente >= 0 and presente < 10000000)),
  obs text check (obs is null or char_length(obs) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ag_aniversarios_user_idx on public.ag_aniversarios (user_id, mes, dia);

drop trigger if exists ag_aniversarios_set_updated_at on public.ag_aniversarios;
create trigger ag_aniversarios_set_updated_at before update on public.ag_aniversarios
  for each row execute function public.set_updated_at();

alter table public.ag_aniversarios enable row level security;

drop policy if exists "ag_aniversarios_select" on public.ag_aniversarios;
drop policy if exists "ag_aniversarios_insert" on public.ag_aniversarios;
drop policy if exists "ag_aniversarios_update" on public.ag_aniversarios;
drop policy if exists "ag_aniversarios_delete" on public.ag_aniversarios;
create policy "ag_aniversarios_select" on public.ag_aniversarios for select using (user_id = (select auth.uid()));
create policy "ag_aniversarios_insert" on public.ag_aniversarios for insert with check (user_id = (select auth.uid()));
create policy "ag_aniversarios_update" on public.ag_aniversarios for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "ag_aniversarios_delete" on public.ag_aniversarios for delete using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.ag_aniversarios to authenticated;
