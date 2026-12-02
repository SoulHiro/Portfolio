"use client";

import { IconBrandWhatsapp } from "@tabler/icons-react";
import { ArrowUpRight, Copy } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  desativarLinkAcompanhamento,
  gerarLinkAcompanhamento,
} from "@/modules/projetos/actions/projeto-actions";
import { botaoSecundario, titulosecao } from "../../../_components/campos";

interface Props {
  projetoId: string;
  base: string;
  token: string | null;
  whatsappCliente: string | null;
  nomeCliente: string;
  emIngles: boolean;
}

export function LinkCliente({
  projetoId,
  base,
  token,
  whatsappCliente,
  nomeCliente,
  emIngles,
}: Props) {
  const [pendente, startTransition] = useTransition();
  const [confirmarTroca, setConfirmarTroca] = useState(false);
  // Endereço vem do servidor: o mesmo HTML no servidor e no navegador
  const url = token ? `${base}/acompanhar/${token}` : null;

  function gerar() {
    setConfirmarTroca(false);
    startTransition(async () => {
      const r = await gerarLinkAcompanhamento(projetoId);
      if (r.ok)
        toast.success(
          token ? "Link trocado. O antigo parou de funcionar." : "Link criado.",
        );
      else toast.error(r.error);
    });
  }

  function desativar() {
    startTransition(async () => {
      const r = await desativarLinkAcompanhamento(projetoId);
      if (r.ok) toast.success("Link desativado.");
      else toast.error(r.error);
    });
  }

  async function copiar() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não foi possível copiar. Selecione o link e copie.");
    }
  }

  const primeiroNome = nomeCliente.split(" ")[0];
  const mensagem = emIngles
    ? `Hi ${primeiroNome}! Here you can follow your project's progress: ${url}`
    : `Oi, ${primeiroNome}! Por este link você acompanha o andamento do seu projeto: ${url}`;

  return (
    <section aria-labelledby="link-cliente" className="flex flex-col gap-4">
      <h2 id="link-cliente" className={titulosecao}>
        Acompanhamento do cliente
      </h2>

      {!token ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-body-sm text-muted-foreground text-pretty">
            Um link só de leitura com a etapa, as entregas e a data prevista.
            Sem valores, notas ou cronograma.
          </p>
          <button
            type="button"
            onClick={gerar}
            disabled={pendente}
            className={botaoSecundario}
          >
            {pendente ? "Gerando…" : "Gerar link para o cliente"}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <label htmlFor="url-cliente" className="sr-only">
            Link do cliente
          </label>
          <input
            id="url-cliente"
            readOnly
            value={url ?? ""}
            onFocus={(e) => e.currentTarget.select()}
            className="min-h-11 w-full rounded-sm border border-border bg-foreground/[0.03] px-3 font-mono text-label-xs text-muted-foreground focus-visible:border-foreground focus-visible:outline-none"
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copiar} className={botaoSecundario}>
              <Copy className="size-4" aria-hidden="true" />
              Copiar
            </button>
            {url ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className={botaoSecundario}
              >
                <ArrowUpRight className="size-4" aria-hidden="true" />
                Abrir
              </a>
            ) : null}
            {whatsappCliente && url ? (
              <a
                href={`https://wa.me/${whatsappCliente}?text=${encodeURIComponent(mensagem)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={botaoSecundario}
              >
                <IconBrandWhatsapp className="size-4" aria-hidden="true" />
                Enviar no WhatsApp
              </a>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-x-4 text-label-md">
            <button
              type="button"
              onClick={() =>
                confirmarTroca ? gerar() : setConfirmarTroca(true)
              }
              disabled={pendente}
              className="min-h-11 text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
            >
              {confirmarTroca
                ? "Clique de novo: o link antigo vai parar"
                : "Trocar link"}
            </button>
            <button
              type="button"
              onClick={desativar}
              disabled={pendente}
              className="min-h-11 text-muted-foreground underline decoration-border underline-offset-4 hover:text-destructive"
            >
              Desativar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
