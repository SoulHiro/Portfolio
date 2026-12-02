"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { mudarStatus } from "@/modules/contatos/actions/contato-actions";
import { STATUS, type Status } from "@/modules/contatos/constantes";
import { STATUS_LABEL } from "@/modules/contatos/labels";

export function MudarStatus({
  contatoId,
  status,
}: {
  contatoId: string;
  status: Status;
}) {
  const [valor, setValor] = useState<Status>(status);
  const [pendente, startTransition] = useTransition();

  function mudar(novo: Status) {
    const anterior = valor;
    setValor(novo);
    startTransition(async () => {
      const r = await mudarStatus(contatoId, novo);
      if (!r.ok) {
        setValor(anterior);
        toast.error(r.error);
      } else {
        toast.success(`Status: ${STATUS_LABEL[novo]}`);
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <label
        htmlFor="status"
        className="font-mono text-label-xs tracking-widest text-muted-foreground uppercase"
      >
        Status
      </label>
      <select
        id="status"
        value={valor}
        disabled={pendente}
        onChange={(e) => mudar(e.target.value as Status)}
        className="min-h-11 rounded-sm border border-border bg-background px-3 text-body-sm focus-visible:border-foreground focus-visible:outline-none disabled:opacity-60"
      >
        {STATUS.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABEL[s]}
          </option>
        ))}
      </select>
    </div>
  );
}
