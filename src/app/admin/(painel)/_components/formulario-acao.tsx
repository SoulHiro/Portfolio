"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { botaoPrimario } from "./campos";

type Resultado = { ok: true } | { ok: false; error: string } | undefined;

interface Props {
  children: React.ReactNode;
  // Recebe os dados do formulário e chama a Server Action; se ela redirecionar, nem volta
  acao: (form: FormData) => Promise<Resultado>;
  textoBotao: string;
  textoSalvando?: string;
  sucesso?: string;
  className?: string;
}

export function FormularioAcao({
  children,
  acao,
  textoBotao,
  textoSalvando = "Salvando…",
  sucesso,
  className,
}: Props) {
  const [pendente, startTransition] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  function enviar(form: FormData) {
    setErro(null);
    startTransition(async () => {
      const r = await acao(form);
      if (r && !r.ok) {
        setErro(r.error);
        toast.error(r.error);
      } else if (r?.ok && sucesso) {
        toast.success(sucesso);
      }
    });
  }

  return (
    <form action={enviar} className={cn("flex flex-col gap-6", className)}>
      {children}
      {erro ? (
        <p role="alert" className="text-body-sm text-destructive">
          {erro}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pendente}
        className={cn(botaoPrimario, "self-start")}
      >
        {pendente ? textoSalvando : textoBotao}
      </button>
    </form>
  );
}
