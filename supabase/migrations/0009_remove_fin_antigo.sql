-- Remove as finanças antigas (visão mensal: categorias, transações e pagamentos por mês).
-- As finanças agora são só as listas no estilo To Do (ag_fin_listas / ag_fin_itens, da 0008).
-- ATENÇÃO: apaga os dados dessas tabelas. Idempotente (pode rodar de novo).
drop table if exists public.ag_fin_pagamentos cascade;
drop table if exists public.ag_fin_transacoes cascade;
drop table if exists public.ag_fin_categorias cascade;
