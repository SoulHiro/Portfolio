"use client";

import { IconBrandWhatsapp } from "@tabler/icons-react";
import { Check, Ellipsis, FileText, Receipt } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  cancelarCobranca,
  desfazerPagamento,
  excluirCobranca,
} from "@/modules/financeiro/actions/cobranca-actions";
import {
  linkWhatsapp,
  montarMensagem,
  tipoMensagemAberta,
} from "@/modules/financeiro/mensagens";
import {
  descricaoParaCliente,
  diasAte,
  FORMA_PAGAMENTO_LABEL,
  statusCobranca,
  TIPO_COBRANCA_LABEL,
} from "@/modules/financeiro/regras";
import { formatarDia, formatarDinheiro } from "@/modules/projetos/formatar";
import {
  AcoesRecibo,
  type CobrancaUI,
  DialogoCobranca,
  DialogoNfse,
  DialogoPagamento,
} from "./dialogos-cobranca";
import { Modal } from "./painel-lateral";

type Aberto = {
  tipo: "pagar" | "editar" | "nota" | "recibo" | "excluir";
  cobranca: CobrancaUI;
} | null;

const icone =
  "press inline-flex size-10 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground";

function textoStatus(c: CobrancaUI, hoje: string) {
  const status = statusCobranca(c, hoje);
  switch (status) {
    case "cancelada":
      return { texto: "cancelada", tom: "text-muted-foreground line-through" };
    case "paga":
      return {
        texto: `paga em ${formatarDia(c.pagoEm)}${c.formaPagamento ? ` · ${FORMA_PAGAMENTO_LABEL[c.formaPagamento].pt}` : ""}${c.reciboNumero ? ` · recibo nº ${c.reciboNumero}` : ""}`,
        tom: "text-emerald-300",
      };
    case "aguardando":
      return {
        texto: "vence quando o projeto for para o ar",
        tom: "text-muted-foreground",
      };
    case "atrasada": {
      const n = -diasAte(c.vencimento ?? hoje, hoje);
      return {
        texto: `atrasada ${n} ${n === 1 ? "dia" : "dias"} · venceu ${formatarDia(c.vencimento)}`,
        tom: "text-red-300",
      };
    }
    case "a_vencer": {
      const n = diasAte(c.vencimento ?? hoje, hoje);
      return {
        texto:
          n === 0
            ? "vence hoje"
            : `vence ${formatarDia(c.vencimento)} · ${n === 1 ? "amanhã" : `em ${n} dias`}`,
        tom: n <= 1 ? "text-amber-200" : "text-muted-foreground",
      };
    }
  }
}

export function ListaCobrancas({
  cobrancas,
  hoje,
  base,
  chavePix,
  mostrarProjeto = false,
  vazio,
}: {
  cobrancas: CobrancaUI[];
  hoje: string;
  base: string;
  chavePix: string | null;
  mostrarProjeto?: boolean;
  vazio: string;
}) {
  const [aberto, setAberto] = useState<Aberto>(null);
  const [pendente, startTransition] = useTransition();

  function executar(
    acao: () => Promise<{ ok: boolean; error?: string }>,
    sucesso: string,
  ) {
    startTransition(async () => {
      const r = await acao();
      if (r.ok) toast.success(sucesso);
      else toast.error(r.error ?? "Algo deu errado.");
    });
  }

  if (cobrancas.length === 0)
    return <p className="py-8 text-body-sm text-muted-foreground">{vazio}</p>;

  const fechar = (v: boolean) => !v && setAberto(null);

  return (
    <>
      <ul className="flex flex-col">
        {cobrancas.map((c) => {
          const status = statusCobranca(c, hoje);
          const st = textoStatus(c, hoje);
          const emAberto =
            status === "a_vencer" ||
            status === "atrasada" ||
            status === "aguardando";
          const en = c.moeda === "USD";
          const valor = formatarDinheiro(c.valorCentavos, c.moeda);
          const dias = c.vencimento ? diasAte(c.vencimento, hoje) : null;
          const zap =
            emAberto && c.clienteWhatsapp
              ? linkWhatsapp(
                  c.clienteWhatsapp,
                  montarMensagem(tipoMensagemAberta(dias), {
                    nomeCliente: c.clienteNome,
                    descricao: descricaoParaCliente(c, en),
                    valor,
                    vencimento: c.vencimento,
                    diasParaVencer: dias,
                    chavePix,
                    en,
                  }),
                )
              : null;
          const faltaNota = status === "paga" && c.precisaNota && !c.nfseNumero;

          return (
            <li
              key={c.id}
              className="flex flex-col gap-3 border-b border-border/60 py-4 first:border-t sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span
                    className={cn(
                      "text-body-sm",
                      status === "cancelada" &&
                        "text-muted-foreground line-through",
                    )}
                  >
                    {c.descricao}
                  </span>
                  <span className="font-mono text-label-xs text-muted-foreground uppercase">
                    {TIPO_COBRANCA_LABEL[c.tipo]}
                  </span>
                </div>
                {mostrarProjeto ? (
                  <Link
                    href={`/admin/projetos/${c.projetoId}?aba=financeiro`}
                    className="w-fit text-label-md text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
                  >
                    {c.clienteEmpresa ?? c.clienteNome} · {c.projetoNome}
                  </Link>
                ) : null}
                <span className={cn("text-label-md", st.tom)}>{st.texto}</span>
                {faltaNota ? (
                  <span className="text-label-md text-amber-200">
                    falta emitir a nota fiscal
                  </span>
                ) : c.nfseNumero ? (
                  <span className="text-label-md text-muted-foreground">
                    NFS-e nº {c.nfseNumero}
                    {c.nfseUrl ? (
                      <>
                        {" · "}
                        <a
                          href={c.nfseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline decoration-border underline-offset-4 hover:text-foreground"
                        >
                          PDF
                        </a>
                      </>
                    ) : null}
                  </span>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto">
                <span className="mr-2 font-mono text-body-sm tabular-nums">
                  {valor}
                </span>
                {zap ? (
                  <a
                    href={zap}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Mandar ${dias !== null && dias < 0 ? "cobrança" : "lembrete"} no WhatsApp`}
                    title={
                      dias !== null && dias < 0
                        ? "Cobrar no WhatsApp"
                        : "Lembrar no WhatsApp"
                    }
                    className={icone}
                  >
                    <IconBrandWhatsapp className="size-4" aria-hidden="true" />
                  </a>
                ) : null}
                {status === "paga" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setAberto({ tipo: "recibo", cobranca: c })}
                      aria-label="Recibo"
                      title="Recibo"
                      className={icone}
                    >
                      <Receipt className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAberto({ tipo: "nota", cobranca: c })}
                      aria-label="Nota fiscal"
                      title="Nota fiscal"
                      className={cn(icone, faltaNota && "text-amber-200")}
                    >
                      <FileText className="size-4" aria-hidden="true" />
                    </button>
                  </>
                ) : null}
                {emAberto ? (
                  <button
                    type="button"
                    onClick={() => setAberto({ tipo: "pagar", cobranca: c })}
                    className="press inline-flex min-h-10 items-center gap-1.5 rounded-sm border border-border px-3 text-label-md hover:border-foreground"
                  >
                    <Check className="size-4" aria-hidden="true" />
                    Paga
                  </button>
                ) : null}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label="Mais ações"
                      title="Mais ações"
                      className={icone}
                    >
                      <Ellipsis className="size-4" aria-hidden="true" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-48">
                    {status !== "paga" ? (
                      <DropdownMenuItem
                        onSelect={() =>
                          setAberto({ tipo: "editar", cobranca: c })
                        }
                      >
                        Editar
                      </DropdownMenuItem>
                    ) : null}
                    {status === "paga" ? (
                      <DropdownMenuItem
                        disabled={pendente}
                        onSelect={() =>
                          executar(
                            () => desfazerPagamento(c.id),
                            "Pagamento desfeito. O recibo parou de abrir.",
                          )
                        }
                      >
                        Desfazer pagamento
                      </DropdownMenuItem>
                    ) : null}
                    {emAberto ? (
                      <DropdownMenuItem
                        disabled={pendente}
                        onSelect={() =>
                          executar(
                            () => cancelarCobranca(c.id, true),
                            "Cobrança cancelada.",
                          )
                        }
                      >
                        Cancelar cobrança
                      </DropdownMenuItem>
                    ) : null}
                    {status === "cancelada" ? (
                      <DropdownMenuItem
                        disabled={pendente}
                        onSelect={() =>
                          executar(
                            () => cancelarCobranca(c.id, false),
                            "Cobrança reativada.",
                          )
                        }
                      >
                        Reativar
                      </DropdownMenuItem>
                    ) : null}
                    {status !== "paga" ? (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() =>
                            setAberto({ tipo: "excluir", cobranca: c })
                          }
                        >
                          Excluir
                        </DropdownMenuItem>
                      </>
                    ) : null}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          );
        })}
      </ul>

      {aberto?.tipo === "pagar" ? (
        <DialogoPagamento
          cobranca={aberto.cobranca}
          hoje={hoje}
          base={base}
          aberto
          aoMudar={fechar}
        />
      ) : null}
      {aberto?.tipo === "editar" ? (
        <DialogoCobranca
          projetoId={aberto.cobranca.projetoId}
          cobranca={aberto.cobranca}
          aberto
          aoMudar={fechar}
        />
      ) : null}
      {aberto?.tipo === "nota" ? (
        <DialogoNfse cobranca={aberto.cobranca} aberto aoMudar={fechar} />
      ) : null}
      {aberto?.tipo === "recibo" ? (
        <Modal
          aberto
          aoMudar={fechar}
          titulo={`Recibo nº ${aberto.cobranca.reciboNumero ?? ""}`}
          descricao={`${aberto.cobranca.descricao} · ${aberto.cobranca.clienteNome}`}
        >
          <AcoesRecibo cobranca={aberto.cobranca} base={base} />
        </Modal>
      ) : null}
      {aberto?.tipo === "excluir" ? (
        <Modal
          aberto
          aoMudar={fechar}
          titulo="Excluir cobrança?"
          descricao={`${aberto.cobranca.descricao} · ${formatarDinheiro(aberto.cobranca.valorCentavos, aberto.cobranca.moeda)}. Não dá para desfazer. Para manter o histórico, prefira cancelar.`}
        >
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAberto(null)}
              className="press min-h-11 rounded-sm border border-border px-4 text-label-md"
            >
              Voltar
            </button>
            <button
              type="button"
              disabled={pendente}
              onClick={() => {
                const id = aberto.cobranca.id;
                setAberto(null);
                executar(() => excluirCobranca(id), "Cobrança excluída.");
              }}
              className="press min-h-11 rounded-sm bg-destructive px-4 text-label-md font-medium text-white disabled:opacity-60"
            >
              Excluir
            </button>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
