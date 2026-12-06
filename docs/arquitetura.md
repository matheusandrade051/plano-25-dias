# Arquitetura

Visão curta. Para decisões e motivos, veja [decisoes.md](decisoes.md).

## Camadas

```
Navegador / PWA (celular)
   │  Next.js App Router (React 19, Tailwind)
   ▼
src/app/(app)/**/page.tsx          Server Components: leem dados e montam a tela
src/app/(app)/**/actions.ts        Server Actions ("use server"): validam com zod e gravam
src/components/**                  UI (client só onde há estado: formulários, edição inline)
   │
   ├── src/lib/agenda/*.ts         Regras de negócio PURAS (sem banco, sem React): prazos, horas úteis,
   │                               demandas, metas, rotina, finanças, validação, tipos
   ├── src/lib/agenda/data.ts      Leitura (consultas Supabase) usada pelas páginas
   └── src/lib/auth.ts, supabase/* Sessão (cookie via @supabase/ssr) e cliente de servidor
   ▼
Supabase (Postgres + Auth)         RLS em todas as tabelas: cada usuário só enxerga o que é dele
```

Fluxo de uma gravação: formulário → Server Action → `requireUser()` → validação (zod) → `supabase.from(...)` com `user_id` e RLS
→ `revalidatePath("/", "layout")` → a tela é relida. Erros ao usuário são genéricos; o detalhe vai para o log do servidor.

## Rotas

| Rota | Conteúdo |
|---|---|
| `/`, `/peso`, `/alimentacao`, `/historico` | Área **Minha Saúde** (antigo Plano 25 dias) |
| `/treinos` | Meus treinos (`?treino=id`): exercícios com animação, carga atual, sugestão de progressão, registrar carga |
| `/treinos/modelos` | Treinos recomendados para o perfil (ABC, Full body, Superior/Inferior, Cardio); “Usar” copia para os treinos |
| `/treinos/catalogo` | Catálogo (`?grupo=`, `?q=`) com animação, dicas, vídeos e “Adicionar ao treino” |
| `/treinos/exercicio/[slug]` | Execução (animação grande, passo a passo, vídeos), gráfico de evolução e histórico de cargas |
| `/treinos/evolucao` | Resumo de evolução por exercício |
| `/agendamentos` | Agendamentos de saúde estilo To Do (`?lista=id`) |
| `/configuracoes` | Ajustes compartilhados (metas do plano, senha, sair). `?de=agenda` mantém a barra da Agenda |
| `/agenda` | Demandas (quadro/lista); `?aba=`, `?vista=lista`, `?resp=`, `?setor=` |
| `/agenda/demandas/nova`, `/agenda/demandas/[id]` | Criar e editar demanda, subdemandas |
| `/agenda/colegas` | Colegas (responsáveis) |
| `/agenda/rotina` | Rotina; `?dia=0..6` (0 = segunda) |
| `/agenda/metas` | Metas e submetas; `?mostrar=`, `?cat=` |
| `/agenda/financas` | Finanças estilo To Do: listas (receitas) e despesas; `?lista=<id>` |
| `/agenda/favoritos` | Atalhos para sites e apps |
| `/agenda/demandas/exportar` | Gerar Markdown das demandas; `?ids=<id>,<id>` |

O estado de filtros/abas fica na URL (links), então cada tela é leve e funciona como Server Component.

## Offline

- `public/sw.js`: páginas rede-primeiro (cópia salva sem rede), `_next/static`, fotos e ícones cache-primeiro; ao abrir `/login` apaga as páginas salvas. Pré-baixa as telas principais a cada 6 h (`src/components/Offline.tsx`).
- `src/lib/offline/fila.ts` + `executores.ts`: fila de alterações (localStorage) para itens de Finanças e Agendamentos; aplicada por cima dos dados do servidor e enviada em ordem quando volta a internet.

## Banco (migrations 0004 a 0012)

```
ag_colegas ──┐
             ├─< ag_demanda_responsaveis >── ag_demandas ──< ag_subdemandas ── (responsavel_id → ag_colegas)
ag_setores   (lista memorizada; a demanda guarda o nome do setor como texto)

ag_rotina_blocos   (dia 0-6, inicio/fim, categoria)

ag_metas ──< ag_submetas

ag_fin_listas ──< ag_fin_itens  (estilo To Do: receita da lista, despesas com pago/importante)

sd_treinos ──< sd_treino_itens  (exercicio = slug do catálogo em src/lib/saude/exercicios.ts)
sd_cargas  (exercicio, data, carga_kg, reps, series: histórico para a evolução de carga)

sd_rev_listas ──< sd_rev_itens  (consulta/exame: data, obs, feito, importante)
ag_aniversarios  (dia, mes, ano?, presente?; presente vira item em ag_fin_itens com nome "🎁 Presente Nome (dd/mm)")
```

Convenções: `user_id uuid default auth.uid()` + RLS owner-only (select/insert/update/delete); `origem_id` (id no app antigo) com
`unique (user_id, origem_id)` para importação repetível; checks de tamanho de texto; `updated_at` por trigger (`set_updated_at`, da 0001).
Tabelas filhas conferem na própria política de RLS que a linha-pai também é do usuário.

## Regras portadas do app antigo (src/lib/agenda)

| Arquivo | Origem (Python) | O que faz |
|---|---|---|
| `prazos.ts` | `prazos.py` | Situação do prazo (atraso, vence hoje, faltam N dias, entregue antes/depois) |
| `horas-uteis.ts` | `agenda.py` | Horas úteis seg–sex 07:30–17:30; cronograma por subdemanda |
| `demandas.ts` | `app.py` | Status/entrega ao marcar subdemandas, mover de coluna, ritmo de entrega |
| `metas.ts` | `metas.py` | Progresso, meta concluída, selo de prazo, indicadores |
| `rotina.ts` | `rotina.py` | Conflitos, horas por categoria, agora/próximo, deslocar |
| `financas.ts` | `financas.py` | Projeção de recorrentes, KPIs, agregação por categoria |

Testes em `testes/*.test.ts` (`npm test`), com valores calculados à mão a partir das regras originais.

## Importação

`scripts/importar-agenda.ts` + `scripts/agenda/transformar.ts` (pura e testada). Lê JSON de pasta externa, valida, grava só o que não existe
(compara por `origem_id`, nome de colega e tipo+nome de categoria) usando o login do dono (RLS); ensaio é o padrão.
