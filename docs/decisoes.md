# Decisões

Formato: data, decisão, motivo, quem.

| Data | Decisão | Motivo | Quem |
|---|---|---|---|
| 2026-12-06 | Unificar a Agenda dentro do projeto Plano 25 Dias (um app, duas áreas) | Um PWA só no celular, um login, um deploy | Dono (pedido); Claude (execução) |
| 2026-12-06 | Escopo migrado: Demandas+Kanban, Rotina, Metas, Finanças. Fora: gadget pywebview, Outlook/.ics, e-mail pelo Outlook, Streamlit, Reuniões | Só o que faz sentido no celular; Reuniões foi removida de propósito no original | Dono |
| 2026-12-06 | Fotos dos colegas não migram nem são versionadas; avatar com iniciais | Dado pessoal (foto) fora do Git e do banco | Dono |
| 2026-12-06 | Prefixo `ag_` nas tabelas novas | Evitar conflito de nomes com as tabelas do Plano (`meals`, `settings`...) | Claude |
| 2026-12-06 | Responsáveis por tabela de ligação (`ag_demanda_responsaveis`) e subdemanda com `responsavel_id`, em vez de nomes em texto | Renomear/remover colega não quebra as demandas (no original era preciso reescrever os nomes) | Claude |
| 2026-12-06 | Prioridade = coluna `posicao` (menor = mais prioritária) com botões subir/descer; sem arrastar | Arrastar é ruim no celular e exigiria biblioteca no cliente | Claude |
| 2026-12-06 | Kanban no celular = uma coluna por vez (abas) + modo lista | Três colunas lado a lado não cabem numa tela de 390 px | Claude |
| 2026-12-06 | Recorrentes de finanças: uma linha + projeção calculada na tela; pago por mês em `ag_fin_pagamentos` | Igual ao original (sem gravar linhas virtuais); pago de recorrente é por mês | Claude |
| 2026-12-06 | Finanças só no estilo To Do; visão mensal antiga e tabelas `ag_fin_categorias/transacoes/pagamentos` apagadas (0009) | Pedido do dono: um só jeito de controlar | Claude |
| 2026-12-06 | Categorias de finanças: se o usuário não tiver nenhuma, os formulários usam a lista padrão do original; botão "Criar categorias padrão" | Funciona de primeira sem semear dados em segredo | Claude |
| 2026-12-06 | Removida a ação "Limpar todas as despesas" do original | Ação destrutiva em massa; no celular o risco de toque errado é maior. Excluir é item a item, com confirmação | Claude (**dono pode pedir de volta**) |
| 2026-12-06 | Importação só insere o que falta; nunca atualiza nem apaga | Rodar de novo (ou depois de editar no app) não destrói nada | Claude |
| 2026-12-06 | Importador em TypeScript (`tsx`), pasta de origem obrigatoriamente fora do repositório, ensaio por padrão | Reaproveita regras de validação e tipos; evita dado real no Git | Claude |
| 2026-12-06 | Merge do `origin/main` (commit `137eab8`, tela de senha) mantendo a versão deste ramo | Funcionalidade igual; a versão nova mantém mensagens de erro genéricas (a antiga repassava `error.message`) | Claude |
| 2026-12-06 | Nome do app: "Agenda e Plano 25 Dias" (curto: "Agenda"); abre em `/agenda` | Reflete as duas áreas sem usar nome pessoal | Claude (**dono pode trocar** em `public/manifest.json` e `src/app/layout.tsx`) |
| 2026-12-06 | Trava extra (PIN) nas Finanças: **não feita**, fica como pendência | O original pedia senha local; aqui o acesso já é protegido por login + RLS. Um PIN de verdade exigiria hash no banco/tabela de tentativas, não é "simples" | Dono decide |
| 2026-12-06 | Cabeçalhos de segurança no `vercel.json`; sem CSP | CSP exigiria nonce para os scripts do Next; fica para depois se necessário | Claude |

## Pendências do dono
- Rodar as migrations 0004 a 0006 no Supabase e importar os dados (PUBLICAR.md).
- Decidir sobre PIN extra para Finanças.
- Decidir se quer de volta "Limpar todas as despesas" (com confirmação forte e cópia de segurança).
- Reuniões/pautas: seguem de fora (removidas de propósito no app antigo).
| 2026-12-06 | Treinos: catálogo no código (slug), só treinos/cargas no banco; fotos do free-exercise-db (Unlicense) copiadas para public/ e animadas por CSS (2 quadros) | Sem custo, sem licença restritiva, funciona offline; vídeos como busca no YouTube (links fixos quebram) | Claude |
| 2026-12-06 | Evolução de carga por dupla progressão (topo da faixa → +2,5 kg superior / +5 kg inferior) e 1RM por Epley | Regra simples, conhecida e testável | Claude |
| 2026-12-06 | Offline: service worker próprio (sem biblioteca) com rede-primeiro para páginas e cache-primeiro para estáticos; gravações offline numa fila no localStorage só para itens das listas To Do (Finanças e Agendamentos), reenviadas na ordem ao voltar a conexão | Server Actions não podem ser repetidas com segurança pelo service worker; a fila no cliente mantém a tela coerente e troca ids provisórios pelos reais | Claude |
