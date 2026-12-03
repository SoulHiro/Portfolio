"use client";

import { Check, Ellipsis, Plus, Repeat } from "lucide-react";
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
  criarDespesa,
  criarRecorrencia,
  desfazerPagamentoDespesa,
  encerrarRecorrencia,
  excluirDespesa,
  pagarDespesa,
  pausarRecorrencia,
  salvarDespesa,
  salvarRecorrencia,
} from "@/modules/financeiro/actions/despesa-actions";
import type {
  LinhaDespesa,
  LinhaRecorrencia,
  OpcaoProjeto,
} from "@/modules/financeiro/despesas-queries";
import {
  CATEGORIA_DESPESA_LABEL,
  CATEGORIAS_DESPESA,
  type CategoriaDespesa,
  mesDe,
  somarMeses,
} from "@/modules/financeiro/despesas-regras";
import {
  diasAte,
  FORMA_PAGAMENTO_LABEL,
  FORMAS_PAGAMENTO,
  nomeCompetencia,
} from "@/modules/financeiro/regras";
import type { Moeda } from "@/modules/projetos/constantes";
import {
  centavosParaCampo,
  formatarDia,
  formatarDinheiro,
} from "@/modules/projetos/formatar";
import {
  areaTexto,
  botaoPrimario,
  botaoSecundario,
  campo,
  opcional,
  rotulo,
} from "./campos";
import { Modal } from "./painel-lateral";

const icone =
  "press inline-flex size-10 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground";

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

type Resultado = { ok: boolean; error?: string };

function useExecutar() {
  const [pendente, startTransition] = useTransition();
  function executar(
    acao: () => Promise<Resultado>,
    sucesso: string,
    depois?: () => void,
  ) {
    startTransition(async () => {
      const r = await acao();
      if (r.ok) {
        toast.success(sucesso);
        depois?.();
      } else toast.error(r.error ?? "Algo deu errado.");
    });
  }
  return { pendente, executar };
}

function Campo({
  id,
  label,
  extra,
  children,
  className,
}: {
  id: string;
  label: string;
  extra?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className={rotulo}>
        {label} {extra ? <span className={opcional}>{extra}</span> : null}
      </label>
      {children}
    </div>
  );
}

function SeletorProjeto({
  id,
  projetos,
  valor,
}: {
  id: string;
  projetos: OpcaoProjeto[];
  valor: string | null;
}) {
  return (
    <select
      id={id}
      name="projetoId"
      defaultValue={valor ?? ""}
      className={campo}
    >
      <option value="">Nenhum (despesa geral)</option>
      {projetos.map((p) => (
        <option key={p.id} value={p.id}>
          {p.nome} · {p.cliente}
        </option>
      ))}
    </select>
  );
}

// Lançar ou editar uma despesa. "Já paga" mostra a data e a forma de pagamento.
export function DialogoDespesa({
  despesa,
  projetos,
  projetoFixo,
  hoje,
  aberto,
  aoMudar,
}: {
  despesa: LinhaDespesa | null;
  projetos: OpcaoProjeto[];
  projetoFixo?: string;
  hoje: string;
  aberto: boolean;
  aoMudar: (v: boolean) => void;
}) {
  const { pendente, executar } = useExecutar();
  const [categoria, setCategoria] = useState<CategoriaDespesa>(
    despesa?.categoria ?? "ferramentas",
  );
  const [moeda, setMoeda] = useState<Moeda>(despesa?.moeda ?? "BRL");
  const [paga, setPaga] = useState(despesa ? !!despesa.pagoEm : true);

  function salvar(form: FormData) {
    const v = (n: string) => String(form.get(n) ?? "");
    const dados = {
      descricao: v("descricao"),
      categoria,
      valor: v("valor"),
      moeda,
      valorBrl: v("valorBrl"),
      vencimento: v("vencimento"),
      pagoEm: paga ? v("pagoEm") : "",
      formaPagamento: v("formaPagamento"),
      competencia: categoria === "impostos" ? v("competencia") : "",
      projetoId: projetoFixo ?? v("projetoId"),
      comprovanteUrl: v("comprovanteUrl"),
      observacao: v("observacao"),
    };
    executar(
      () => (despesa ? salvarDespesa(despesa.id, dados) : criarDespesa(dados)),
      despesa ? "Despesa salva." : "Despesa lançada.",
      () => aoMudar(false),
    );
  }

  // DAS pago neste mês costuma ser do faturamento do mês anterior
  const mesAnterior = somarMeses(mesDe(hoje), -1);

  return (
    <Modal
      aberto={aberto}
      aoMudar={aoMudar}
      titulo={despesa ? "Editar despesa" : "Nova despesa"}
    >
      <form
        key={despesa?.id ?? "nova"}
        action={salvar}
        className="flex flex-col gap-5"
      >
        <Campo id="dp-descricao" label="Descrição">
          <input
            id="dp-descricao"
            name="descricao"
            required
            maxLength={160}
            placeholder="Ex.: Vercel Pro, Domínio do cliente, DAS"
            defaultValue={despesa?.descricao}
            className={campo}
          />
        </Campo>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Campo id="dp-categoria" label="Categoria">
            <select
              id="dp-categoria"
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as CategoriaDespesa)}
              className={campo}
            >
              {CATEGORIAS_DESPESA.map((c) => (
                <option key={c} value={c}>
                  {CATEGORIA_DESPESA_LABEL[c]}
                </option>
              ))}
            </select>
          </Campo>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Campo id="dp-valor" label="Valor">
              <input
                id="dp-valor"
                name="valor"
                required
                inputMode="decimal"
                placeholder="0,00"
                defaultValue={
                  despesa ? centavosParaCampo(despesa.valorCentavos) : ""
                }
                className={campo}
              />
            </Campo>
            <Campo id="dp-moeda" label="Moeda">
              <select
                id="dp-moeda"
                value={moeda}
                onChange={(e) => setMoeda(e.target.value as Moeda)}
                className={campo}
              >
                <option value="BRL">R$</option>
                <option value="USD">US$</option>
              </select>
            </Campo>
          </div>
        </div>

        {categoria === "impostos" ? (
          <Campo
            id="dp-competencia"
            label="Referente ao faturamento de"
            extra="(o DAS de um mês é pago no mês seguinte)"
          >
            <input
              id="dp-competencia"
              name="competencia"
              type="month"
              required
              defaultValue={despesa?.competencia ?? mesAnterior}
              className={campo}
            />
          </Campo>
        ) : null}

        <fieldset className="flex flex-col gap-3">
          <legend className={cn(rotulo, "mb-2")}>Situação</legend>
          <div className="flex gap-2">
            {[
              { v: true, t: "Já paga" },
              { v: false, t: "A pagar" },
            ].map((o) => (
              <label
                key={o.t}
                className={cn(
                  "press inline-flex min-h-10 cursor-pointer items-center rounded-sm border px-3 text-label-md",
                  paga === o.v
                    ? "border-foreground text-foreground"
                    : "border-border text-muted-foreground",
                )}
              >
                <input
                  type="radio"
                  name="situacao"
                  checked={paga === o.v}
                  onChange={() => setPaga(o.v)}
                  className="sr-only"
                />
                {o.t}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {paga ? (
            <>
              <Campo id="dp-pago" label="Pago em">
                <input
                  id="dp-pago"
                  name="pagoEm"
                  type="date"
                  required
                  max={hoje}
                  defaultValue={despesa?.pagoEm ?? hoje}
                  className={campo}
                />
              </Campo>
              <Campo id="dp-forma" label="Forma">
                <select
                  id="dp-forma"
                  name="formaPagamento"
                  defaultValue={despesa?.formaPagamento ?? "cartao"}
                  className={campo}
                >
                  {FORMAS_PAGAMENTO.map((f) => (
                    <option key={f} value={f}>
                      {FORMA_PAGAMENTO_LABEL[f].pt}
                    </option>
                  ))}
                </select>
              </Campo>
            </>
          ) : (
            <Campo id="dp-venc" label="Vence em">
              <input
                id="dp-venc"
                name="vencimento"
                type="date"
                required
                defaultValue={despesa?.vencimento ?? ""}
                className={campo}
              />
            </Campo>
          )}
        </div>

        {moeda === "USD" && paga ? (
          <Campo
            id="dp-brl"
            label="Quanto saiu da conta em reais"
            extra="(com IOF; é o que entra no líquido)"
          >
            <input
              id="dp-brl"
              name="valorBrl"
              inputMode="decimal"
              placeholder="Ex.: 112,40"
              defaultValue={
                despesa?.valorBrlCentavos
                  ? centavosParaCampo(despesa.valorBrlCentavos)
                  : ""
              }
              className={campo}
            />
          </Campo>
        ) : null}

        {projetoFixo ? null : (
          <Campo
            id="dp-projeto"
            label="Projeto"
            extra="(se foi para um cliente: entra na margem dele)"
          >
            <SeletorProjeto
              id="dp-projeto"
              projetos={projetos}
              valor={despesa?.projetoId ?? null}
            />
          </Campo>
        )}

        <Campo id="dp-comprovante" label="Comprovante" extra="(link, opcional)">
          <input
            id="dp-comprovante"
            name="comprovanteUrl"
            type="url"
            placeholder="https://…"
            defaultValue={despesa?.comprovanteUrl ?? ""}
            className={campo}
          />
        </Campo>
        <Campo id="dp-obs" label="Observação" extra="(opcional)">
          <textarea
            id="dp-obs"
            name="observacao"
            rows={2}
            maxLength={500}
            defaultValue={despesa?.observacao ?? ""}
            className={areaTexto}
          />
        </Campo>
        <button
          type="submit"
          disabled={pendente}
          className={`${botaoPrimario} self-end`}
        >
          {pendente ? "Salvando…" : despesa ? "Salvar" : "Lançar despesa"}
        </button>
      </form>
    </Modal>
  );
}

function DialogoPagarDespesa({
  despesa,
  hoje,
  aberto,
  aoMudar,
}: {
  despesa: LinhaDespesa;
  hoje: string;
  aberto: boolean;
  aoMudar: (v: boolean) => void;
}) {
  const { pendente, executar } = useExecutar();

  function salvar(form: FormData) {
    const v = (n: string) => String(form.get(n) ?? "");
    executar(
      () =>
        pagarDespesa(despesa.id, {
          pagoEm: v("pagoEm"),
          formaPagamento: v(
            "formaPagamento",
          ) as (typeof FORMAS_PAGAMENTO)[number],
          valorBrl: v("valorBrl"),
          comprovanteUrl: v("comprovanteUrl"),
        }),
      "Despesa paga.",
      () => aoMudar(false),
    );
  }

  return (
    <Modal
      aberto={aberto}
      aoMudar={aoMudar}
      titulo="Marcar como paga"
      descricao={`${despesa.descricao} · ${formatarDinheiro(despesa.valorCentavos, despesa.moeda)}`}
    >
      <form action={salvar} className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Campo id="pd-data" label="Pago em">
            <input
              id="pd-data"
              name="pagoEm"
              type="date"
              required
              max={hoje}
              defaultValue={hoje}
              className={campo}
            />
          </Campo>
          <Campo id="pd-forma" label="Forma">
            <select
              id="pd-forma"
              name="formaPagamento"
              defaultValue="cartao"
              className={campo}
            >
              {FORMAS_PAGAMENTO.map((f) => (
                <option key={f} value={f}>
                  {FORMA_PAGAMENTO_LABEL[f].pt}
                </option>
              ))}
            </select>
          </Campo>
        </div>
        {despesa.moeda === "USD" ? (
          <Campo
            id="pd-brl"
            label="Quanto saiu da conta em reais"
            extra="(com IOF)"
          >
            <input
              id="pd-brl"
              name="valorBrl"
              inputMode="decimal"
              placeholder="Ex.: 112,40"
              className={campo}
            />
          </Campo>
        ) : null}
        <Campo id="pd-comprovante" label="Comprovante" extra="(link, opcional)">
          <input
            id="pd-comprovante"
            name="comprovanteUrl"
            type="url"
            placeholder="https://…"
            defaultValue={despesa.comprovanteUrl ?? ""}
            className={campo}
          />
        </Campo>
        <button
          type="submit"
          disabled={pendente}
          className={`${botaoPrimario} self-end`}
        >
          {pendente ? "Salvando…" : "Confirmar pagamento"}
        </button>
      </form>
    </Modal>
  );
}

function textoSituacao(d: LinhaDespesa, hoje: string) {
  if (d.pagoEm)
    return {
      texto: `paga em ${formatarDia(d.pagoEm)}${d.formaPagamento ? ` · ${FORMA_PAGAMENTO_LABEL[d.formaPagamento].pt}` : ""}`,
      tom: "text-muted-foreground",
    };
  if (!d.vencimento) return { texto: "a pagar", tom: "text-muted-foreground" };
  const n = diasAte(d.vencimento, hoje);
  if (n < 0)
    return {
      texto: `atrasada ${-n} ${n === -1 ? "dia" : "dias"} · venceu ${formatarDia(d.vencimento)}`,
      tom: "text-red-300",
    };
  return {
    texto:
      n === 0
        ? "vence hoje"
        : `vence ${formatarDia(d.vencimento)} · ${n === 1 ? "amanhã" : `em ${n} dias`}`,
    tom: n <= 3 ? "text-amber-200" : "text-muted-foreground",
  };
}

type AbertoDespesa = {
  tipo: "editar" | "pagar" | "excluir";
  despesa: LinhaDespesa;
} | null;

export function ListaDespesas({
  despesas,
  projetos,
  hoje,
  mostrarProjeto = true,
  vazio,
}: {
  despesas: LinhaDespesa[];
  projetos: OpcaoProjeto[];
  hoje: string;
  mostrarProjeto?: boolean;
  vazio: string;
}) {
  const [aberto, setAberto] = useState<AbertoDespesa>(null);
  const { pendente, executar } = useExecutar();

  if (despesas.length === 0)
    return <p className="py-8 text-body-sm text-muted-foreground">{vazio}</p>;

  const fechar = (v: boolean) => !v && setAberto(null);

  return (
    <>
      <ul className="flex flex-col">
        {despesas.map((d) => {
          const st = textoSituacao(d, hoje);
          const emReais =
            d.moeda === "USD" && d.valorBrlCentavos
              ? ` · ${formatarDinheiro(d.valorBrlCentavos, "BRL")}`
              : "";
          return (
            <li
              key={d.id}
              className="flex flex-col gap-3 border-b border-border/60 py-4 first:border-t sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-body-sm">{d.descricao}</span>
                  <span className="font-mono text-label-xs text-muted-foreground uppercase">
                    {CATEGORIA_DESPESA_LABEL[d.categoria]}
                  </span>
                  {d.recorrenciaId ? (
                    <Repeat
                      className="size-3.5 text-muted-foreground"
                      aria-label="Recorrente"
                    />
                  ) : null}
                </div>
                {mostrarProjeto && d.projetoId ? (
                  <Link
                    href={`/admin/projetos/${d.projetoId}?aba=financeiro`}
                    className="w-fit text-label-md text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
                  >
                    {d.projetoNome}
                  </Link>
                ) : null}
                <span className={cn("text-label-md", st.tom)}>
                  {st.texto}
                  {d.categoria === "impostos" && d.competencia
                    ? ` · referente a ${nomeCompetencia(d.competencia)}`
                    : ""}
                  {d.moeda === "USD" && d.pagoEm && !d.valorBrlCentavos
                    ? " · falta o valor em reais"
                    : ""}
                </span>
                {d.comprovanteUrl ? (
                  <a
                    href={d.comprovanteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-fit text-label-md text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
                  >
                    Comprovante
                  </a>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto">
                <span className="mr-2 font-mono text-body-sm tabular-nums">
                  {formatarDinheiro(d.valorCentavos, d.moeda)}
                  <span className="text-muted-foreground">{emReais}</span>
                </span>
                {!d.pagoEm ? (
                  <button
                    type="button"
                    onClick={() => setAberto({ tipo: "pagar", despesa: d })}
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
                    <DropdownMenuItem
                      onSelect={() => setAberto({ tipo: "editar", despesa: d })}
                    >
                      Editar
                    </DropdownMenuItem>
                    {d.pagoEm ? (
                      <DropdownMenuItem
                        disabled={pendente}
                        onSelect={() =>
                          executar(
                            () => desfazerPagamentoDespesa(d.id),
                            "Voltou para a pagar.",
                          )
                        }
                      >
                        Desfazer pagamento
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() =>
                        setAberto({ tipo: "excluir", despesa: d })
                      }
                    >
                      Excluir
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          );
        })}
      </ul>

      {aberto?.tipo === "editar" ? (
        <DialogoDespesa
          despesa={aberto.despesa}
          projetos={projetos}
          hoje={hoje}
          aberto
          aoMudar={fechar}
        />
      ) : null}
      {aberto?.tipo === "pagar" ? (
        <DialogoPagarDespesa
          despesa={aberto.despesa}
          hoje={hoje}
          aberto
          aoMudar={fechar}
        />
      ) : null}
      {aberto?.tipo === "excluir" ? (
        <Modal
          aberto
          aoMudar={fechar}
          titulo="Excluir despesa?"
          descricao={`${aberto.despesa.descricao} · ${formatarDinheiro(aberto.despesa.valorCentavos, aberto.despesa.moeda)}. Não dá para desfazer.${aberto.despesa.pagoEm ? " Ela sai do líquido do mês em que foi paga." : ""}`}
        >
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAberto(null)}
              className={botaoSecundario}
            >
              Manter
            </button>
            <button
              type="button"
              disabled={pendente}
              onClick={() =>
                executar(
                  () => excluirDespesa(aberto.despesa.id),
                  "Despesa excluída.",
                  () => setAberto(null),
                )
              }
              className={cn(
                botaoPrimario,
                "bg-destructive text-white hover:bg-destructive/85",
              )}
            >
              Excluir
            </button>
          </div>
        </Modal>
      ) : null}
    </>
  );
}

export function BotaoNovaDespesa({
  projetos,
  projetoFixo,
  hoje,
  rotulo = "Nova despesa",
}: {
  projetos: OpcaoProjeto[];
  projetoFixo?: string;
  hoje: string;
  rotulo?: string;
}) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        className={botaoSecundario}
      >
        <Plus className="size-4" aria-hidden="true" />
        {rotulo}
      </button>
      {aberto ? (
        <DialogoDespesa
          despesa={null}
          projetos={projetos}
          projetoFixo={projetoFixo}
          hoje={hoje}
          aberto
          aoMudar={setAberto}
        />
      ) : null}
    </>
  );
}

function DialogoRecorrencia({
  recorrencia,
  projetos,
  hoje,
  aberto,
  aoMudar,
}: {
  recorrencia: LinhaRecorrencia | null;
  projetos: OpcaoProjeto[];
  hoje: string;
  aberto: boolean;
  aoMudar: (v: boolean) => void;
}) {
  const { pendente, executar } = useExecutar();
  const [frequencia, setFrequencia] = useState(
    recorrencia?.frequencia ?? "mensal",
  );

  function salvar(form: FormData) {
    const v = (n: string) => String(form.get(n) ?? "");
    const dados = {
      descricao: v("descricao"),
      categoria: v("categoria") as CategoriaDespesa,
      valor: v("valor"),
      moeda: v("moeda") as Moeda,
      frequencia,
      dia: v("dia"),
      mes: frequencia === "anual" ? v("mes") : "0",
      inicio: v("inicio"),
      fim: v("fim"),
      projetoId: v("projetoId"),
      observacao: v("observacao"),
    };
    executar(
      () =>
        recorrencia
          ? salvarRecorrencia(recorrencia.id, dados)
          : criarRecorrencia(dados),
      recorrencia
        ? "Recorrência salva. Vale para as próximas."
        : "Recorrência criada.",
      () => aoMudar(false),
    );
  }

  return (
    <Modal
      aberto={aberto}
      aoMudar={aoMudar}
      titulo={recorrencia ? "Editar recorrência" : "Nova despesa recorrente"}
      descricao="Ela aparece em A pagar 7 dias antes de vencer, todo mês (ou todo ano)."
    >
      <form
        key={recorrencia?.id ?? "nova"}
        action={salvar}
        className="flex flex-col gap-5"
      >
        <Campo id="rc-descricao" label="Descrição">
          <input
            id="rc-descricao"
            name="descricao"
            required
            maxLength={160}
            placeholder="Ex.: Vercel Pro, Contador, Domínio victormts.dev"
            defaultValue={recorrencia?.descricao}
            className={campo}
          />
        </Campo>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Campo id="rc-categoria" label="Categoria">
            <select
              id="rc-categoria"
              name="categoria"
              defaultValue={recorrencia?.categoria ?? "ferramentas"}
              className={campo}
            >
              {CATEGORIAS_DESPESA.map((c) => (
                <option key={c} value={c}>
                  {CATEGORIA_DESPESA_LABEL[c]}
                </option>
              ))}
            </select>
          </Campo>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Campo id="rc-valor" label="Valor">
              <input
                id="rc-valor"
                name="valor"
                required
                inputMode="decimal"
                placeholder="0,00"
                defaultValue={
                  recorrencia
                    ? centavosParaCampo(recorrencia.valorCentavos)
                    : ""
                }
                className={campo}
              />
            </Campo>
            <Campo id="rc-moeda" label="Moeda">
              <select
                id="rc-moeda"
                name="moeda"
                defaultValue={recorrencia?.moeda ?? "BRL"}
                className={campo}
              >
                <option value="BRL">R$</option>
                <option value="USD">US$</option>
              </select>
            </Campo>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Campo id="rc-freq" label="Repete">
            <select
              id="rc-freq"
              value={frequencia}
              onChange={(e) =>
                setFrequencia(e.target.value as "mensal" | "anual")
              }
              className={campo}
            >
              <option value="mensal">Todo mês</option>
              <option value="anual">Todo ano</option>
            </select>
          </Campo>
          {frequencia === "anual" ? (
            <Campo id="rc-mes" label="Mês">
              <select
                id="rc-mes"
                name="mes"
                defaultValue={recorrencia?.mes ?? Number(hoje.slice(5, 7))}
                className={campo}
              >
                {MESES.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </Campo>
          ) : null}
          <Campo id="rc-dia" label="Dia">
            <input
              id="rc-dia"
              name="dia"
              type="number"
              required
              min={1}
              max={31}
              defaultValue={recorrencia?.dia ?? Number(hoje.slice(8, 10))}
              className={campo}
            />
          </Campo>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Campo id="rc-inicio" label="Começa em">
            <input
              id="rc-inicio"
              name="inicio"
              type="date"
              required
              defaultValue={recorrencia?.inicio ?? hoje}
              className={campo}
            />
          </Campo>
          <Campo id="rc-fim" label="Termina em" extra="(opcional)">
            <input
              id="rc-fim"
              name="fim"
              type="date"
              defaultValue={recorrencia?.fim ?? ""}
              className={campo}
            />
          </Campo>
        </div>
        <Campo
          id="rc-projeto"
          label="Projeto"
          extra="(ex.: domínio de um cliente)"
        >
          <SeletorProjeto
            id="rc-projeto"
            projetos={projetos}
            valor={recorrencia?.projetoId ?? null}
          />
        </Campo>
        <Campo id="rc-obs" label="Observação" extra="(opcional)">
          <textarea
            id="rc-obs"
            name="observacao"
            rows={2}
            maxLength={500}
            defaultValue={recorrencia?.observacao ?? ""}
            className={areaTexto}
          />
        </Campo>
        <button
          type="submit"
          disabled={pendente}
          className={`${botaoPrimario} self-end`}
        >
          {pendente
            ? "Salvando…"
            : recorrencia
              ? "Salvar"
              : "Criar recorrência"}
        </button>
      </form>
    </Modal>
  );
}

export function ListaRecorrencias({
  recorrencias,
  projetos,
  hoje,
}: {
  recorrencias: LinhaRecorrencia[];
  projetos: OpcaoProjeto[];
  hoje: string;
}) {
  const [editando, setEditando] = useState<LinhaRecorrencia | "nova" | null>(
    null,
  );
  const { pendente, executar } = useExecutar();
  const encerrada = (r: LinhaRecorrencia) => !!r.fim && r.fim < hoje;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-sm text-muted-foreground">
          Assinaturas e contas fixas. Cada uma vira uma despesa "a pagar" 7 dias
          antes de vencer.
        </p>
        <button
          type="button"
          onClick={() => setEditando("nova")}
          className={botaoSecundario}
        >
          <Plus className="size-4" aria-hidden="true" />
          Nova recorrente
        </button>
      </div>

      {recorrencias.length === 0 ? (
        <p className="py-8 text-body-sm text-muted-foreground">
          Nenhuma despesa recorrente ainda. Comece pelas fixas: hospedagem,
          domínios, ferramentas e contador.
        </p>
      ) : (
        <ul className="flex flex-col">
          {recorrencias.map((r) => {
            const fim = encerrada(r);
            return (
              <li
                key={r.id}
                className="flex flex-col gap-3 border-b border-border/60 py-4 first:border-t sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span
                      className={cn(
                        "text-body-sm",
                        (r.pausada || fim) && "text-muted-foreground",
                      )}
                    >
                      {r.descricao}
                    </span>
                    <span className="font-mono text-label-xs text-muted-foreground uppercase">
                      {CATEGORIA_DESPESA_LABEL[r.categoria]}
                    </span>
                  </div>
                  <span className="text-label-md text-muted-foreground">
                    {r.frequencia === "mensal"
                      ? `todo dia ${r.dia}`
                      : `todo ano em ${r.dia} de ${MESES[(r.mes ?? 1) - 1]}`}
                    {r.projetoNome ? ` · ${r.projetoNome}` : ""}
                    {fim
                      ? ` · encerrada em ${formatarDia(r.fim)}`
                      : r.pausada
                        ? " · pausada"
                        : ""}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto">
                  <span className="mr-2 font-mono text-body-sm tabular-nums">
                    {formatarDinheiro(r.valorCentavos, r.moeda)}
                    <span className="text-muted-foreground">
                      {r.frequencia === "mensal" ? "/mês" : "/ano"}
                    </span>
                  </span>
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
                      <DropdownMenuItem onSelect={() => setEditando(r)}>
                        Editar
                      </DropdownMenuItem>
                      {!fim ? (
                        <DropdownMenuItem
                          disabled={pendente}
                          onSelect={() =>
                            executar(
                              () => pausarRecorrencia(r.id, !r.pausada),
                              r.pausada
                                ? "Recorrência retomada."
                                : "Recorrência pausada.",
                            )
                          }
                        >
                          {r.pausada ? "Retomar" : "Pausar"}
                        </DropdownMenuItem>
                      ) : null}
                      {!fim ? (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            disabled={pendente}
                            onSelect={() =>
                              executar(
                                () => encerrarRecorrencia(r.id),
                                "Encerrada. O que já foi lançado continua lá.",
                              )
                            }
                          >
                            Encerrar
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
      )}

      {editando ? (
        <DialogoRecorrencia
          recorrencia={editando === "nova" ? null : editando}
          projetos={projetos}
          hoje={hoje}
          aberto
          aoMudar={(v) => !v && setEditando(null)}
        />
      ) : null}
    </div>
  );
}
