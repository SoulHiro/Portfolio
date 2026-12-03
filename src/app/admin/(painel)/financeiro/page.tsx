import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  ABAS_DESPESAS,
  type AbaDespesas,
  contarDespesas,
  gastosPorCategoria,
  listarDespesas,
  listarRecorrencias,
  previsaoDoMes,
  projetosParaDespesa,
  serieFinanceira,
} from "@/modules/financeiro/despesas-queries";
import {
  mesDe,
  mesValido,
  ultimosMeses,
} from "@/modules/financeiro/despesas-regras";
import {
  ABAS_FINANCEIRO,
  type AbaFinanceiro,
  buscarConfigFinanceiro,
  contarAbasFinanceiro,
  listarCobrancas,
  resumoFinanceiro,
} from "@/modules/financeiro/queries";
import { formatarDinheiro, hojeSP } from "@/modules/projetos/formatar";
import {
  BotaoNovaDespesa,
  ListaDespesas,
  ListaRecorrencias,
} from "../_components/despesas";
import { ListaCobrancas } from "../_components/lista-cobrancas";
import { ConfigFinanceiroBotao } from "./_components/config-financeiro";
import { LiquidoMes } from "./_components/liquido-mes";

export const metadata = { title: "Financeiro" };

type Props = {
  searchParams: Promise<{ aba?: string; visao?: string; mes?: string }>;
};

const VAZIO: Record<AbaFinanceiro, string> = {
  a_vencer:
    "Nada a vencer. As cobranças nascem quando um projeto sai da Proposta.",
  atrasadas: "Ninguém devendo.",
  pagas: "Nenhum pagamento registrado ainda.",
};

const VAZIO_DESPESAS: Record<Exclude<AbaDespesas, "recorrentes">, string> = {
  a_pagar: "Nenhuma conta a pagar.",
  pagas: "Nenhuma despesa paga neste mês.",
};

export default async function FinanceiroPage({ searchParams }: Props) {
  const sp = await searchParams;
  const hoje = hojeSP();
  const mesAtual = mesDe(hoje);
  const mes = mesValido(sp.mes) && sp.mes <= mesAtual ? sp.mes : mesAtual;
  const visao = sp.visao === "despesas" ? "despesas" : "cobrancas";
  const aba: AbaFinanceiro = ABAS_FINANCEIRO.some((a) => a.id === sp.aba)
    ? (sp.aba as AbaFinanceiro)
    : "a_vencer";
  const abaDespesa: AbaDespesas = ABAS_DESPESAS.some((a) => a.id === sp.aba)
    ? (sp.aba as AbaDespesas)
    : "a_pagar";

  const [
    resumo,
    contagem,
    linhas,
    config,
    serie,
    previsao,
    categorias,
    contagemDespesas,
    projetosOpcoes,
  ] = await Promise.all([
    resumoFinanceiro(),
    contarAbasFinanceiro(),
    visao === "cobrancas" ? listarCobrancas(aba) : Promise.resolve([]),
    buscarConfigFinanceiro(),
    serieFinanceira(ultimosMeses(mes, 12)),
    mes === mesAtual ? previsaoDoMes(mes) : Promise.resolve(null),
    gastosPorCategoria(mes),
    contarDespesas(mes),
    projetosParaDespesa(),
  ]);
  const [despesasLista, recorrencias] =
    visao === "despesas"
      ? await Promise.all([
          abaDespesa === "recorrentes"
            ? Promise.resolve([])
            : listarDespesas(abaDespesa, mes),
          abaDespesa === "recorrentes"
            ? listarRecorrencias()
            : Promise.resolve([]),
        ])
      : [[], []];
  const base = (process.env.BETTER_AUTH_URL ?? "https://victormts.dev").replace(
    /\/$/,
    "",
  );
  const nomeMes = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
  const linkVisao = (v: string, extra?: string) => {
    const q = new URLSearchParams();
    if (v !== "cobrancas") q.set("visao", v);
    if (mes !== mesAtual) q.set("mes", mes);
    if (extra) q.set("aba", extra);
    const t = q.toString();
    return t ? `/admin/financeiro?${t}` : "/admin/financeiro";
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-h2 tracking-tight">Financeiro</h1>
          <p className="text-body-sm text-muted-foreground">
            Quanto entra, quanto sai e quanto sobra para você.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <BotaoNovaDespesa projetos={projetosOpcoes} hoje={hoje} />
          <ConfigFinanceiroBotao config={config} />
        </div>
      </header>

      {!config.chavePix ? (
        <p className="rounded-sm border border-amber-200/30 bg-amber-200/5 px-4 py-3 text-body-sm text-amber-100">
          Cadastre a sua chave Pix nas configurações (ícone ao lado do título)
          para ela ir nas mensagens de cobrança.
        </p>
      ) : null}

      <LiquidoMes
        serie={serie}
        mes={mes}
        mesAtual={mesAtual}
        visao={visao}
        previsao={previsao}
        aliquota={config.aliquotaImposto}
        categorias={categorias}
      />

      <nav aria-label="Visão" className="flex gap-2">
        {[
          {
            id: "cobrancas",
            label: "Cobranças",
            n: contagem.atrasadas,
            tom: "text-red-300",
          },
          {
            id: "despesas",
            label: "Despesas",
            n: contagemDespesas.atrasadas,
            tom: "text-red-300",
          },
        ].map((v) => (
          <Link
            key={v.id}
            href={linkVisao(v.id)}
            scroll={false}
            aria-current={visao === v.id ? "page" : undefined}
            className={cn(
              "press inline-flex min-h-11 items-center gap-2 rounded-sm border px-4 text-label-md",
              visao === v.id
                ? "border-foreground text-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {v.label}
            {v.n ? (
              <span
                className={cn("font-mono text-label-xs tabular-nums", v.tom)}
              >
                {v.n} {v.n === 1 ? "atrasada" : "atrasadas"}
              </span>
            ) : null}
          </Link>
        ))}
      </nav>

      {visao === "despesas" ? (
        <>
          <nav aria-label="Despesas" className="-mx-4 overflow-x-auto px-4">
            <ul className="flex min-w-max gap-1 border-b border-border/60">
              {ABAS_DESPESAS.map((a) => {
                const ativa = a.id === abaDespesa;
                const n =
                  a.id === "a_pagar"
                    ? contagemDespesas.a_pagar
                    : a.id === "pagas"
                      ? contagemDespesas.pagas
                      : contagemDespesas.recorrentes;
                return (
                  <li key={a.id}>
                    <Link
                      href={linkVisao(
                        "despesas",
                        a.id === "a_pagar" ? undefined : a.id,
                      )}
                      aria-current={ativa ? "page" : undefined}
                      scroll={false}
                      className={cn(
                        "-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-label-md transition-colors",
                        ativa
                          ? "border-foreground text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {a.id === "pagas" && mes !== mesAtual
                        ? "Pagas no mês escolhido"
                        : a.label}
                      {n ? (
                        <span className="font-mono text-label-xs tabular-nums opacity-70">
                          {n}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          {abaDespesa === "recorrentes" ? (
            <ListaRecorrencias
              recorrencias={recorrencias}
              projetos={projetosOpcoes}
              hoje={hoje}
            />
          ) : (
            <ListaDespesas
              despesas={despesasLista}
              projetos={projetosOpcoes}
              hoje={hoje}
              vazio={VAZIO_DESPESAS[abaDespesa]}
            />
          )}
        </>
      ) : (
        <>
          {resumo.map((r) => (
            <section
              key={r.moeda}
              aria-label={`Resumo em ${r.moeda}`}
              className="flex flex-col gap-3"
            >
              {resumo.length > 1 ? (
                <h2 className="font-mono text-label-xs tracking-widest text-muted-foreground uppercase">
                  {r.moeda === "BRL" ? "Em reais" : "Em dólar"}
                </h2>
              ) : null}
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-border/60 bg-border/60 lg:grid-cols-4">
                {[
                  {
                    rotulo: `A receber em ${nomeMes}`,
                    valor: r.aReceberMes,
                    extra: "inclui atrasadas",
                  },
                  {
                    rotulo: `Recebido em ${nomeMes}`,
                    valor: r.recebidoMes,
                    tom: "text-emerald-300",
                  },
                  {
                    rotulo: "Em atraso",
                    valor: r.emAtraso,
                    extra: r.atrasadas
                      ? `${r.atrasadas} ${r.atrasadas === 1 ? "cobrança" : "cobranças"}`
                      : undefined,
                    tom: r.emAtraso ? "text-red-300" : undefined,
                  },
                  {
                    rotulo: "Mensalidades (MRR)",
                    valor: r.mrr,
                    extra: `${r.mensalidadesAtivas} ${r.mensalidadesAtivas === 1 ? "cliente" : "clientes"}`,
                  },
                ].map((n) => (
                  <div
                    key={n.rotulo}
                    className="flex flex-col gap-1 bg-background p-4"
                  >
                    <dt className="text-label-md text-muted-foreground first-letter:uppercase">
                      {n.rotulo}
                    </dt>
                    <dd className={cn("font-mono text-h4 tabular-nums", n.tom)}>
                      {formatarDinheiro(n.valor, r.moeda)}
                    </dd>
                    {n.extra ? (
                      <dd className="text-label-xs text-muted-foreground">
                        {n.extra}
                      </dd>
                    ) : null}
                  </div>
                ))}
              </dl>
            </section>
          ))}

          <nav aria-label="Cobranças" className="-mx-4 overflow-x-auto px-4">
            <ul className="flex min-w-max gap-1 border-b border-border/60">
              {ABAS_FINANCEIRO.map((a) => {
                const ativa = a.id === aba;
                return (
                  <li key={a.id}>
                    <Link
                      href={linkVisao(
                        "cobrancas",
                        a.id === "a_vencer" ? undefined : a.id,
                      )}
                      aria-current={ativa ? "page" : undefined}
                      scroll={false}
                      className={cn(
                        "-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-label-md transition-colors",
                        ativa
                          ? "border-foreground text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {a.label}
                      {contagem[a.id] ? (
                        <span
                          className={cn(
                            "font-mono text-label-xs tabular-nums",
                            a.id === "atrasadas"
                              ? "text-red-300"
                              : "opacity-70",
                          )}
                        >
                          {contagem[a.id]}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <ListaCobrancas
            cobrancas={linhas}
            hoje={hoje}
            base={base}
            chavePix={config.chavePix}
            mostrarProjeto
            vazio={VAZIO[aba]}
          />
        </>
      )}
    </div>
  );
}
