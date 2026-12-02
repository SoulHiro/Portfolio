"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  criarTarefa,
  excluirSprint,
  excluirTarefa,
  salvarSprint,
  salvarTarefa,
} from "@/modules/projetos/actions/projeto-actions";
import {
  STATUS_TAREFA,
  STATUS_TAREFA_LABEL,
  type StatusTarefa,
} from "@/modules/projetos/constantes";
import {
  areaTexto,
  botaoPrimario,
  campo,
  rotulo,
} from "../../../_components/campos";
import { Modal } from "../../../_components/painel-lateral";

export interface TarefaUI {
  id: string;
  titulo: string;
  status: StatusTarefa;
  sprintId: string | null;
  inicio: string | null;
  fim: string | null;
}

export interface SprintUI {
  id: string;
  nome: string;
  objetivo: string | null;
  inicio: string | null;
  fim: string | null;
}

const botaoExcluir =
  "min-h-11 text-label-md text-muted-foreground underline decoration-border underline-offset-4 hover:text-destructive";

// Criar (tarefa = null) ou editar uma tarefa: título, status, sprint e datas
export function DialogoTarefa({
  projetoId,
  tarefa,
  sprints,
  sprintPadrao,
  statusPadrao = "a_fazer",
  aberto,
  aoMudar,
}: {
  projetoId: string;
  tarefa: TarefaUI | null;
  sprints: SprintUI[];
  sprintPadrao?: string | null;
  statusPadrao?: StatusTarefa;
  aberto: boolean;
  aoMudar: (v: boolean) => void;
}) {
  const [pendente, startTransition] = useTransition();
  const [confirmar, setConfirmar] = useState(false);

  function salvar(form: FormData) {
    const v = (n: string) => String(form.get(n) ?? "");
    const input = {
      titulo: v("titulo"),
      status: v("status") as StatusTarefa,
      sprintId: v("sprintId"),
      inicio: v("inicio"),
      fim: v("fim"),
    };
    startTransition(async () => {
      const r = tarefa
        ? await salvarTarefa(projetoId, tarefa.id, input)
        : await criarTarefa(projetoId, input);
      if (r.ok) {
        toast.success(tarefa ? "Tarefa salva." : "Tarefa criada.");
        aoMudar(false);
      } else toast.error(r.error);
    });
  }

  function excluir() {
    if (!tarefa) return;
    if (!confirmar) {
      setConfirmar(true);
      return;
    }
    startTransition(async () => {
      const r = await excluirTarefa(projetoId, tarefa.id);
      if (r.ok) aoMudar(false);
      else toast.error(r.error);
    });
  }

  return (
    <Modal
      aberto={aberto}
      aoMudar={(v) => {
        setConfirmar(false);
        aoMudar(v);
      }}
      titulo={tarefa ? "Tarefa" : "Nova tarefa"}
    >
      {/* A chave recria o formulário ao trocar de tarefa */}
      <form
        key={tarefa?.id ?? "nova"}
        action={salvar}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="t-titulo" className={rotulo}>
            Tarefa
          </label>
          <input
            id="t-titulo"
            name="titulo"
            required
            maxLength={200}
            defaultValue={tarefa?.titulo}
            // biome-ignore lint/a11y/noAutofocus: o modal abriu para escrever a tarefa
            autoFocus
            className={campo}
          />
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="t-status" className={rotulo}>
              Status
            </label>
            <select
              id="t-status"
              name="status"
              defaultValue={tarefa?.status ?? statusPadrao}
              className={campo}
            >
              {STATUS_TAREFA.map((s) => (
                <option key={s} value={s}>
                  {STATUS_TAREFA_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="t-sprint" className={rotulo}>
              Sprint
            </label>
            <select
              id="t-sprint"
              name="sprintId"
              defaultValue={
                tarefa ? (tarefa.sprintId ?? "") : (sprintPadrao ?? "")
              }
              className={campo}
            >
              <option value="">Sem sprint (backlog)</option>
              {sprints.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="t-inicio" className={rotulo}>
              Início <span className="text-muted-foreground">(opcional)</span>
            </label>
            <input
              id="t-inicio"
              name="inicio"
              type="date"
              defaultValue={tarefa?.inicio ?? ""}
              className={campo}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="t-fim" className={rotulo}>
              Entrega <span className="text-muted-foreground">(opcional)</span>
            </label>
            <input
              id="t-fim"
              name="fim"
              type="date"
              defaultValue={tarefa?.fim ?? ""}
              className={campo}
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          {tarefa ? (
            <button
              type="button"
              onClick={excluir}
              disabled={pendente}
              className={botaoExcluir}
            >
              {confirmar ? "Clique de novo para excluir" : "Excluir tarefa"}
            </button>
          ) : (
            <span />
          )}
          <button type="submit" disabled={pendente} className={botaoPrimario}>
            {pendente ? "Salvando…" : tarefa ? "Salvar" : "Criar tarefa"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// Criar (sprint = null) ou editar uma sprint
export function DialogoSprint({
  projetoId,
  sprint,
  sugestaoNome,
  aberto,
  aoMudar,
}: {
  projetoId: string;
  sprint: SprintUI | null;
  sugestaoNome: string;
  aberto: boolean;
  aoMudar: (v: boolean) => void;
}) {
  const [pendente, startTransition] = useTransition();
  const [confirmar, setConfirmar] = useState(false);

  function salvar(form: FormData) {
    const v = (n: string) => String(form.get(n) ?? "");
    startTransition(async () => {
      const r = await salvarSprint(projetoId, sprint?.id ?? null, {
        nome: v("nome"),
        objetivo: v("objetivo"),
        inicio: v("inicio"),
        fim: v("fim"),
      });
      if (r.ok) {
        toast.success(sprint ? "Sprint salva." : "Sprint criada.");
        aoMudar(false);
      } else toast.error(r.error);
    });
  }

  function excluir() {
    if (!sprint) return;
    if (!confirmar) {
      setConfirmar(true);
      return;
    }
    startTransition(async () => {
      const r = await excluirSprint(projetoId, sprint.id);
      if (r.ok) {
        toast.success("Sprint excluída. As tarefas foram para o backlog.");
        aoMudar(false);
      } else toast.error(r.error);
    });
  }

  return (
    <Modal
      aberto={aberto}
      aoMudar={(v) => {
        setConfirmar(false);
        aoMudar(v);
      }}
      titulo={sprint ? "Sprint" : "Nova sprint"}
    >
      <form
        key={sprint?.id ?? "nova"}
        action={salvar}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="s-nome" className={rotulo}>
            Nome
          </label>
          <input
            id="s-nome"
            name="nome"
            required
            maxLength={80}
            defaultValue={sprint?.nome ?? sugestaoNome}
            className={campo}
          />
        </div>
        <div className="grid grid-cols-2 gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="s-inicio" className={rotulo}>
              Início
            </label>
            <input
              id="s-inicio"
              name="inicio"
              type="date"
              defaultValue={sprint?.inicio ?? ""}
              className={campo}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="s-fim" className={rotulo}>
              Fim
            </label>
            <input
              id="s-fim"
              name="fim"
              type="date"
              defaultValue={sprint?.fim ?? ""}
              className={campo}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="s-objetivo" className={rotulo}>
            Objetivo <span className="text-muted-foreground">(opcional)</span>
          </label>
          <textarea
            id="s-objetivo"
            name="objetivo"
            rows={2}
            maxLength={500}
            placeholder="O que precisa estar pronto no fim desta sprint"
            defaultValue={sprint?.objetivo ?? ""}
            className={areaTexto}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          {sprint ? (
            <button
              type="button"
              onClick={excluir}
              disabled={pendente}
              className={botaoExcluir}
            >
              {confirmar
                ? "Clique de novo: tarefas vão para o backlog"
                : "Excluir sprint"}
            </button>
          ) : (
            <span />
          )}
          <button type="submit" disabled={pendente} className={botaoPrimario}>
            {pendente ? "Salvando…" : sprint ? "Salvar" : "Criar sprint"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
