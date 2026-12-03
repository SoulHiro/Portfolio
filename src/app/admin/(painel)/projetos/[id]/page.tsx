import { ArrowUpRight, MoveLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cn } from "@/lib/utils";
import { formatarData } from "@/modules/contatos/formatar";
import { numeroContrato } from "@/modules/contratos/render";
import { contratosDoProjeto } from "@/modules/contratos/servico";
import {
  margemDoProjeto,
  projetosParaDespesa,
} from "@/modules/financeiro/despesas-queries";
import {
  buscarConfigFinanceiro,
  cobrancasDoProjeto,
} from "@/modules/financeiro/queries";
import { statusCobranca } from "@/modules/financeiro/regras";
import {
  cronogramaDoProjeto,
  ETAPAS_COM_TEMPO,
  etapasVisitadas,
  previsaoEntrega,
  TIPO_LABEL,
  tempoPorEtapa,
} from "@/modules/projetos/constantes";
import { formatarDia, hojeSP, infoPrazo } from "@/modules/projetos/formatar";
import {
  buscarProjeto,
  cronogramaDoModelo,
  listarClientesParaSelecao,
} from "@/modules/projetos/queries";
import { linkVoltar } from "../../_components/campos";
import { EtapaBadge, PrazoTexto } from "../../_components/etapa-badge";
import { AcoesProjeto } from "./_components/acoes-projeto";
import { ContratosProjeto } from "./_components/contratos-projeto";
import { Cronograma, type LinhaCronograma } from "./_components/cronograma";
import { FinanceiroProjeto } from "./_components/financeiro-projeto";
import { FormEvento } from "./_components/form-evento";
import { ItemNota } from "./_components/item-nota";
import { Revisao } from "./_components/revisao";
import { TarefasProjeto } from "./_components/tarefas-projeto";
import { TrilhoEtapas } from "./_components/trilho-etapas";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aba?: string }>;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ABAS = [
  { id: "tarefas", label: "Tarefas" },
  { id: "historico", label: "Histórico" },
  { id: "cronograma", label: "Cronograma" },
  { id: "financeiro", label: "Financeiro" },
  { id: "contrato", label: "Contrato" },
] as const;
type Aba = (typeof ABAS)[number]["id"];

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const dados = UUID.test(id) ? await buscarProjeto(id) : null;
  return { title: dados?.projeto.nome ?? "Projeto" };
}

export default async function ProjetoPage({ params, searchParams }: Props) {
  const [{ id }, { aba: abaParam }] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const [dados, clientes, cobrancas, configFin, contratosProjeto] =
    await Promise.all([
      buscarProjeto(id),
      listarClientesParaSelecao(),
      cobrancasDoProjeto(id),
      buscarConfigFinanceiro(),
      contratosDoProjeto(id),
    ]);
  if (!dados) notFound();
  const { projeto: p, cliente, eventos, tarefas, sprints } = dados;
  const aba: Aba = ABAS.some((a) => a.id === abaParam)
    ? (abaParam as Aba)
    : "tarefas";
  const hoje = hojeSP();
  // Despesas e margem só quando a aba Financeiro está aberta
  const [margem, projetosOpcoes] =
    aba === "financeiro"
      ? await Promise.all([margemDoProjeto(p.id), projetosParaDespesa()])
      : [null, []];

  // Cronograma e previsão (usados no aviso da aba e na aba Cronograma)
  const visitadas = etapasVisitadas(
    eventos.filter((e) => e.tipo === "etapa").map((e) => e.texto),
    p.etapa,
  );
  const plano = cronogramaDoProjeto(
    p.tipo,
    p.cronogramaDias,
    await cronogramaDoModelo(p.tipo),
  );
  const reais = tempoPorEtapa(eventos);
  const referencia =
    p.etapa === "pausado" || p.etapa === "cancelado"
      ? (p.ultimaEtapaAtiva ?? "proposta")
      : p.etapa;
  const iRef = (ETAPAS_COM_TEMPO as readonly string[]).indexOf(referencia);
  const noAr = p.etapa === "publicado" || p.etapa === "manutencao";
  const linhasCronograma: LinhaCronograma[] = ETAPAS_COM_TEMPO.map((e, i) => {
    const chegou = noAr || (iRef !== -1 && i <= iRef);
    return {
      etapa: e,
      ideal: plano[e],
      real: chegou && reais[e] !== undefined ? reais[e] : null,
      atual: e === p.etapa,
      pulada: chegou && !visitadas.includes(e) && e !== referencia,
    };
  });
  const previsao =
    !noAr && p.etapa !== "cancelado"
      ? previsaoEntrega(referencia, plano, reais[referencia] ?? 0, visitadas)
      : null;
  const previsaoIso = previsao
    ? new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
      }).format(previsao)
    : null;

  const feitas = tarefas.filter((t) => t.status === "feito").length;
  const cobrancasAtrasadas = cobrancas.filter(
    (c) => statusCobranca(c, hoje) === "atrasada",
  ).length;
  const esperando = tarefas.filter((t) => t.status === "esperando").length;
  const base = (process.env.BETTER_AUTH_URL ?? "https://victormts.dev").replace(
    /\/$/,
    "",
  );
  const links = [
    {
      href: noAr ? p.urlProducao : p.urlPrevia,
      label: noAr ? "Site" : "Prévia",
    },
    { href: p.urlNotion, label: "Notion" },
  ].filter((l): l is { href: string; label: string } => Boolean(l.href));

  return (
    <div className="flex flex-col gap-8">
      <Link href="/admin/projetos" className={linkVoltar}>
        <MoveLeft className="size-3.5" aria-hidden="true" />
        Projetos
      </Link>

      {/* Cabeçalho: o que é, de quem é e como está. O resto fica nos ícones. */}
      <header className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="font-display text-h2 tracking-tight text-balance">
              {p.nome}
            </h1>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-muted-foreground">
              <Link
                href={`/admin/clientes/${cliente.id}`}
                className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              >
                {cliente.empresa ?? cliente.nome}
              </Link>
              <EtapaBadge etapa={p.etapa} />
              <span>{TIPO_LABEL[p.tipo]}</span>
              {p.prazo && !noAr && p.etapa !== "cancelado" ? (
                <span>
                  <PrazoTexto info={infoPrazo(p.prazo, hoje)} />
                </span>
              ) : null}
              {tarefas.length > 0 ? (
                <span className="font-mono text-label-xs tabular-nums">
                  {feitas}/{tarefas.length} tarefas
                </span>
              ) : null}
              {esperando > 0 ? (
                <span className="text-amber-200">
                  {esperando} esperando o cliente
                </span>
              ) : null}
              {links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 hover:text-foreground"
                >
                  {l.label}
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              ))}
            </p>
          </div>
          <AcoesProjeto
            projeto={p}
            clientes={clientes}
            cliente={{ nome: cliente.nome, whatsapp: cliente.whatsapp }}
            base={base}
          />
        </div>

        <TrilhoEtapas
          projetoId={p.id}
          etapa={p.etapa}
          ultimaEtapaAtiva={p.ultimaEtapaAtiva}
          visitadas={visitadas}
        />
        {p.etapa === "revisao" ? (
          <Revisao
            projetoId={p.id}
            rodadas={p.revisaoRodadas}
            aguardando={p.revisaoAguardando}
            desde={p.revisaoDesde}
            aprovadoEm={p.aprovadoEm}
            hoje={hoje}
          />
        ) : null}
      </header>

      <nav
        aria-label="Seções do projeto"
        className="-mx-4 overflow-x-auto px-4"
      >
        <ul className="flex min-w-max gap-1 border-b border-border/60">
          {ABAS.map((a) => {
            const ativa = a.id === aba;
            const contagem =
              a.id === "tarefas"
                ? tarefas.length - feitas
                : a.id === "historico"
                  ? eventos.filter((e) => e.tipo === "nota").length
                  : null;
            const alerta =
              (a.id === "cronograma" &&
                Boolean(previsaoIso && p.prazo && previsaoIso > p.prazo)) ||
              (a.id === "financeiro" && cobrancasAtrasadas > 0);
            return (
              <li key={a.id}>
                <Link
                  href={
                    a.id === "tarefas"
                      ? `/admin/projetos/${p.id}`
                      : `/admin/projetos/${p.id}?aba=${a.id}`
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
                  {contagem ? (
                    <span className="font-mono text-label-xs tabular-nums opacity-70">
                      {contagem}
                    </span>
                  ) : null}
                  {alerta ? (
                    <>
                      <span
                        className="size-1.5 rounded-full bg-red-300"
                        aria-hidden="true"
                      />
                      <span className="sr-only">
                        {a.id === "financeiro"
                          ? "(cobrança atrasada)"
                          : "(previsão passa do prazo)"}
                      </span>
                    </>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {aba === "tarefas" ? (
        <TarefasProjeto
          projetoId={p.id}
          tarefas={tarefas.map((t) => ({
            id: t.id,
            titulo: t.titulo,
            status: t.status,
            sprintId: t.sprintId,
            inicio: t.inicio,
            fim: t.fim,
          }))}
          sprints={sprints.map((s) => ({
            id: s.id,
            nome: s.nome,
            objetivo: s.objetivo,
            inicio: s.inicio,
            fim: s.fim,
          }))}
          hoje={hoje}
          prazo={p.prazo}
          inicioProjeto={p.iniciadoEm}
        />
      ) : aba === "historico" ? (
        <section
          aria-label="Histórico"
          className="flex max-w-2xl flex-col gap-4"
        >
          <FormEvento projetoId={p.id} />
          <ol className="flex flex-col">
            {eventos.map((e) =>
              e.tipo === "nota" ? (
                <ItemNota
                  key={e.id}
                  projetoId={p.id}
                  id={e.id}
                  texto={e.texto}
                  quando={formatarData(e.criadoEm)}
                />
              ) : (
                <li
                  key={e.id}
                  className="flex flex-col gap-1 border-b border-border/60 py-3 first:border-t"
                >
                  <span className="font-mono text-label-xs text-muted-foreground">
                    {formatarData(e.criadoEm)} · etapa
                  </span>
                  <p className="text-body-sm text-muted-foreground">
                    {e.texto}
                  </p>
                </li>
              ),
            )}
          </ol>
        </section>
      ) : aba === "financeiro" ? (
        <FinanceiroProjeto
          projetoId={p.id}
          moeda={p.moeda}
          valorCentavos={p.valorCentavos}
          mensalidadeCentavos={p.mensalidadeCentavos}
          diaVencimento={p.diaVencimento}
          cobrancas={cobrancas}
          hoje={hoje}
          base={base}
          chavePix={configFin.chavePix}
          percentualPadrao={configFin.percentualEntrada}
          margem={margem}
          projetos={projetosOpcoes}
        />
      ) : aba === "contrato" ? (
        <ContratosProjeto
          projetoId={p.id}
          contratos={contratosProjeto.map((c) => ({
            id: c.id,
            numero: numeroContrato(
              c.numero,
              Number(
                new Intl.DateTimeFormat("en-CA", {
                  year: "numeric",
                  timeZone: "America/Sao_Paulo",
                }).format(c.criadoEm),
              ),
            ),
            tipo: c.tipo,
            status: c.status,
            data: formatarData(c.assinadoEm ?? c.enviadoEm ?? c.criadoEm),
          }))}
        />
      ) : (
        <div className="max-w-2xl">
          <Cronograma
            key={JSON.stringify(p.cronogramaDias)}
            projetoId={p.id}
            linhas={linhasCronograma}
            personalizado={Boolean(
              p.cronogramaDias && Object.keys(p.cronogramaDias).length,
            )}
            previsao={previsaoIso ? formatarDia(previsaoIso) : null}
            prazo={p.prazo ? formatarDia(p.prazo) : null}
            estouraPrazo={Boolean(
              p.prazo && previsaoIso && previsaoIso > p.prazo,
            )}
          />
        </div>
      )}
    </div>
  );
}
