"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  editarEvento,
  excluirEvento,
} from "@/modules/projetos/actions/projeto-actions";
import { areaTexto, botaoSecundario } from "../../../_components/campos";

interface Props {
  projetoId: string;
  id: string;
  texto: string;
  quando: string;
}

// Nota da linha do tempo com editar e excluir (mudanças de etapa não passam por aqui)
export function ItemNota({ projetoId, id, texto, quando }: Props) {
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState(texto);
  const [confirmar, setConfirmar] = useState(false);
  const [pendente, startTransition] = useTransition();

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const r = await editarEvento(projetoId, id, valor);
      if (r.ok) setEditando(false);
      else toast.error(r.error);
    });
  }

  function excluir() {
    if (!confirmar) {
      setConfirmar(true);
      setTimeout(() => setConfirmar(false), 4000);
      return;
    }
    startTransition(async () => {
      const r = await excluirEvento(projetoId, id);
      if (!r.ok) toast.error(r.error);
    });
  }

  return (
    <li className="group flex flex-col gap-1 border-b border-border/60 py-4 first:border-t">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-label-xs text-muted-foreground">
          {quando}
        </span>
        {!editando ? (
          <span className="flex items-center opacity-70 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            <button
              type="button"
              onClick={() => setEditando(true)}
              aria-label="Editar nota"
              className="inline-flex size-9 items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={excluir}
              disabled={pendente}
              aria-label={
                confirmar ? "Confirmar exclusão da nota" : "Excluir nota"
              }
              className="inline-flex h-9 items-center justify-center gap-1 px-2 text-label-xs text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              {confirmar ? (
                <span className="text-destructive">excluir?</span>
              ) : null}
            </button>
          </span>
        ) : null}
      </div>
      {editando ? (
        <form onSubmit={salvar} className="flex flex-col gap-2">
          <label htmlFor={`nota-${id}`} className="sr-only">
            Editar nota
          </label>
          <textarea
            id={`nota-${id}`}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            rows={3}
            maxLength={4000}
            className={areaTexto}
          />
          <div className="flex gap-2 self-end">
            <button
              type="button"
              onClick={() => {
                setValor(texto);
                setEditando(false);
              }}
              className={botaoSecundario}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={pendente || !valor.trim()}
              className={botaoSecundario}
            >
              {pendente ? "Salvando…" : "Salvar"}
            </button>
          </div>
        </form>
      ) : (
        <p className="whitespace-pre-wrap text-body-md text-pretty">{texto}</p>
      )}
    </li>
  );
}
