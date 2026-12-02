"use client";

import { IconBrandWhatsapp } from "@tabler/icons-react";
import { ArrowUpRight, Copy, Send } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  cancelarContrato,
  enviarContrato,
  excluirRascunho,
  restaurarTexto,
  salvarContrato,
  voltarParaRascunho,
} from "@/modules/contratos/actions/contrato-actions";
import { CAMPOS, type CampoContrato } from "@/modules/contratos/render";
import {
  centavosParaCampo,
  textoParaCentavos,
} from "@/modules/projetos/formatar";
import {
  areaTexto,
  botaoPrimario,
  botaoSecundario,
  campo,
  rotulo,
  titulosecao,
} from "../../../_components/campos";
import { Modal } from "../../../_components/painel-lateral";

const GRUPOS: { id: CampoContrato["grupo"]; titulo: string }[] = [
  { id: "contratante", titulo: "Contratante (cliente)" },
  { id: "projeto", titulo: "Projeto e escopo" },
  { id: "aditivo", titulo: "Itens do aditivo" },
  { id: "valores", titulo: "Valores" },
  { id: "mensalidade", titulo: "Manutenção mensal" },
  { id: "contratada", titulo: "Contratada (sua empresa)" },
];

const SO_PJ = new Set([
  "contratanteRazaoSocial",
  "contratanteRepresentante",
  "contratanteRepresentanteCpf",
]);

type Resultado = { ok: boolean; error?: string } | undefined;

export function EditorContrato({
  id,
  tipo,
  dados: inicial,
  texto: textoInicial,
}: {
  id: string;
  tipo: "contrato" | "aditivo";
  dados: Record<string, string>;
  texto: string;
}) {
  const [pendente, startTransition] = useTransition();
  const [pj, setPj] = useState(inicial.tipoPessoa === "pj");
  const [confirmarEnvio, setConfirmarEnvio] = useState(false);

  function ler(form: HTMLFormElement) {
    const fd = new FormData(form);
    const dados: Record<string, string> = {};
    for (const c of CAMPOS) {
      const v = String(fd.get(c.chave) ?? inicial[c.chave] ?? "");
      if (c.tipo === "dinheiro") {
        const centavos = textoParaCentavos(v);
        if (centavos === "invalido")
          throw new Error(`${c.rotulo}: valor inválido.`);
        dados[c.chave] = centavos === null ? "" : String(centavos);
      } else dados[c.chave] = v;
    }
    return { dados, texto: String(fd.get("texto") ?? textoInicial) };
  }

  function executar(acao: () => Promise<Resultado>, sucesso?: string) {
    startTransition(async () => {
      try {
        const r = await acao();
        if (r && !r.ok) toast.error(r.error ?? "Algo deu errado.");
        else if (sucesso) toast.success(sucesso);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Algo deu errado.");
      }
    });
  }

  function salvar(form: HTMLFormElement, depois?: () => Promise<Resultado>) {
    executar(
      async () => {
        const r = await salvarContrato(id, ler(form));
        if (!r.ok || !depois) return r;
        return depois();
      },
      depois
        ? "Contrato enviado. O link foi para o e-mail do cliente."
        : "Salvo.",
    );
  }

  const grupos = GRUPOS.filter((g) =>
    tipo === "aditivo" ? g.id !== "mensalidade" : g.id !== "aditivo",
  );

  return (
    <form
      id="form-contrato"
      onSubmit={(e) => {
        e.preventDefault();
        salvar(e.currentTarget);
      }}
      className="flex flex-col gap-8"
    >
      {grupos.map((g) => (
        <fieldset key={g.id} className="flex flex-col gap-4">
          <legend className={`${titulosecao} mb-4`}>{g.titulo}</legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {CAMPOS.filter((c) => c.grupo === g.id)
              .filter((c) => pj || !SO_PJ.has(c.chave))
              .map((c) => {
                const valor =
                  c.tipo === "dinheiro"
                    ? centavosParaCampo(
                        inicial[c.chave] ? Number(inicial[c.chave]) : null,
                      )
                    : (inicial[c.chave] ?? "");
                const idCampo = `ct-${c.chave}`;
                const largo =
                  c.tipo === "area" || c.chave === "contratanteEndereco";
                return (
                  <div
                    key={c.chave}
                    className={`flex flex-col gap-2 ${largo ? "sm:col-span-2" : ""}`}
                  >
                    <label htmlFor={idCampo} className={rotulo}>
                      {c.rotulo}
                      {c.cliente ? (
                        <span className="text-muted-foreground">
                          {" "}
                          (o cliente pode preencher)
                        </span>
                      ) : null}
                    </label>
                    {c.tipo === "pessoa" ? (
                      <select
                        id={idCampo}
                        name={c.chave}
                        defaultValue={inicial[c.chave] || "pf"}
                        onChange={(e) => setPj(e.target.value === "pj")}
                        className={campo}
                      >
                        <option value="pf">Pessoa física</option>
                        <option value="pj">Empresa</option>
                      </select>
                    ) : c.tipo === "moeda" ? (
                      <select
                        id={idCampo}
                        name={c.chave}
                        defaultValue={valor || "BRL"}
                        className={campo}
                      >
                        <option value="BRL">Real (R$)</option>
                        <option value="USD">Dólar (US$)</option>
                      </select>
                    ) : c.tipo === "area" ? (
                      <textarea
                        id={idCampo}
                        name={c.chave}
                        rows={6}
                        defaultValue={valor}
                        placeholder={c.placeholder}
                        className={areaTexto}
                      />
                    ) : (
                      <input
                        id={idCampo}
                        name={c.chave}
                        type={
                          c.tipo === "email"
                            ? "email"
                            : c.tipo === "numero"
                              ? "number"
                              : "text"
                        }
                        inputMode={
                          c.tipo === "dinheiro" ? "decimal" : undefined
                        }
                        min={c.tipo === "numero" ? 0 : undefined}
                        defaultValue={valor}
                        placeholder={c.placeholder}
                        className={campo}
                      />
                    )}
                  </div>
                );
              })}
          </div>
        </fieldset>
      ))}

      <details className="rounded-sm border border-border/60 p-4">
        <summary className="cursor-pointer text-label-md">
          Texto do contrato (avançado)
        </summary>
        <div className="mt-4 flex flex-col gap-3">
          <p className="text-body-sm text-muted-foreground">
            Edite cláusulas só para este cliente. Mantenha os campos entre{" "}
            {"{{ }}"} e os blocos [[se …]] … [[fim]]: eles são preenchidos pelos
            dados acima. Use ## e ### para títulos, - para itens e ** para
            negrito.
          </p>
          <label htmlFor="ct-texto" className="sr-only">
            Texto do contrato
          </label>
          <textarea
            id="ct-texto"
            name="texto"
            rows={24}
            defaultValue={textoInicial}
            className={`${areaTexto} font-mono text-label-xs`}
          />
          <button
            type="button"
            disabled={pendente}
            onClick={() =>
              executar(() => restaurarTexto(id), "Texto do modelo restaurado.")
            }
            className={`${botaoSecundario} self-start`}
          >
            Restaurar o texto do modelo
          </button>
        </div>
      </details>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-2 border-t border-border/60 bg-background/95 px-4 py-3 backdrop-blur">
        <button type="submit" disabled={pendente} className={botaoSecundario}>
          {pendente ? "Salvando…" : "Salvar"}
        </button>
        <button
          type="button"
          disabled={pendente}
          onClick={() => setConfirmarEnvio(true)}
          className={botaoPrimario}
        >
          <Send className="size-4" aria-hidden="true" />
          Salvar e enviar para assinatura
        </button>
        <button
          type="button"
          disabled={pendente}
          onClick={() => executar(() => excluirRascunho(id))}
          className="ml-auto min-h-11 text-label-md text-muted-foreground underline decoration-border underline-offset-4 hover:text-destructive"
        >
          Excluir rascunho
        </button>
      </div>

      <Modal
        aberto={confirmarEnvio}
        aoMudar={setConfirmarEnvio}
        titulo="Enviar para assinatura?"
        descricao="O contrato fica travado para edição e o cliente recebe o link por e-mail. Para mudar algo depois, volte para rascunho: o link atual deixa de funcionar."
      >
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmarEnvio(false)}
            className={botaoSecundario}
          >
            Voltar
          </button>
          <button
            type="button"
            disabled={pendente}
            onClick={() => {
              setConfirmarEnvio(false);
              const form = document.getElementById(
                "form-contrato",
              ) as HTMLFormElement | null;
              if (form) salvar(form, () => enviarContrato(id));
            }}
            className={botaoPrimario}
          >
            Enviar
          </button>
        </div>
      </Modal>
    </form>
  );
}

// Contrato enviado: link para o cliente e as saídas (voltar para rascunho ou cancelar)
export function AcoesEnviado({
  id,
  url,
  whatsapp,
  nome,
}: {
  id: string;
  url: string;
  whatsapp: string | null;
  nome: string;
}) {
  const [pendente, startTransition] = useTransition();
  const [confirmar, setConfirmar] = useState<null | "rascunho" | "cancelar">(
    null,
  );
  const primeiro = nome.trim().split(/\s+/)[0] ?? "";
  const mensagem = `Oi, ${primeiro}! Segue o contrato para você ler e assinar: ${url}\n\nA assinatura é confirmada por um código que chega no seu e-mail.`;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não foi possível copiar.");
    }
  }

  function executar(acao: () => Promise<Resultado>, sucesso: string) {
    startTransition(async () => {
      const r = await acao();
      if (r && !r.ok) toast.error(r.error ?? "Algo deu errado.");
      else toast.success(sucesso);
      setConfirmar(null);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor="link-contrato" className="sr-only">
        Link do contrato
      </label>
      <input
        id="link-contrato"
        readOnly
        value={url}
        onFocus={(e) => e.currentTarget.select()}
        className="min-h-11 w-full rounded-sm border border-border bg-foreground/[0.03] px-3 font-mono text-label-xs text-muted-foreground"
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copiar} className={botaoSecundario}>
          <Copy className="size-4" aria-hidden="true" />
          Copiar link
        </button>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={botaoSecundario}
        >
          <ArrowUpRight className="size-4" aria-hidden="true" />
          Abrir como o cliente vê
        </a>
        {whatsapp ? (
          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(mensagem)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={botaoSecundario}
          >
            <IconBrandWhatsapp className="size-4" aria-hidden="true" />
            Mandar no WhatsApp
          </a>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-x-4">
        <button
          type="button"
          onClick={() => setConfirmar("rascunho")}
          className="min-h-11 text-label-md text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
        >
          Voltar para rascunho
        </button>
        <button
          type="button"
          onClick={() => setConfirmar("cancelar")}
          className="min-h-11 text-label-md text-muted-foreground underline decoration-border underline-offset-4 hover:text-destructive"
        >
          Cancelar contrato
        </button>
      </div>
      <Modal
        aberto={confirmar !== null}
        aoMudar={(v) => !v && setConfirmar(null)}
        titulo={
          confirmar === "rascunho"
            ? "Voltar para rascunho?"
            : "Cancelar o contrato?"
        }
        descricao={
          confirmar === "rascunho"
            ? "O link atual deixa de funcionar e um código pendente é descartado. Depois de editar, envie de novo."
            : "O link deixa de funcionar e o contrato não pode mais ser assinado. Fica no histórico como cancelado."
        }
      >
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmar(null)}
            className={botaoSecundario}
          >
            Voltar
          </button>
          <button
            type="button"
            disabled={pendente}
            onClick={() =>
              confirmar === "rascunho"
                ? executar(
                    () => voltarParaRascunho(id),
                    "Voltou para rascunho.",
                  )
                : executar(() => cancelarContrato(id), "Contrato cancelado.")
            }
            className={botaoPrimario}
          >
            Confirmar
          </button>
        </div>
      </Modal>
    </div>
  );
}
