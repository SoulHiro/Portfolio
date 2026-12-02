"use client";

import { X } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { salvarEtiquetas } from "@/modules/contatos/actions/contato-actions";

interface Props {
  contatoId: string;
  etiquetas: string[];
  sugestoes: string[];
}

export function EditorEtiquetas({ contatoId, etiquetas, sugestoes }: Props) {
  const [lista, setLista] = useState(etiquetas);
  const [texto, setTexto] = useState("");
  const [pendente, startTransition] = useTransition();
  const listId = useId();

  function salvar(nova: string[]) {
    const anterior = lista;
    setLista(nova);
    startTransition(async () => {
      const r = await salvarEtiquetas(contatoId, nova);
      if (!r.ok) {
        setLista(anterior);
        toast.error(r.error);
      }
    });
  }

  function adicionar(e: React.FormEvent) {
    e.preventDefault();
    const nova = texto.trim();
    if (!nova) return;
    setTexto("");
    if (lista.includes(nova)) return;
    salvar([...lista, nova]);
  }

  return (
    <section aria-labelledby={`${listId}-t`} className="flex flex-col gap-3">
      <h2
        id={`${listId}-t`}
        className="font-mono text-label-xs tracking-widest text-muted-foreground uppercase"
      >
        Etiquetas
      </h2>
      {lista.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {lista.map((e) => (
            <li key={e}>
              <span className="inline-flex items-center gap-1 rounded-sm bg-foreground/[0.06] py-0.5 pr-0.5 pl-2 text-label-sm">
                {e}
                <button
                  type="button"
                  onClick={() => salvar(lista.filter((x) => x !== e))}
                  disabled={pendente}
                  aria-label={`Remover a etiqueta ${e}`}
                  className="inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-sm text-muted-foreground">Sem etiquetas.</p>
      )}
      <form onSubmit={adicionar} className="flex gap-2">
        <label htmlFor={`${listId}-i`} className="sr-only">
          Nova etiqueta
        </label>
        <input
          id={`${listId}-i`}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          list={`${listId}-s`}
          maxLength={40}
          placeholder="Nova etiqueta"
          className="min-h-11 min-w-0 flex-1 rounded-sm border border-border bg-background px-3 text-body-sm focus-visible:border-foreground focus-visible:outline-none"
        />
        <datalist id={`${listId}-s`}>
          {sugestoes
            .filter((s) => !lista.includes(s))
            .map((s) => (
              <option key={s} value={s} />
            ))}
        </datalist>
        <button
          type="submit"
          disabled={pendente}
          className="press min-h-11 rounded-sm border border-border px-3 text-label-md text-muted-foreground hover:border-foreground hover:text-foreground disabled:opacity-60"
        >
          Adicionar
        </button>
      </form>
    </section>
  );
}
