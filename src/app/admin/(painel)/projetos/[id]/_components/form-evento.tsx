"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { adicionarEvento } from "@/modules/projetos/actions/projeto-actions";
import { areaTexto, botaoPrimario } from "../../../_components/campos";

export function FormEvento({ projetoId }: { projetoId: string }) {
  const [texto, setTexto] = useState("");
  const [pendente, startTransition] = useTransition();

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const r = await adicionarEvento(projetoId, texto);
      if (r.ok) setTexto("");
      else toast.error(r.error);
    });
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-2">
      <label htmlFor="evento" className="sr-only">
        Nova nota
      </label>
      <textarea
        id="evento"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          // Ctrl/Cmd + Enter salva sem tirar a mão do teclado
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey))
            e.currentTarget.form?.requestSubmit();
        }}
        rows={3}
        maxLength={4000}
        placeholder="Reunião, decisão, pendência do cliente…"
        className={areaTexto}
      />
      <button
        type="submit"
        disabled={pendente || !texto.trim()}
        className={`${botaoPrimario} self-end`}
      >
        {pendente ? "Salvando…" : "Salvar nota"}
      </button>
    </form>
  );
}
