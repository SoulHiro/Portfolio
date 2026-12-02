"use client";

import type { Projeto } from "@/db/schema/projetos";
import { atualizarProjeto } from "@/modules/projetos/actions/projeto-actions";
import {
  MOEDAS,
  TIPO_LABEL,
  TIPOS_PROJETO,
} from "@/modules/projetos/constantes";
import { centavosParaCampo } from "@/modules/projetos/formatar";
import {
  areaTexto,
  campo,
  opcional,
  rotulo,
  titulosecao,
} from "../../../_components/campos";
import { FormularioAcao } from "../../../_components/formulario-acao";

const LINKS = [
  {
    nome: "urlProducao",
    label: "Site no ar",
    placeholder: "https://cliente.com.br",
  },
  {
    nome: "urlPrevia",
    label: "Prévia",
    placeholder: "https://projeto.vercel.app",
  },
  {
    nome: "urlRepositorio",
    label: "Repositório",
    placeholder: "https://github.com/…",
  },
  {
    nome: "urlNotion",
    label: "Página no Notion",
    placeholder: "https://www.notion.so/…",
  },
] as const;

type DadosEditaveis = Pick<
  Projeto,
  | "id"
  | "clienteId"
  | "nome"
  | "tipo"
  | "moeda"
  | "valorCentavos"
  | "mensalidadeCentavos"
  | "diaVencimento"
  | "prazo"
  | "iniciadoEm"
  | "entregueEm"
  | "escopo"
  | "urlProducao"
  | "urlPrevia"
  | "urlRepositorio"
  | "urlNotion"
>;

interface OpcaoCliente {
  id: string;
  nome: string;
  empresa: string | null;
}

export function FormDadosProjeto({
  projeto: p,
  clientes,
}: {
  projeto: DadosEditaveis;
  clientes: OpcaoCliente[];
}) {
  async function salvar(form: FormData) {
    const v = (n: string) => String(form.get(n) ?? "");
    return atualizarProjeto(p.id, {
      clienteId: v("clienteId"),
      nome: v("nome"),
      tipo: v("tipo") as DadosEditaveis["tipo"],
      moeda: v("moeda") as DadosEditaveis["moeda"],
      valor: v("valor"),
      mensalidade: v("mensalidade"),
      diaVencimento: v("diaVencimento"),
      prazo: v("prazo"),
      iniciadoEm: v("iniciadoEm"),
      entregueEm: v("entregueEm"),
      escopo: v("escopo"),
      urlProducao: v("urlProducao"),
      urlPrevia: v("urlPrevia"),
      urlRepositorio: v("urlRepositorio"),
      urlNotion: v("urlNotion"),
    });
  }

  return (
    <FormularioAcao
      acao={salvar}
      textoBotao="Salvar dados"
      sucesso="Dados salvos."
    >
      <section aria-labelledby="dados" className="flex flex-col gap-5">
        <h2 id="dados" className={titulosecao}>
          Dados do projeto
        </h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2 sm:col-span-2">
            <label htmlFor="nome" className={rotulo}>
              Nome
            </label>
            <input
              id="nome"
              name="nome"
              required
              maxLength={120}
              defaultValue={p.nome}
              className={campo}
            />
          </div>
          <div className="flex flex-col gap-2 sm:col-span-2">
            <label htmlFor="clienteId" className={rotulo}>
              Cliente
            </label>
            <select
              id="clienteId"
              name="clienteId"
              defaultValue={p.clienteId}
              className={campo}
            >
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.empresa ? `${c.nome} · ${c.empresa}` : c.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="tipo" className={rotulo}>
              Tipo
            </label>
            <select
              id="tipo"
              name="tipo"
              defaultValue={p.tipo}
              className={campo}
            >
              {TIPOS_PROJETO.map((t) => (
                <option key={t} value={t}>
                  {TIPO_LABEL[t]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="moeda" className={rotulo}>
              Moeda
            </label>
            <select
              id="moeda"
              name="moeda"
              defaultValue={p.moeda}
              className={campo}
            >
              {MOEDAS.map((m) => (
                <option key={m} value={m}>
                  {m === "BRL" ? "Real (R$)" : "Dólar (US$)"}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="valor" className={rotulo}>
              Valor do projeto
            </label>
            <input
              id="valor"
              name="valor"
              inputMode="decimal"
              placeholder="1.200,00"
              defaultValue={centavosParaCampo(p.valorCentavos)}
              className={campo}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="mensalidade" className={rotulo}>
              Mensalidade <span className={opcional}>(manutenção)</span>
            </label>
            <input
              id="mensalidade"
              name="mensalidade"
              inputMode="decimal"
              placeholder="150,00"
              defaultValue={centavosParaCampo(p.mensalidadeCentavos)}
              className={campo}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="diaVencimento" className={rotulo}>
              Dia de vencimento{" "}
              <span className={opcional}>(da mensalidade)</span>
            </label>
            <input
              id="diaVencimento"
              name="diaVencimento"
              type="number"
              min={1}
              max={31}
              inputMode="numeric"
              placeholder="10"
              defaultValue={p.diaVencimento ?? ""}
              className={campo}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="prazo" className={rotulo}>
              Prazo de entrega
            </label>
            <input
              id="prazo"
              name="prazo"
              type="date"
              defaultValue={p.prazo ?? ""}
              className={campo}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <label htmlFor="iniciadoEm" className={rotulo}>
                Início
              </label>
              <input
                id="iniciadoEm"
                name="iniciadoEm"
                type="date"
                defaultValue={p.iniciadoEm ?? ""}
                className={campo}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="entregueEm" className={rotulo}>
                Entrega
              </label>
              <input
                id="entregueEm"
                name="entregueEm"
                type="date"
                defaultValue={p.entregueEm ?? ""}
                className={campo}
              />
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:col-span-2">
            <label htmlFor="escopo" className={rotulo}>
              Escopo{" "}
              <span className={opcional}>
                (um item por linha: vira a lista do contrato)
              </span>
            </label>
            <textarea
              id="escopo"
              name="escopo"
              rows={5}
              maxLength={8000}
              placeholder={
                "Página inicial\nPágina Sobre\nFormulário de contato com envio por e-mail\nSEO básico"
              }
              defaultValue={p.escopo ?? ""}
              className={areaTexto}
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="links" className="flex flex-col gap-5">
        <h2 id="links" className={titulosecao}>
          Links
        </h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {LINKS.map((l) => (
            <div key={l.nome} className="flex flex-col gap-2">
              <label htmlFor={l.nome} className={rotulo}>
                {l.label}
              </label>
              <input
                id={l.nome}
                name={l.nome}
                type="url"
                inputMode="url"
                placeholder={l.placeholder}
                defaultValue={p[l.nome] ?? ""}
                className={campo}
              />
            </div>
          ))}
        </div>
      </section>
    </FormularioAcao>
  );
}
