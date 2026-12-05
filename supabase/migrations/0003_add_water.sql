-- Plano 25 Dias — soma de água atômica
-- Rode este arquivo no SQL Editor do Supabase (depois do 0001 e do 0002).
-- É idempotente (create or replace).
--
-- Antes, o app lia water_ml, somava no servidor e gravava; dois toques rápidos
-- podiam perder um registro. Agora a soma acontece dentro do próprio UPSERT.
--
-- security invoker: roda com as permissões de quem chamou, então a RLS de
-- daily_checklist continua valendo (cada usuário só mexe nas próprias linhas).
-- O resultado é limitado entre 0 e 20000 ml, igual à regra que o app já tinha.

create or replace function public.add_water(p_ml int, p_date date)
returns int
language sql
security invoker
set search_path = ''
as $$
  insert into public.daily_checklist as d (user_id, log_date, water_ml)
  values ((select auth.uid()), p_date, greatest(0, least(20000, p_ml)))
  on conflict (user_id, log_date) do update
    set water_ml = greatest(0, least(20000, d.water_ml + p_ml))
  returning d.water_ml;
$$;

revoke execute on function public.add_water(int, date) from public, anon;
grant execute on function public.add_water(int, date) to authenticated;
