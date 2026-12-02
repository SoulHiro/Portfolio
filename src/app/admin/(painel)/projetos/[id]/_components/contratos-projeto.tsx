"use client";

import { FilePlus2, FileText } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  criarAditivo,
  criarContrato,
} from "@/modules/contratos/actions/contrato-actions";
import { botaoPrimario, botaoSecundario } from "../../../_components/campos";

export interface ContratoLinha {
  id: string;
  numero: string;
  tipo: "contrato" | "aditivo";
  status: "rascunho" | "enviado" | "assinado" | "cancelado";
  data: string;
}

const STATUS: Record<ContratoLinha["status"], { texto: string; tom: string }> =
  {
    rascunho: { texto: "rascunho", tom: "text-muted-foreground" },
    enviado: { texto: "enviado, esperando assinatura", tom: "text-amber-200" },
    assinado: { texto: "assinado", tom: "text-emerald-300" },
    cancelado: {
      texto: "cancelado",
      tom: "text-muted-foreground line-through",
    },
  };

export function ContratosProjeto({
  projetoId,
  contratos,
}: {
  projetoId: string;
  contratos: ContratoLinha[];
}) {
  const [pendente, startTransition] = useTransition();
  const principal = contratos.find(
    (c) => c.tipo === "contrato" && c.status !== "cancelado",
  );

  function executar(
    acao: () => Promise<{ ok: boolean; error?: string } | undefined>,
  ) {
    startTransition(async () => {
      // Se der certo, a action leva para o editor
      const r = await acao();
      if (r && !r.ok) toast.error(r.error ?? "Algo deu errado.");
    });
  }

  return (
    <section aria-label="Contrato" className="flex max-w-3xl flex-col gap-6">
      {contratos.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-sm border border-border/60 p-5">
          <p className="text-body-sm text-muted-foreground">
            Nenhum contrato ainda. O contrato nasce preenchido com os dados do
            cliente, do projeto e da sua empresa; você revisa, ajusta o que
            precisar e envia o link para o cliente assinar.
          </p>
          <button
            type="button"
            disabled={pendente}
            onClick={() => executar(() => criarContrato(projetoId))}
            className={botaoPrimario}
          >
            <FilePlus2 className="size-4" aria-hidden="true" />
            {pendente ? "Criando…" : "Criar contrato"}
          </button>
        </div>
      ) : (
        <>
          <ul className="flex flex-col">
            {contratos.map((c) => (
              <li
                key={c.id}
                className="border-b border-border/60 first:border-t"
              >
                <Link
                  href={`/admin/contratos/${c.id}`}
                  className="flex min-h-14 items-center justify-between gap-4 py-3 hover:bg-foreground/[0.02]"
                >
                  <span className="flex items-center gap-3">
                    <FileText
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span className="text-body-sm">
                      {c.tipo === "aditivo" ? "Aditivo" : "Contrato"} nº{" "}
                      {c.numero}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-0.5 text-right">
                    <span className={cn("text-label-md", STATUS[c.status].tom)}>
                      {STATUS[c.status].texto}
                    </span>
                    <span className="font-mono text-label-xs text-muted-foreground">
                      {c.data}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            {!principal ? (
              <button
                type="button"
                disabled={pendente}
                onClick={() => executar(() => criarContrato(projetoId))}
                className={botaoSecundario}
              >
                <FilePlus2 className="size-4" aria-hidden="true" />
                Novo contrato
              </button>
            ) : null}
            {principal?.status === "assinado" ? (
              <button
                type="button"
                disabled={pendente}
                onClick={() => executar(() => criarAditivo(principal.id))}
                className={botaoSecundario}
              >
                <FilePlus2 className="size-4" aria-hidden="true" />
                Criar aditivo
              </button>
            ) : null}
          </div>
          {principal?.status === "assinado" ? (
            <p className="text-body-sm text-muted-foreground">
              Novo pedido ou mudança depois da assinatura? Faça um aditivo: ele
              segue as mesmas regras do contrato e cria as próprias cobranças
              quando for assinado.
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
