"use client";

import { ChevronDown, ChevronUp, Pencil, X } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  adicionarTarefa,
  excluirTarefa,
  marcarTarefa,
  moverTarefa,
  renomearTarefa,
} from "@/modules/projetos/actions/projeto-actions";
import {
  botaoSecundario,
  campo,
  titulosecao,
} from "../../../_components/campos";

interface Tarefa {
  id: string;
  titulo: string;
  feita: boolean;
}

type Mudanca =
  | { tipo: "marcar"; id: string; feita: boolean }
  | { tipo: "excluir"; id: string }
  | { tipo: "renomear"; id: string; titulo: string }
  | { tipo: "mover"; id: string; direcao: "cima" | "baixo" };

function aplicarMudanca(atual: Tarefa[], m: Mudanca): Tarefa[] {
  switch (m.tipo) {
    case "marcar":
      return atual.map((t) => (t.id === m.id ? { ...t, feita: m.feita } : t));
    case "excluir":
      return atual.filter((t) => t.id !== m.id);
    case "renomear":
      return atual.map((t) => (t.id === m.id ? { ...t, titulo: m.titulo } : t));
    case "mover": {
      const i = atual.findIndex((t) => t.id === m.id);
      const j = m.direcao === "cima" ? i - 1 : i + 1;
      if (i === -1 || j < 0 || j >= atual.length) return atual;
      const nova = [...atual];
      [nova[i], nova[j]] = [nova[j], nova[i]];
      return nova;
    }
  }
}

const botaoIcone =
  "inline-flex size-9 items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30";

export function Checklist({
  projetoId,
  tarefas,
}: {
  projetoId: string;
  tarefas: Tarefa[];
}) {
  const [, startTransition] = useTransition();
  const [lista, aplicar] = useOptimistic(tarefas, aplicarMudanca);
  const [nova, setNova] = useState("");
  const [editando, setEditando] = useState<string | null>(null);
  const [textoEdicao, setTextoEdicao] = useState("");
  const [adicionando, startAdicionar] = useTransition();
  const feitas = lista.filter((t) => t.feita).length;

  // Cada mudança aparece na hora e é desfeita sozinha se o servidor recusar
  function executar(
    m: Mudanca,
    acao: () => Promise<{ ok: true } | { ok: false; error: string }>,
  ) {
    startTransition(async () => {
      aplicar(m);
      const r = await acao();
      if (!r.ok) toast.error(r.error);
    });
  }

  function salvarEdicao(t: Tarefa) {
    const titulo = textoEdicao.trim();
    setEditando(null);
    if (!titulo || titulo === t.titulo) return;
    executar({ tipo: "renomear", id: t.id, titulo }, () =>
      renomearTarefa(projetoId, t.id, titulo),
    );
  }

  function adicionar(e: React.FormEvent) {
    e.preventDefault();
    const titulo = nova.trim();
    if (!titulo) return;
    startAdicionar(async () => {
      const r = await adicionarTarefa(projetoId, titulo);
      if (r.ok) setNova("");
      else toast.error(r.error);
    });
  }

  return (
    <section aria-labelledby="checklist" className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="checklist" className={titulosecao}>
          Checklist
        </h2>
        {lista.length > 0 ? (
          <span className="font-mono text-label-xs text-muted-foreground tabular-nums">
            {feitas}/{lista.length}
          </span>
        ) : null}
      </div>

      {lista.length > 0 ? (
        <div
          className="h-1 overflow-hidden rounded-full bg-foreground/10"
          role="progressbar"
          aria-label="Progresso da checklist"
          aria-valuemin={0}
          aria-valuemax={lista.length}
          aria-valuenow={feitas}
        >
          <div
            className="h-full bg-foreground transition-[width] duration-300 ease-[var(--ease-out)]"
            style={{ width: `${(feitas / lista.length) * 100}%` }}
          />
        </div>
      ) : null}

      <ul className="flex flex-col">
        {lista.map((t, i) => (
          <li
            key={t.id}
            className="group flex items-center gap-1 border-b border-border/60 first:border-t"
          >
            {editando === t.id ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  salvarEdicao(t);
                }}
                className="flex flex-1 items-center gap-2 py-1.5"
              >
                <label htmlFor={`tarefa-${t.id}`} className="sr-only">
                  Renomear tarefa
                </label>
                <input
                  id={`tarefa-${t.id}`}
                  value={textoEdicao}
                  onChange={(e) => setTextoEdicao(e.target.value)}
                  onBlur={() => salvarEdicao(t)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditando(null);
                  }}
                  maxLength={200}
                  // biome-ignore lint/a11y/noAutofocus: o campo aparece porque a pessoa pediu para editar
                  autoFocus
                  className={campo}
                />
              </form>
            ) : (
              <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 py-2">
                <input
                  type="checkbox"
                  checked={t.feita}
                  onChange={() =>
                    executar(
                      { tipo: "marcar", id: t.id, feita: !t.feita },
                      () => marcarTarefa(projetoId, t.id, !t.feita),
                    )
                  }
                  className="size-4 shrink-0 accent-foreground"
                />
                <span
                  className={cn(
                    "text-body-sm",
                    t.feita && "text-muted-foreground line-through",
                  )}
                >
                  {t.titulo}
                </span>
              </label>
            )}

            {/* Ações aparecem ao passar o mouse ou com o foco do teclado */}
            <span className="flex items-center opacity-60 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              <button
                type="button"
                onClick={() =>
                  executar({ tipo: "mover", id: t.id, direcao: "cima" }, () =>
                    moverTarefa(projetoId, t.id, "cima"),
                  )
                }
                disabled={i === 0}
                aria-label={`Subir ${t.titulo}`}
                className={botaoIcone}
              >
                <ChevronUp className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  executar({ tipo: "mover", id: t.id, direcao: "baixo" }, () =>
                    moverTarefa(projetoId, t.id, "baixo"),
                  )
                }
                disabled={i === lista.length - 1}
                aria-label={`Descer ${t.titulo}`}
                className={botaoIcone}
              >
                <ChevronDown className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setTextoEdicao(t.titulo);
                  setEditando(t.id);
                }}
                aria-label={`Renomear ${t.titulo}`}
                className={botaoIcone}
              >
                <Pencil className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  executar({ tipo: "excluir", id: t.id }, () =>
                    excluirTarefa(projetoId, t.id),
                  )
                }
                aria-label={`Excluir a tarefa ${t.titulo}`}
                className={cn(botaoIcone, "hover:text-destructive")}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </span>
          </li>
        ))}
      </ul>

      <form onSubmit={adicionar} className="flex gap-2">
        <label htmlFor="nova-tarefa" className="sr-only">
          Nova tarefa
        </label>
        <input
          id="nova-tarefa"
          value={nova}
          onChange={(e) => setNova(e.target.value)}
          maxLength={200}
          placeholder="Nova tarefa"
          className={campo}
        />
        <button
          type="submit"
          disabled={adicionando}
          className={botaoSecundario}
        >
          Adicionar
        </button>
      </form>
    </section>
  );
}
