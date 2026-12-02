import { ArrowUpRight, MoveLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatarData } from "@/modules/contatos/formatar";
import { excluirProjeto } from "@/modules/projetos/actions/projeto-actions";
import { etapasVisitadas, TIPO_LABEL } from "@/modules/projetos/constantes";
import {
  formatarDia,
  formatarDinheiro,
  infoPrazo,
} from "@/modules/projetos/formatar";
import { buscarProjeto } from "@/modules/projetos/queries";
import { linkVoltar, titulosecao } from "../../_components/campos";
import { EtapaBadge, PrazoTexto } from "../../_components/etapa-badge";
import { ExcluirComConfirmacao } from "../../_components/excluir-com-confirmacao";
import { Checklist } from "./_components/checklist";
import { FormDadosProjeto } from "./_components/form-dados-projeto";
import { FormEvento } from "./_components/form-evento";
import { TrilhoEtapas } from "./_components/trilho-etapas";

type Props = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const dados = UUID.test(id) ? await buscarProjeto(id) : null;
  return { title: dados?.projeto.nome ?? "Projeto" };
}

export default async function ProjetoPage({ params }: Props) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const dados = await buscarProjeto(id);
  if (!dados) notFound();
  const { projeto: p, cliente, eventos, tarefas } = dados;

  const links = [
    { href: p.urlProducao, label: "Site no ar" },
    { href: p.urlPrevia, label: "Prévia" },
    { href: p.urlRepositorio, label: "Repositório" },
    { href: p.urlNotion, label: "Notion" },
  ].filter((l): l is { href: string; label: string } => Boolean(l.href));

  return (
    <div className="flex flex-col gap-10">
      <Link href="/admin/projetos" className={linkVoltar}>
        <MoveLeft className="size-3.5" aria-hidden="true" />
        Projetos
      </Link>

      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <EtapaBadge etapa={p.etapa} />
          <span className="font-mono text-label-xs text-muted-foreground">
            {TIPO_LABEL[p.tipo]} · criado em {formatarData(p.criadoEm)}
          </span>
        </div>
        <h1 className="font-display text-h2 tracking-tight text-balance">
          {p.nome}
        </h1>
        <p className="text-body-md text-muted-foreground">
          Cliente:{" "}
          <Link
            href={`/admin/clientes/${cliente.id}`}
            className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            {cliente.empresa
              ? `${cliente.nome} · ${cliente.empresa}`
              : cliente.nome}
          </Link>
        </p>

        {/* Resumo rápido: o que se olha toda vez que abre o projeto */}
        <dl className="grid grid-cols-2 gap-x-8 gap-y-4 border-y border-border/60 py-5 sm:grid-cols-4">
          <div className="flex flex-col gap-1">
            <dt className={titulosecao}>Valor</dt>
            <dd className="text-body-md tabular-nums">
              {formatarDinheiro(p.valorCentavos, p.moeda)}
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className={titulosecao}>Mensalidade</dt>
            <dd className="text-body-md tabular-nums">
              {p.mensalidadeCentavos
                ? `${formatarDinheiro(p.mensalidadeCentavos, p.moeda)}/mês`
                : "—"}
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className={titulosecao}>Prazo</dt>
            <dd className="text-body-md">
              {formatarDia(p.prazo)}
              {p.prazo &&
              p.etapa !== "publicado" &&
              p.etapa !== "manutencao" ? (
                <span className="block text-body-sm">
                  <PrazoTexto info={infoPrazo(p.prazo)} />
                </span>
              ) : null}
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className={titulosecao}>Início → entrega</dt>
            <dd className="text-body-md tabular-nums">
              {formatarDia(p.iniciadoEm)} → {formatarDia(p.entregueEm)}
            </dd>
          </div>
        </dl>

        {links.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {links.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-border px-3.5 text-label-md text-muted-foreground hover:border-foreground hover:text-foreground"
                >
                  {l.label}
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </header>

      <section aria-labelledby="etapas" className="flex flex-col gap-4">
        <h2 id="etapas" className={titulosecao}>
          Etapa
        </h2>
        <TrilhoEtapas
          projetoId={p.id}
          etapa={p.etapa}
          ultimaEtapaAtiva={p.ultimaEtapaAtiva}
          visitadas={etapasVisitadas(
            eventos.filter((e) => e.tipo === "etapa").map((e) => e.texto),
            p.etapa,
          )}
        />
      </section>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
        <div className="flex flex-col gap-12">
          <Checklist
            projetoId={p.id}
            tarefas={tarefas.map(({ id, titulo, feita }) => ({
              id,
              titulo,
              feita,
            }))}
          />

          <section aria-labelledby="linha" className="flex flex-col gap-4">
            <h2 id="linha" className={titulosecao}>
              Linha do tempo
            </h2>
            <FormEvento projetoId={p.id} />
            <ol className="flex flex-col">
              {eventos.map((e) => (
                <li
                  key={e.id}
                  className="flex flex-col gap-1 border-b border-border/60 py-4 first:border-t"
                >
                  <span className="font-mono text-label-xs text-muted-foreground">
                    {formatarData(e.criadoEm)}
                    {e.tipo === "etapa" ? " · etapa" : ""}
                  </span>
                  <p
                    className={
                      e.tipo === "etapa"
                        ? "text-body-sm text-muted-foreground"
                        : "whitespace-pre-wrap text-body-md text-pretty"
                    }
                  >
                    {e.texto}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="flex flex-col gap-10">
          {/* A chave remonta o formulário quando a etapa preenche datas sozinha */}
          <FormDadosProjeto
            key={`${p.etapa}-${p.iniciadoEm}-${p.entregueEm}`}
            projeto={p}
          />
          <ExcluirComConfirmacao
            rotuloBotao="Excluir projeto"
            titulo={`Excluir ${p.nome}?`}
            descricao="O projeto, a checklist e a linha do tempo somem do painel. O cliente continua. Não dá para desfazer."
            acao={excluirProjeto.bind(null, p.id)}
          />
        </div>
      </div>
    </div>
  );
}
