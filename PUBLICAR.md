# Roteiro de publicação

Passo a passo para colocar o app (Agenda + Plano 25 dias) no ar e instalar no celular.
Tudo em planos gratuitos: **GitHub**, **Supabase (Free)** e **Vercel (Hobby)**.
Os comandos são para o **PowerShell**, dentro da pasta do projeto.

> Segurança: nenhuma chave, senha ou token vai para arquivo versionado. As únicas variáveis do app são
> `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (a chave `anon` é pública por projeto; quem protege os dados é a RLS).
> A chave `service_role` **nunca** é usada neste projeto: não a copie para lugar nenhum.

---

## 0. Ferramentas (uma vez)

| Ferramenta | Instalação | Conferir |
|---|---|---|
| Node.js 20 ou mais novo | `winget install OpenJS.NodeJS.LTS` (pede permissão de administrador) | `node -v` |
| GitHub CLI (opcional) | `winget install GitHub.cli` | `gh --version` |
| Vercel CLI (opcional) | não precisa instalar: `npx vercel ...` | `npx vercel --version` |
| Supabase CLI (opcional) | não precisa instalar: `npx supabase ...` | `npx supabase --version` |

Feche e abra o terminal depois de instalar (o PATH só atualiza em terminal novo). Depois:

```powershell
npm install
npm run typecheck ; npm run lint ; npm test ; npm run build
```

Os quatro devem terminar sem erro antes de publicar.

---

## 1. Supabase (banco e login)

Use o projeto que o app já usa (plano **Free**, região São Paulo). Se for criar do zero: <https://supabase.com> → **New project** → plano **Free**.

### 1.1 Chaves
**Project Settings → API**: copie **Project URL** e **anon public key** (usadas no passo 3 e no `.env.local`).

### 1.2 Rodar as migrations, na ordem
No **SQL Editor → New query**, cole o conteúdo de cada arquivo de `supabase/migrations/` e clique **Run**:

1. `0001_init.sql` — **só uma vez** (se o app do Plano 25 dias já funciona, ele já foi rodado: pule).
2. `0002_limites_texto.sql` — pode repetir.
3. `0003_add_water.sql` — pode repetir.
4. `0004_agenda_demandas.sql` — colegas, setores, demandas, subdemandas e responsáveis.
5. `0005_agenda_rotina_metas.sql` — rotina da semana, metas e submetas.
6. `0006_agenda_financas.sql` — finanças antigas (removidas pela 0009).
7. `0007_agenda_favoritos.sql` — atalhos da aba Favoritos.
8. `0008_fin_listas.sql` — finanças estilo To Do (listas e despesas).
9. `0009_remove_fin_antigo.sql` — apaga as finanças antigas (visão mensal) e os dados delas.
10. `0010_saude_treinos.sql` — Minha Saúde: treinos, exercícios dos treinos e registro de cargas.
11. `0011_saude_revisoes.sql` — agendamentos de saúde (listas e itens).
12. `0012_aniversarios.sql` — aniversariantes.

Os arquivos 0002 a 0012 são idempotentes (rodar de novo não dá erro nem apaga dados).

Conferência: **Table Editor** deve listar `ag_colegas`, `ag_setores`, `ag_demandas`, `ag_subdemandas`, `ag_demanda_responsaveis`,
`ag_rotina_blocos`, `ag_metas`, `ag_submetas`, `ag_favoritos`, `ag_fin_listas`, `ag_fin_itens`, `sd_treinos`, `sd_treino_itens`, `sd_cargas`, `sd_rev_listas`, `sd_rev_itens` e `ag_aniversarios`, todas com o selo **RLS enabled**.

<details>
<summary>Alternativa pela linha de comando (supabase CLI)</summary>

```powershell
npx supabase login
npx supabase link --project-ref SEU-PROJECT-REF      # o "ref" é o trecho antes de .supabase.co na Project URL
# O banco já tem 0001 a 0003 aplicados pelo SQL Editor: marque-os como aplicados antes de empurrar os novos.
npx supabase migration repair --status applied 0001 0002 0003
npx supabase db push
```

Se preferir não arriscar, use o SQL Editor (acima).
</details>

### 1.3 Autenticação
**Authentication → URL Configuration**:
- **Site URL:** o endereço da Vercel (passo 3), ex.: `https://seu-app.vercel.app`.
- **Redirect URLs:** `http://localhost:3000/**` e `https://seu-app.vercel.app/**`.

**Authentication → Providers → Email** deve estar ativado.
O usuário do dono já existe (**Authentication → Users**). Depois de entrar, defina a senha em **Ajustes → Senha de acesso**.

---

## 2. GitHub

O repositório já está ligado ao remote `origin` (`https://github.com/matheusandrade051/plano-25-dias.git`).

```powershell
git status                                  # deve estar limpo
git push -u origin unificar-agenda          # envia a branch (nunca use --force)
```

Depois, **uma** das duas formas de levar para a `main`:

- **Pela web (recomendado):** no GitHub, abra o aviso "Compare & pull request" da branch `unificar-agenda`, confira e clique em **Merge**.
- **Pelo terminal:**
  ```powershell
  git checkout main
  git merge --no-ff unificar-agenda
  git push origin main
  ```

> A `main` do GitHub tinha o commit `137eab8` (tela de senha) que não existia no repositório local. Ele já foi incorporado à branch `unificar-agenda`
> (merge `a176926`), então o `push` é um avanço normal, sem sobrescrever nada.

Login no GitHub pelo terminal (se pedir): `gh auth login` (escolha **GitHub.com → HTTPS → Login with a web browser**).

---

## 3. Vercel

### Pelo site (mais simples)
1. <https://vercel.com> → entre com o GitHub (plano **Hobby**).
2. **Add New → Project** → importe `plano-25-dias`. O framework (Next.js) é detectado; o `vercel.json` já define região (gru1) e cabeçalhos de segurança.
3. **Environment Variables** (Production, Preview e Development):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. **Deploy**. Copie o endereço (`https://....vercel.app`) e volte ao passo 1.3 para ajustar **Site URL** e **Redirect URLs**.

A cada `git push` na `main`, a Vercel publica sozinha.

### Pela linha de comando
```powershell
npx vercel login
npx vercel link
npx vercel env add NEXT_PUBLIC_SUPABASE_URL production
npx vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
npx vercel --prod
```

---

## 4. Importar os dados do app antigo (uma vez, feito pelo dono)

Faça **depois** das migrations. A pasta `dados` do app antigo fica **fora** deste repositório; o script recusa pastas dentro dele.
Fotos dos colegas **não** são migradas (o app usa avatar com iniciais) e a senha das Finanças do app antigo não é lida.

```powershell
# 1) Ensaio: só valida e mostra contagens e problemas. Não grava nada.
npm run importar:agenda -- --origem "C:\...\PROJETO AGENDA MATHEUS\dados"

# 2) Gravar de verdade (e-mail e senha do SEU usuário do app, só nesta janela do terminal):
$env:AGENDA_EMAIL = "voce@exemplo.com"
$env:AGENDA_SENHA = Read-Host "Senha"
npm run importar:agenda -- --origem "C:\...\PROJETO AGENDA MATHEUS\dados" --aplicar

# 3) Limpe as variáveis da sessão:
Remove-Item Env:AGENDA_EMAIL, Env:AGENDA_SENHA
```

Rodar de novo é seguro: entra só o que ainda não existe (compara pelo id antigo). O que você editou no app nunca é sobrescrito.
O `.env.local` precisa ter as duas variáveis do Supabase (o script lê por `--env-file=.env.local`).

---

## 5. Instalar no celular

- **Android (Chrome):** abra o endereço da Vercel → menu **⋮** → **Instalar app**.
- **iPhone (Safari):** abra o endereço no **Safari** → **Compartilhar** → **Adicionar à Tela de Início**.

O app abre direto na **Agenda**; o alternador no topo troca para o **Plano 25 dias**. Pode ser necessário entrar de novo uma vez depois de instalar (principalmente no iPhone).

---

## 6. Conferência final

- [ ] `npm run typecheck`, `npm run lint`, `npm test` e `npm run build` sem erro.
- [ ] Migrations 0001 a 0008 aplicadas; tabelas `ag_*` com RLS ativa.
- [ ] `.env.local` **não** está no Git (`git ls-files | Select-String ".env"` mostra só `.env.example`).
- [ ] Variáveis cadastradas na Vercel; **Site URL** e **Redirect URLs** do Supabase com o endereço da Vercel.
- [ ] Login funciona; telas Demandas, Rotina, Metas e Finanças abrem; criar e excluir um registro de teste funciona.
- [ ] Importação feita (dry-run e depois `--aplicar`) e conferida na tela.
- [ ] A chave `service_role` não aparece em nenhum arquivo nem na Vercel.
