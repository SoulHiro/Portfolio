"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { diasUteisEntre } from "@/modules/financeiro/regras";
import {
  ajustesEntregues,
  aprovarEntrega,
  type ResultadoRevisao,
  registrarRodada,
} from "@/modules/projetos/actions/revisao-actions";
import { formatarDia } from "@/modules/projetos/formatar";
import { botaoPrimario, botaoSecundario } from "../../../_components/campos";

// Painel da etapa Revisão: em que rodada está, quem deve resposta e o que o contrato diz
export function Revisao({
  projetoId,
  rodadas,
  aguardando,
  desde,
  aprovadoEm,
  hoje,
}: {
  projetoId: string;
  rodadas: number;
  aguardando: "cliente" | "ajustes" | null;
  desde: string | null;
  aprovadoEm: string | null;
  hoje: string;
}) {
  const [pendente, startTransition] = useTransition();

  function executar(acao: () => Promise<ResultadoRevisao>, sucesso: string) {
    startTransition(async () => {
      const r = await acao();
      if (r.ok) toast.success(r.aviso ?? sucesso);
      else toast.error(r.error);
    });
  }

  const diasUteis = desde ? diasUteisEntre(desde, hoje) : 0;
  const silencio = aguardando === "cliente" && diasUteis >= 5;
  const rodadaTexto =
    rodadas === 0
      ? "Apresentação feita"
      : `Rodada ${rodadas} de 2${rodadas > 2 ? " (extra)" : ""}`;

  let estado: string;
  if (aprovadoEm)
    estado = `Entrega aprovada em ${formatarDia(aprovadoEm)}. O saldo vence em 3 dias úteis; publique depois do pagamento.`;
  else if (aguardando === "ajustes")
    estado = `${rodadaTexto}: você está fazendo os ajustes.`;
  else
    estado = `${rodadaTexto}: esperando o cliente${desde ? ` desde ${formatarDia(desde)}` : ""} (${diasUteis} de 5 dias úteis).${silencio ? " Pelo contrato (2.5), o silêncio já conta como aprovação." : ""}`;

  return (
    <section
      aria-label="Revisão"
      className="flex flex-col gap-3 rounded-sm border border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p
        className={`text-body-sm ${silencio ? "text-amber-200" : "text-muted-foreground"}`}
      >
        {estado}
      </p>
      {aprovadoEm ? null : (
        <div className="flex shrink-0 flex-wrap gap-2">
          {aguardando === "ajustes" ? (
            <button
              type="button"
              disabled={pendente}
              onClick={() =>
                executar(
                  () => ajustesEntregues(projetoId),
                  "Ajustes entregues.",
                )
              }
              className={botaoPrimario}
            >
              Ajustes entregues
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={pendente}
                onClick={() =>
                  executar(() => registrarRodada(projetoId), "Rodada aberta.")
                }
                className={botaoSecundario}
              >
                Cliente pediu ajustes
              </button>
              <button
                type="button"
                disabled={pendente}
                onClick={() =>
                  executar(
                    () =>
                      aprovarEntrega(
                        projetoId,
                        silencio ? "silencio" : "expressa",
                      ),
                    "Aprovado.",
                  )
                }
                className={botaoPrimario}
              >
                {silencio ? "Aprovar por silêncio" : "Cliente aprovou"}
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
