"use client";

import { Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { gerarEntradaEntrega } from "@/modules/financeiro/actions/cobranca-actions";
import { statusCobranca } from "@/modules/financeiro/regras";
import type { Moeda } from "@/modules/projetos/constantes";
import { formatarDinheiro } from "@/modules/projetos/formatar";
import { botaoSecundario } from "../../../_components/campos";
import {
  type CobrancaUI,
  DialogoCobranca,
} from "../../../_components/dialogos-cobranca";
import { ListaCobrancas } from "../../../_components/lista-cobrancas";

export function FinanceiroProjeto({
  projetoId,
  moeda,
  valorCentavos,
  mensalidadeCentavos,
  diaVencimento,
  cobrancas,
  hoje,
  base,
  chavePix,
  percentualPadrao,
}: {
  projetoId: string;
  moeda: Moeda;
  valorCentavos: number | null;
  mensalidadeCentavos: number | null;
  diaVencimento: number | null;
  cobrancas: CobrancaUI[];
  hoje: string;
  base: string;
  chavePix: string | null;
  percentualPadrao: number;
}) {
  const [nova, setNova] = useState(false);
  const [pct, setPct] = useState(String(percentualPadrao));
  const [pendente, startTransition] = useTransition();

  const validas = cobrancas.filter((c) => !c.canceladaEm);
  const pago = validas
    .filter((c) => c.pagoEm)
    .reduce((s, c) => s + c.valorCentavos, 0);
  const aberto = validas
    .filter((c) => !c.pagoEm)
    .reduce((s, c) => s + c.valorCentavos, 0);
  const atrasado = validas
    .filter((c) => statusCobranca(c, hoje) === "atrasada")
    .reduce((s, c) => s + c.valorCentavos, 0);
  const temEntradaEntrega = cobrancas.some(
    (c) => c.tipo === "entrada" || c.tipo === "entrega",
  );

  function gerar() {
    startTransition(async () => {
      const r = await gerarEntradaEntrega(projetoId, Number(pct));
      if (r.ok) toast.success("Entrada e entrega criadas.");
      else toast.error(r.error);
    });
  }

  return (
    <section
      aria-label="Financeiro do projeto"
      className="flex max-w-3xl flex-col gap-6"
    >
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-border/60 bg-border/60 sm:grid-cols-4">
        {[
          { rotulo: "Valor do projeto", valor: valorCentavos },
          { rotulo: "Recebido", valor: pago, tom: "text-emerald-300" },
          { rotulo: "Em aberto", valor: aberto },
          {
            rotulo: "Em atraso",
            valor: atrasado,
            tom: atrasado ? "text-red-300" : undefined,
          },
        ].map((n) => (
          <div key={n.rotulo} className="flex flex-col gap-1 bg-background p-4">
            <dt className="text-label-md text-muted-foreground">{n.rotulo}</dt>
            <dd
              className={`font-mono text-body-md tabular-nums ${n.tom ?? ""}`}
            >
              {formatarDinheiro(n.valor, moeda)}
            </dd>
          </div>
        ))}
      </dl>

      {mensalidadeCentavos ? (
        <p className="text-body-sm text-muted-foreground">
          Mensalidade de {formatarDinheiro(mensalidadeCentavos, moeda)}
          {diaVencimento
            ? `, vence todo dia ${diaVencimento}. A cobrança de cada mês aparece 7 dias antes, enquanto o projeto estiver em Manutenção.`
            : ". Falta o dia de vencimento nos Dados do projeto para as cobranças mensais nascerem sozinhas."}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setNova(true)}
          className={botaoSecundario}
        >
          <Plus className="size-4" aria-hidden="true" />
          Nova cobrança
        </button>
        {!temEntradaEntrega && valorCentavos ? (
          <div className="flex items-center gap-2">
            <label htmlFor="pct-entrada" className="sr-only">
              Percentual da entrada
            </label>
            <input
              id="pct-entrada"
              type="number"
              min={0}
              max={100}
              value={pct}
              onChange={(e) => setPct(e.target.value)}
              className="min-h-11 w-20 rounded-sm border border-border bg-background px-3 text-body-sm tabular-nums focus-visible:border-foreground focus-visible:outline-none"
            />
            <button
              type="button"
              onClick={gerar}
              disabled={pendente}
              className={`${botaoSecundario} whitespace-nowrap`}
            >
              {pendente ? "Gerando…" : `Gerar entrada (${pct || 0}%) + entrega`}
            </button>
          </div>
        ) : null}
      </div>

      <ListaCobrancas
        cobrancas={cobrancas}
        hoje={hoje}
        base={base}
        chavePix={chavePix}
        vazio={
          valorCentavos
            ? "Nenhuma cobrança ainda. A entrada e a entrega nascem sozinhas quando o projeto sai da Proposta."
            : "Nenhuma cobrança ainda. Preencha o valor do projeto em Dados para gerar entrada e entrega."
        }
      />

      <DialogoCobranca
        projetoId={projetoId}
        cobranca={null}
        aberto={nova}
        aoMudar={setNova}
      />
    </section>
  );
}
