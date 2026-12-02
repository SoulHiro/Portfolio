"use client";

import { X } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  adicionarTarefa,
  excluirTarefa,
  marcarTarefa,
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
  | { tipo: "excluir"; id: string };

export function Checklist({
  projetoId,
  tarefas,
}: {
  projetoId: string;
  tarefas: Tarefa[];
}) {
  const [, startTransition] = useTransition();
  const [lista, aplicar] = useOptimistic(
    tarefas,
    (atual: Tarefa[], m: Mudanca) =>
      m.tipo === "marcar"
        ? atual.map((t) => (t.id === m.id ? { ...t, feita: m.feita } : t))
        : atual.filter((t) => t.id !== m.id),
  );
  const [nova, setNova] = useState("");
  const [adicionando, startAdicionar] = useTransition();
  const feitas = lista.filter((t) => t.feita).length;

  function marcar(t: Tarefa) {
    startTransition(async () => {
      aplicar({ tipo: "marcar", id: t.id, feita: !t.feita });
      const r = await marcarTarefa(projetoId, t.id, !t.feita);
      if (!r.ok) toast.error(r.error);
    });
  }

  function remover(t: Tarefa) {
    startTransition(async () => {
      aplicar({ tipo: "excluir", id: t.id });
      const r = await excluirTarefa(projetoId, t.id);
      if (!r.ok) toast.error(r.error);
    });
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
        {lista.map((t) => (
          <li
            key={t.id}
            className="group flex items-center gap-1 border-b border-border/60 first:border-t"
          >
            <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 py-2">
              <input
                type="checkbox"
                checked={t.feita}
                onChange={() => marcar(t)}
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
            <button
              type="button"
              onClick={() => remover(t)}
              aria-label={`Excluir a tarefa ${t.titulo}`}
              className="inline-flex size-11 items-center justify-center text-muted-foreground opacity-60 hover:text-destructive hover:opacity-100"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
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
