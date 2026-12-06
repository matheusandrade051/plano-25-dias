# Agenda Tiox

App web pessoal (PWA, mobile-first) com **duas áreas** no mesmo login:

- **Minha Saúde** — peso, comida, histórico e **Treinos** de academia (treinos recomendados para o perfil, catálogo de 77 exercícios com animação, dicas e vídeos, montagem dos próprios treinos e evolução de carga com gráfico).
- **Agenda** — Demandas (Kanban/lista com responsáveis e subdemandas), Rotina da semana, Metas (com submetas) e Finanças pessoais (listas no estilo To Do).
  É a migração do antigo app de mesa "Agenda Matheus" (Python/Streamlit) para o celular.

Tudo em português do Brasil, usando apenas planos gratuitos: **Vercel (Hobby)** e **Supabase (Free)**.

**Tecnologias:** Next.js 15 (App Router) + TypeScript, Tailwind CSS, Supabase (Postgres + login por e-mail e senha ou link por e-mail, com RLS), Recharts, zod.

> Para colocar no ar e instalar no celular, siga o **[PUBLICAR.md](PUBLICAR.md)**. Arquitetura em [docs/arquitetura.md](docs/arquitetura.md); decisões em [docs/decisoes.md](docs/decisoes.md); histórico em [CHANGELOG.md](CHANGELOG.md).

---

## O que o app faz

### Área "Plano 25 dias"
- **Hoje:** dia X de 25, peso do dia, barras de calorias e proteína, água (+250/+500 ml), passos, sono e treino do dia.
- **Peso:** registro rápido, gráfico (peso, média de 7 dias e linha da meta), total perdido e marcos (dia 7, 14 e 25).
- **Comida:** refeições por tipo, adicionar/editar/excluir, totais e navegação entre dias.
- **Histórico:** lista por dia e resumo semanal.

### Área "Agenda"
- **Demandas:** quadro por status (Não iniciada, Em andamento, Concluída) ou lista; filtro por responsável e setor; situação do prazo
  (atraso, vence hoje, faltam N dias, entregue antes/depois do prazo); prioridade (subir/descer); mover de coluna (concluir grava a entrega de hoje);
  subdemandas com responsável, prioridade, marcar como feita (a demanda conclui sozinha), mover para outra demanda, estimativa em horas úteis
  (seg–sex, 07:30–17:30) e ritmo de entrega; cadastro de colegas (avatar com iniciais).
- **Rotina:** dia a dia da semana, atividades por categoria com cores, aviso de conflito de horário, "agora/próximo", horas por categoria,
  copiar um dia para outros e deslocar horários.
- **Metas:** metas e submetas com prazo, categoria e progresso; filtros e indicadores (concluídas, progresso médio, atrasadas).
- **Finanças:** navegação por mês, receitas e despesas, recorrentes (mensais, com data final opcional) projetadas nos meses seguintes,
  despesas pagas x projetadas, saldo real e projetado, vínculo de despesa com receita, gráficos e resumo por categoria, categorias e subcategorias.

### Ajustes (compartilhado)
Metas e data de início do plano, **senha de acesso** (para entrar com e-mail e senha) e sair da conta.

---

## Rodar localmente

Pré-requisito: Node.js 20 ou mais novo (`node -v`). Detalhes de instalação no [PUBLICAR.md](PUBLICAR.md).

```powershell
npm install
Copy-Item .env.example .env.local
```

Preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` no `.env.local` (Supabase → Project Settings → API) e rode as migrations
`supabase/migrations/0001` a `0012` no SQL Editor (ordem e detalhes no PUBLICAR.md). Depois:

```powershell
npm run dev
```

Abra <http://localhost:3000>.

| Comando | Para que serve |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run typecheck` | checa os tipos do TypeScript |
| `npm run lint` | verifica o código |
| `npm test` | testes das regras de negócio (prazos, horas úteis, metas, rotina, finanças, importação) |
| `npm run build` | gera a versão de produção |
| `npm run importar:agenda -- --origem <pasta>` | importa os dados do app antigo (ensaio por padrão; `--aplicar` grava) |

---

## Migrar os dados do app antigo

O script `scripts/importar-agenda.ts` lê os JSON de uma pasta **fora** do repositório (`cic.json`, `demandas_cic.json`, `rotina_semana.json`,
`metas.json`, `financas.json`), mostra só contagens e problemas (**ensaio**, padrão) e, com `--aplicar`, grava com o seu usuário (RLS).
É repetível (não duplica e não sobrescreve o que você editou). Fotos dos colegas e a senha das Finanças do app antigo **não** são migradas.
Passo a passo em [PUBLICAR.md, seção 4](PUBLICAR.md).

---

## Observações
- O "hoje" do app usa sempre o fuso **America/Sao_Paulo**.
- Todos os dados são privados: cada tabela tem RLS e só o dono enxerga os próprios registros.
- Mensagens de erro ao usuário são genéricas; o detalhe técnico vai só para o log do servidor.
- O aviso de menos de 1.500 kcal no Plano é um lembrete gentil, não uma orientação médica.
- O app precisa de internet (não há modo offline nesta versão).
- **Pendência (do dono):** trava extra opcional (PIN) para a área de Finanças. O app antigo pedia senha local; aqui o acesso é protegido pelo login.
  Registrado em [docs/decisoes.md](docs/decisoes.md).

---

## Estrutura

```
supabase/migrations/      SQL do banco (0001 a 0012; 0002 a 0012 são idempotentes)
public/                   manifest.json e ícones (PWA)
scripts/                  importar-agenda.ts (CLI) e agenda/transformar.ts (regras de conversão, testadas)
testes/                   testes (node:test via tsx): npm test
docs/                     arquitetura.md e decisoes.md
src/app/(app)/            telas: Plano (/, peso, alimentacao, historico), Agenda (/agenda/...) e configuracoes
src/components/           interface; src/components/agenda/ = componentes da Agenda
src/lib/                  datas, formatação, validação, Supabase; src/lib/agenda/ = regras de negócio da Agenda (funções puras)
vercel.json               região e cabeçalhos de segurança
```
