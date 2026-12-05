-- Plano 25 Dias — limites de tamanho nos campos de texto livre
-- Rode este arquivo no SQL Editor do Supabase (depois do 0001_init.sql).
-- É idempotente: pode ser executado mais de uma vez sem erro.
--
-- Atenção: se já existir texto com mais de 200 caracteres, o "add constraint"
-- falha. Confira antes com:
--   select count(*) from public.weight_logs   where char_length(note) > 200;
--   select count(*) from public.meals         where char_length(description) > 200;
--   select count(*) from public.daily_checklist where char_length(note) > 200;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'weight_logs_note_max_200' and conrelid = 'public.weight_logs'::regclass
  ) then
    alter table public.weight_logs
      add constraint weight_logs_note_max_200 check (char_length(note) <= 200);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'meals_description_max_200' and conrelid = 'public.meals'::regclass
  ) then
    alter table public.meals
      add constraint meals_description_max_200 check (char_length(description) <= 200);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'daily_checklist_note_max_200' and conrelid = 'public.daily_checklist'::regclass
  ) then
    alter table public.daily_checklist
      add constraint daily_checklist_note_max_200 check (char_length(note) <= 200);
  end if;
end;
$$;
