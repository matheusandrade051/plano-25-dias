# Changelog

Formato: [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Datas no formato AAAA-MM-DD.

## [3.3.0] - 2026-12-07

### Adicionado
- **Agendar no Teams** (`/agenda/demandas/[id]/reuniao`, botão na demanda): define assunto, data, horário e participantes (colegas com e-mail; responsáveis já vêm marcados) e abre o agendador do Teams preenchido. A descrição do convite traz a **pauta com a demanda (status, prazo, responsáveis, progresso) e as subdemandas numeradas**; dá para omitir a descrição, listar só as pendentes e copiar a pauta. Não envia nada sozinho: o envio é feito no Teams. Lógica em `src/lib/agenda/teams.ts`.

## [3.2.0] - 2026-12-06

### Adicionado
- **Modo offline**: service worker (`public/sw.js`) guarda as telas abertas e pré-baixa as principais; sem internet mostra a última cópia (ou `/offline.html`). Em Finanças e Agendamentos, adicionar/marcar/destacar/editar/excluir itens funciona offline: vai para uma fila no aparelho (`src/lib/offline`) e sobe sozinha quando a conexão volta, com aviso no topo. Ações da lista inteira e as demais telas ainda precisam de conexão.

## [3.1.0] - 2026-12-06

### Adicionado
- **Agendamentos de saúde** (`/agendamentos`, abaixo de Treinos): listas estilo To Do de consultas e exames, com data digitada na linha ("Cardiologista 15/03"), situação (atrasado, hoje, esta semana, agendado, sem data), feito, destaque, observação, duplicar para o próximo ciclo e check-up sugerido. Migration `0011_saude_revisoes`.
- **Aniversariantes** em Ajustes: lembrete 7 dias antes em Hoje e Demandas; em Finanças, "🎁 Presentes dos próximos 45 dias" põe o presente como despesa destacada na lista aberta (sem duplicar). Migration `0012_aniversarios`.

## [3.0.0] - 2026-12-06

### Alterado
- O app passa a se chamar **Agenda Tiox**. A área "Plano 25 dias" agora é **Minha Saúde** (no menu do desktop, logo abaixo de Finanças; no celular, no alternador do topo).

### Adicionado
- **Treinos** em Minha Saúde (`/treinos`): treinos recomendados para o perfil (homem, 28 anos, 1,84 m, 98 kg) — ABC, Full body, Superior/Inferior e Cardio de baixo impacto; catálogo com 77 exercícios (animação de execução, passo a passo, vídeos no YouTube em português e inglês, adicionar ao treino); montagem e ajuste dos próprios treinos (séries, reps, descanso, carga, ordem); **evolução de carga** com registro por dia, gráfico (carga e 1RM estimado), histórico e sugestão automática de progressão (dupla progressão).
- Migration `0010_saude_treinos` (`sd_treinos`, `sd_treino_itens`, `sd_cargas`, RLS só do dono).
- Fotos dos exercícios: free-exercise-db (Unlicense / domínio público), em `public/exercicios/`.

## [2.3.0] - 2026-12-06

### Removido
- Finanças antigas (visão mensal, nova transação, categorias e gráficos), junto com os dados: migration `0009_remove_fin_antigo` apaga `ag_fin_categorias`, `ag_fin_transacoes` e `ag_fin_pagamentos`. O importador não lê mais `financas.json`. As finanças agora são só as listas no estilo To Do.

## [2.2.0] - 2026-12-06

### Adicionado
- **Finanças estilo To Do** (`/agenda/financas`): cada receita é uma lista ("Quinzena Dezembro 1835") e as despesas são itens dela ("Água 88"), com círculo de pago, estrela de destaque, edição na linha, totais (receita, despesas, pago, sobra, falta pagar, em caixa), "Pagas" recolhível, duplicar lista (próxima quinzena), limpar pagas e excluir lista. Migration `0008_fin_listas` (tabelas `ag_fin_listas` e `ag_fin_itens`, RLS só do dono).
- Visual enxuto em todo o app, subdemanda em uma linha, adicionar subdemanda no topo, limpar subdemandas, limpar demandas concluídas e **Gerar MD** das demandas.

### Alterado
- A visão mensal antiga (recorrentes, gráficos e categorias) foi para `/agenda/financas/mensal`; os dados continuam os mesmos.

## [2.1.0] - 2026-12-06

### Adicionado
- Layout de **desktop** (telas a partir de 1024 px): menu lateral fixo, Kanban de Demandas em 3 colunas, semana da Rotina em 7 colunas, KPIs em linha e cards em duas colunas em Metas e Finanças. No celular nada muda.
- Aba **Favoritos** (`/agenda/favoritos`): atalhos para sites e apps, com adicionar, editar, remover e reordenar; no desktop aparecem também no menu lateral. Migration `0007_agenda_favoritos` (tabela `ag_favoritos`, RLS só do dono, só aceita http/https).
- No celular: botão **atualizar** ao lado do alternador do topo e gesto de **puxar para baixo** para atualizar (o app instalado não tem o recarregar do navegador).

## [2.0.0] - 2026-12-06 (branch `unificar-agenda`)

Unificação do app de mesa "Agenda Matheus" (Python/Streamlit) com o "Plano 25 Dias": agora é um único PWA.

### Adicionado
- Área **Agenda** em `/agenda`: Demandas (quadro e lista, filtros, prioridade, subdemandas, estimativa em horas úteis, ritmo de entrega, colegas),
  Rotina da semana (conflitos, copiar dia, deslocar horários, horas por categoria), Metas com submetas e Finanças (recorrentes, KPIs, gráficos por categoria, categorias).
- Alternador **Plano 25 dias / Agenda** no topo e barra inferior por área (a área do Plano continua igual).
- Migrations `0004_agenda_demandas`, `0005_agenda_rotina_metas` e `0006_agenda_financas` (tabelas `ag_*`, RLS só do dono, limites de texto, idempotentes).
- Regras de negócio portadas do app antigo em `src/lib/agenda/` (prazos, horas úteis, demandas, metas, rotina, finanças) com 27 testes (`npm test`).
- Script `scripts/importar-agenda.ts` (`npm run importar:agenda`): ensaio por padrão, `--aplicar` grava pela RLS, repetível, sem dados no repositório.
- Tela **Senha de acesso** em Ajustes (pendência antiga; unifica com o commit `137eab8` que só existia no GitHub, agora com mensagens de erro genéricas).
- `vercel.json` (região gru1 e cabeçalhos de segurança), `PUBLICAR.md`, `docs/arquitetura.md`, `docs/decisoes.md`.

### Alterado
- Nome do app e `manifest.json`: "Agenda e Plano 25 Dias" (nome curto "Agenda"); o app abre em `/agenda`.
- `.gitignore` revisado (dados reais do app antigo, `.env*`, `.vercel`, pastas locais do Supabase) e `.env.example` com orientações.
- `package.json`: dependência de desenvolvimento `tsx` e scripts `test` e `importar:agenda`.

### Não migrado (de propósito)
- Gadget lateral (pywebview), Outlook/.ics, e-mail pelo Outlook, Streamlit, Reuniões/pautas (aba removida no original), fotos dos colegas.

## [1.x] - até 2026-12-04
- Plano 25 Dias: Hoje, Peso, Alimentação, Histórico e Configurações; login por e-mail e senha ou link; migrations 0001 a 0003; limpeza e correções de segurança.
