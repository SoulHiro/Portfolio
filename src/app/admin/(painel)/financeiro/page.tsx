import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  ABAS_FINANCEIRO,
  type AbaFinanceiro,
  buscarConfigFinanceiro,
  contarAbasFinanceiro,
  listarCobrancas,
  resumoFinanceiro,
} from "@/modules/financeiro/queries";
import { formatarDinheiro, hojeSP } from "@/modules/projetos/formatar";
import { ListaCobrancas } from "../_components/lista-cobrancas";
import { ConfigFinanceiroBotao } from "./_components/config-financeiro";

export const metadata = { title: "Financeiro" };

type Props = { searchParams: Promise<{ aba?: string }> };

const VAZIO: Record<AbaFinanceiro, string> = {
  a_vencer:
    "Nada a vencer. As cobranças nascem quando um projeto sai da Proposta.",
  atrasadas: "Ninguém devendo.",
  pagas: "Nenhum pagamento registrado ainda.",
};

export default async function FinanceiroPage({ searchParams }: Props) {
  const { aba: abaParam } = await searchParams;
  const aba: AbaFinanceiro = ABAS_FINANCEIRO.some((a) => a.id === abaParam)
    ? (abaParam as AbaFinanceiro)
    : "a_vencer";
  const [resumo, contagem, linhas, config] = await Promise.all([
    resumoFinanceiro(),
    contarAbasFinanceiro(),
    listarCobrancas(aba),
    buscarConfigFinanceiro(),
  ]);
  const hoje = hojeSP();
  const base = (process.env.BETTER_AUTH_URL ?? "https://victormts.dev").replace(
    /\/$/,
    "",
  );
  const mes = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    timeZone: "America/Sao_Paulo",
  }).format(new Date());

  return (
    <div className="flex flex-col gap-8">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-h2 tracking-tight">Financeiro</h1>
          <p className="text-body-sm text-muted-foreground">
            Quanto entra em {mes}, quem está devendo e o que falta cobrar.
          </p>
        </div>
        <ConfigFinanceiroBotao config={config} />
      </header>

      {!config.chavePix ? (
        <p className="rounded-sm border border-amber-200/30 bg-amber-200/5 px-4 py-3 text-body-sm text-amber-100">
          Cadastre a sua chave Pix nas configurações (ícone ao lado do título)
          para ela ir nas mensagens de cobrança.
        </p>
      ) : null}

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
                rotulo: `A receber em ${mes}`,
                valor: r.aReceberMes,
                extra: "inclui atrasadas",
              },
              {
                rotulo: `Recebido em ${mes}`,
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
                  href={
                    a.id === "a_vencer"
                      ? "/admin/financeiro"
                      : `/admin/financeiro?aba=${a.id}`
                  }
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
                        a.id === "atrasadas" ? "text-red-300" : "opacity-70",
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
    </div>
  );
}
