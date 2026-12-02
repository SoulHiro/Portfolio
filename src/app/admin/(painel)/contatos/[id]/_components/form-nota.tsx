"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { adicionarNota } from "@/modules/contatos/actions/contato-actions";

export function FormNota({ contatoId }: { contatoId: string }) {
  const [texto, setTexto] = useState("");
  const [pendente, startTransition] = useTransition();

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const r = await adicionarNota(contatoId, texto);
      if (r.ok) setTexto("");
      else toast.error(r.error);
    });
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-2">
      <label htmlFor="nota" className="sr-only">
        Nova nota
      </label>
      <textarea
        id="nota"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          // Ctrl/Cmd + Enter salva sem tirar a mão do teclado
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey))
            e.currentTarget.form?.requestSubmit();
        }}
        rows={3}
        maxLength={4000}
        placeholder="O que foi conversado, próximo passo, valor combinado…"
        className="rounded-sm border border-border bg-background px-3 py-2.5 text-body-sm focus-visible:border-foreground focus-visible:outline-none"
      />
      <button
        type="submit"
        disabled={pendente || !texto.trim()}
        className="press min-h-11 self-end rounded-sm bg-foreground px-4 text-label-md font-medium text-background hover:bg-foreground/85 disabled:opacity-50"
      >
        {pendente ? "Salvando…" : "Salvar nota"}
      </button>
    </form>
  );
}
