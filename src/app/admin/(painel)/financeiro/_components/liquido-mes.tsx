import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type {
  MesFinanceiro,
  Previsao,
} from "@/modules/financeiro/despesas-queries";
import {
  aliquotaParaTexto,
  CATEGORIA_DESPESA_LABEL,
  type CategoriaDespesa,
  resumoDoMes,
  somarMeses,
} from "@/modules/financeiro/despesas-regras";
import { nomeCompetencia } from "@/modules/financeiro/regras";
import { formatarDinheiro } from "@/modules/projetos/formatar";
import { titulosecao } from "../../_components/campos";

// Cores das séries validadas para o fundo escuro do painel (skill dataviz: CVD e contraste ok)
const COR_ENTRADA = "#3987e5";
const COR_SAIDA = "#d95926";

const MES_CURTO = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

const reais = (c: number) => formatarDinheiro(c, "BRL");

function curto(mes: string) {
  return `${MES_CURTO[Number(mes.slice(5, 7)) - 1]}${mes.endsWith("-01") ? ` ${mes.slice(2, 4)}` : ""}`;
}

function hrefMes(mes: string, visao: string) {
  const q = new URLSearchParams({ mes });
  if (visao !== "cobrancas") q.set("visao", visao);
  return `/admin/financeiro?${q.toString()}`;
}

export function LiquidoMes({
  serie,
  mes,
  mesAtual,
  visao,
  previsao,
  aliquota,
  categorias,
}: {
  serie: MesFinanceiro[];
  mes: string;
  mesAtual: string;
  visao: string;
  previsao: Previsao | null;
  aliquota: number | null;
  categorias: {
    categoria: CategoriaDespesa;
    total: number;
    lancamentos: number;
  }[];
}) {
  const atual = serie.find((s) => s.mes === mes) ?? serie[serie.length - 1];
  const nome = nomeCompetencia(mes);
  const imposto =
    atual.impostoOrigem === "real"
      ? "DAS lançado"
      : atual.impostoOrigem === "estimado"
        ? `estimado em ${aliquotaParaTexto(aliquota)}%`
        : "sem alíquota nas configurações";

  // Previsão até o fim do mês: soma o que ainda deve entrar e sair
  const previsto = previsao
    ? resumoDoMes({
        recebido: atual.recebido + previsao.aReceber,
        despesas: atual.despesas + previsao.aPagar,
        impostoReal: atual.impostoOrigem === "real" ? atual.imposto : null,
        aliquotaCentesimos: aliquota,
      })
    : null;

  const max = Math.max(
    1,
    ...serie.map((s) => Math.max(s.recebido, s.despesas + s.imposto)),
  );
  const vazio = serie.every((s) => s.recebido === 0 && s.despesas === 0);

  return (
    <section aria-labelledby="titulo-liquido" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="titulo-liquido"
          className="font-display text-h4 tracking-tight first-letter:uppercase"
        >
          Líquido de {nome}
        </h2>
        <nav aria-label="Mês" className="flex items-center gap-1">
          <Link
            href={hrefMes(somarMeses(mes, -1), visao)}
            scroll={false}
            aria-label="Mês anterior"
            className="press inline-flex size-10 items-center justify-center rounded-sm text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Link>
          {mes !== mesAtual ? (
            <Link
              href={hrefMes(mesAtual, visao)}
              scroll={false}
              className="press inline-flex min-h-10 items-center rounded-sm px-3 text-label-md text-muted-foreground hover:text-foreground"
            >
              Este mês
            </Link>
          ) : null}
          {mes < mesAtual ? (
            <Link
              href={hrefMes(somarMeses(mes, 1), visao)}
              scroll={false}
              aria-label="Próximo mês"
              className="press inline-flex size-10 items-center justify-center rounded-sm text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          ) : (
            <span className="inline-flex size-10" aria-hidden="true" />
          )}
        </nav>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-border/60 bg-border/60 lg:grid-cols-4">
        {[
          { rotulo: "Recebido", valor: atual.recebido, sinal: "" },
          { rotulo: "Despesas pagas", valor: atual.despesas, sinal: "− " },
          {
            rotulo: "Imposto",
            valor: atual.imposto,
            sinal: "− ",
            extra: imposto,
          },
        ].map((n) => (
          <div key={n.rotulo} className="flex flex-col gap-1 bg-background p-4">
            <dt className="text-label-md text-muted-foreground">{n.rotulo}</dt>
            <dd className="font-mono text-h4 tabular-nums">
              {n.valor ? n.sinal : ""}
              {reais(n.valor)}
            </dd>
            {n.extra ? (
              <dd className="text-label-xs text-muted-foreground">{n.extra}</dd>
            ) : null}
          </div>
        ))}
        <div className="flex flex-col gap-1 bg-foreground/[0.04] p-4">
          <dt className="text-label-md">Líquido (para você)</dt>
          <dd
            className={cn(
              "font-mono text-h4 font-semibold tabular-nums",
              atual.liquido < 0 ? "text-red-300" : "text-foreground",
            )}
          >
            {reais(atual.liquido)}
          </dd>
          {atual.liquido < 0 ? (
            <dd className="text-label-xs text-red-300">
              saiu mais do que entrou
            </dd>
          ) : null}
        </div>
      </dl>

      {atual.semConversao ? (
        <p className="rounded-sm border border-amber-200/30 bg-amber-200/5 px-4 py-3 text-body-sm text-amber-100">
          {atual.semConversao === 1
            ? "1 recebimento em dólar está"
            : `${atual.semConversao} recebimentos em dólar estão`}{" "}
          sem o valor em reais e ficaram fora do líquido. Edite o pagamento em
          Cobranças → Pagas.
        </p>
      ) : null}

      {previsto && previsao && (previsao.aReceber || previsao.aPagar) ? (
        <p className="text-body-sm text-muted-foreground">
          Até o fim do mês ainda{" "}
          {previsao.aReceber ? (
            <>
              entram{" "}
              <span className="text-foreground">
                {reais(previsao.aReceber)}
              </span>
            </>
          ) : null}
          {previsao.aReceber && previsao.aPagar ? " e " : ""}
          {previsao.aPagar ? (
            <>
              saem{" "}
              <span className="text-foreground">{reais(previsao.aPagar)}</span>
            </>
          ) : null}
          : o líquido previsto é{" "}
          <span
            className={cn(
              "font-mono tabular-nums",
              previsto.liquido < 0 ? "text-red-300" : "text-foreground",
            )}
          >
            {reais(previsto.liquido)}
          </span>
          .
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <figure className="flex flex-col gap-3">
          <figcaption className="flex flex-wrap items-center justify-between gap-3">
            <span className={titulosecao}>Últimos 12 meses</span>
            <span className="flex items-center gap-4 text-label-md text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-[2px]"
                  style={{ background: COR_ENTRADA }}
                  aria-hidden="true"
                />
                Entrou
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-[2px]"
                  style={{ background: COR_SAIDA }}
                  aria-hidden="true"
                />
                Saiu (despesas + imposto)
              </span>
            </span>
          </figcaption>

          {vazio ? (
            <p className="rounded-sm border border-border/60 px-4 py-10 text-center text-body-sm text-muted-foreground">
              Ainda não há recebimentos nem despesas pagas nesses meses.
            </p>
          ) : (
            <ol className="grid h-48 grid-cols-12 items-end gap-1 border-b border-border/60">
              {serie.map((s) => {
                const saiu = s.despesas + s.imposto;
                const ativo = s.mes === mes;
                return (
                  <li key={s.mes} className="relative h-full">
                    <Link
                      href={hrefMes(s.mes, visao)}
                      scroll={false}
                      aria-label={`${nomeCompetencia(s.mes)}: entrou ${reais(s.recebido)}, saiu ${reais(saiu)}, líquido ${reais(s.liquido)}`}
                      aria-current={ativo ? "true" : undefined}
                      className={cn(
                        "group flex h-full items-end justify-center gap-[2px] rounded-t-sm px-0.5 outline-none focus-visible:bg-foreground/10",
                        ativo
                          ? "bg-foreground/[0.06]"
                          : "hover:bg-foreground/[0.04]",
                      )}
                    >
                      <span
                        className="w-full max-w-3 rounded-t-[4px]"
                        style={{
                          height: `${(s.recebido / max) * 100}%`,
                          background: COR_ENTRADA,
                        }}
                      />
                      <span
                        className="w-full max-w-3 rounded-t-[4px]"
                        style={{
                          height: `${(saiu / max) * 100}%`,
                          background: COR_SAIDA,
                        }}
                      />
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden w-max -translate-x-1/2 flex-col gap-0.5 rounded-sm border border-border/60 bg-background px-3 py-2 text-label-md shadow-xl group-hover:flex group-focus-visible:flex"
                      >
                        <span className="font-medium first-letter:uppercase">
                          {nomeCompetencia(s.mes)}
                        </span>
                        <span className="font-mono tabular-nums">
                          Entrou {reais(s.recebido)}
                        </span>
                        <span className="font-mono tabular-nums">
                          Saiu {reais(saiu)}
                        </span>
                        <span className="font-mono tabular-nums">
                          Líquido {reais(s.liquido)}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
          {vazio ? null : (
            <ol className="grid grid-cols-12 gap-1" aria-hidden="true">
              {serie.map((s) => (
                <li
                  key={s.mes}
                  className={cn(
                    "text-center font-mono text-label-xs",
                    s.mes === mes ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {curto(s.mes)}
                </li>
              ))}
            </ol>
          )}
          <details className="text-body-sm">
            <summary className="min-h-11 cursor-pointer py-2 text-label-md text-muted-foreground hover:text-foreground">
              Ver em tabela
            </summary>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left">
                <thead className="text-label-md text-muted-foreground">
                  <tr>
                    <th className="py-2 font-normal">Mês</th>
                    <th className="py-2 text-right font-normal">Recebido</th>
                    <th className="py-2 text-right font-normal">Despesas</th>
                    <th className="py-2 text-right font-normal">Imposto</th>
                    <th className="py-2 text-right font-normal">Líquido</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums">
                  {[...serie].reverse().map((s) => (
                    <tr key={s.mes} className="border-t border-border/60">
                      <td className="py-2 font-sans first-letter:uppercase">
                        {nomeCompetencia(s.mes)}
                      </td>
                      <td className="py-2 text-right">{reais(s.recebido)}</td>
                      <td className="py-2 text-right">{reais(s.despesas)}</td>
                      <td className="py-2 text-right">
                        {reais(s.imposto)}
                        {s.impostoOrigem === "estimado" ? "*" : ""}
                      </td>
                      <td
                        className={cn(
                          "py-2 text-right",
                          s.liquido < 0 && "text-red-300",
                        )}
                      >
                        {reais(s.liquido)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="pt-2 text-label-md text-muted-foreground">
                * imposto estimado pela alíquota; vira o valor real quando o DAS
                do mês é lançado.
              </p>
            </div>
          </details>
        </figure>

        <section
          aria-labelledby="titulo-categorias"
          className="flex flex-col gap-3"
        >
          <h3 id="titulo-categorias" className={titulosecao}>
            Para onde foi em {MES_CURTO[Number(mes.slice(5, 7)) - 1]}
          </h3>
          {categorias.length === 0 ? (
            <p className="text-body-sm text-muted-foreground">
              Nenhuma despesa paga neste mês.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {categorias.map((c) => {
                const maior = categorias[0]?.total || 1;
                return (
                  <li key={c.categoria} className="flex flex-col gap-1">
                    <div className="flex items-baseline justify-between gap-3 text-body-sm">
                      <span>{CATEGORIA_DESPESA_LABEL[c.categoria]}</span>
                      <span className="font-mono tabular-nums">
                        {reais(c.total)}
                      </span>
                    </div>
                    <span
                      className="h-1.5 rounded-full bg-foreground/40"
                      style={{
                        width: `${Math.max(2, (c.total / maior) * 100)}%`,
                      }}
                      aria-hidden="true"
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </section>
  );
}
