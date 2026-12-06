import { getSession, getSettings } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { Card, PageHeader, btnDangerCls } from "@/components/ui";
import { PasswordForm } from "@/components/PasswordForm";
import { SettingsForm } from "@/components/SettingsForm";
import { SubmitButton } from "@/components/SubmitButton";
import { signOut } from "./actions";
import { excluirAniversario } from "./aniversarios-actions";
import { carregarAniversarios } from "@/lib/agenda/data";
import { emOrdem, fmtDiaMes, quando } from "@/lib/agenda/aniversarios";
import { fmtBRL } from "@/lib/agenda/fin-listas";
import { AniversarioForm } from "@/components/agenda/Aniversarios";
import { ConfirmForm } from "@/components/agenda/ConfirmForm";
import { iconBtnDangerCls } from "@/components/agenda/ui";

export default async function ConfiguracoesPage() {
  const { supabase, user } = await getSession();
  const settings = await getSettings();
  const hoje = todayISO();
  const aniversarios = emOrdem(await carregarAniversarios(supabase, user.id), hoje);
  return (
    <div className="space-y-3">
      <PageHeader title="Configurações" subtitle="Metas do plano, aniversariantes, senha e conta." />
      <Card>
        <SettingsForm settings={settings} today={todayISO()} />
      </Card>
      <div id="aniversarios" className="scroll-mt-6">
        <Card title={`🎂 Aniversariantes (${aniversarios.length})`}>
          <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
            O app lembra 7 dias antes (em Hoje e em Demandas) e, em Finanças, oferece pôr o presente na lista da quinzena.
          </p>
          <AniversarioForm />
          {aniversarios.length > 0 && (
            <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
              {aniversarios.map((a) => (
                <li key={a.id} className="py-2">
                  <details>
                    <summary className="flex cursor-pointer list-none items-center gap-2 text-sm">
                      <span className="w-12 shrink-0 tabular-nums text-slate-500">{fmtDiaMes(a.dia, a.mes)}</span>
                      <span className="min-w-0 flex-1 truncate font-medium">
                        {a.nome}
                        {a.idade !== null && <span className="font-normal text-slate-500"> · faz {a.idade}</span>}
                      </span>
                      <span className="shrink-0 text-xs text-slate-500">
                        {a.presente ? `${fmtBRL(a.presente)} · ` : ""}
                        {quando(a.dias)}
                      </span>
                      <span className="shrink-0 text-xs text-emerald-600">✎</span>
                    </summary>
                    <div className="mt-2 space-y-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-950/60">
                      <AniversarioForm aniversario={a} />
                      <ConfirmForm action={excluirAniversario} mensagem={`Excluir o aniversário de ${a.nome}?`}>
                        <input type="hidden" name="id" value={a.id} />
                        <button className={`${iconBtnDangerCls} !w-auto px-2`}>🗑 Excluir</button>
                      </ConfirmForm>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card title="Senha de acesso">
        <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">Defina uma senha para entrar com e-mail e senha, sem depender do link por e-mail.</p>
        <PasswordForm />
      </Card>
      <Card title="Conta">
        <p className="mb-3 break-all text-sm text-slate-500 dark:text-slate-400">Conectado como {user.email}</p>
        <form action={signOut}>
          <SubmitButton className={`${btnDangerCls} w-full`} pendingText="Saindo...">
            Sair da conta
          </SubmitButton>
        </form>
      </Card>
    </div>
  );
}
