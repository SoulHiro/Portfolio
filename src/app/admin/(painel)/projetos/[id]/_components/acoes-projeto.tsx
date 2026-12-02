"use client";

import { Ellipsis, Link2, SlidersHorizontal } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Projeto } from "@/db/schema/projetos";
import {
  excluirProjeto,
  mudarEtapa,
} from "@/modules/projetos/actions/projeto-actions";
import { destinosPermitidos } from "@/modules/projetos/constantes";
import { Modal, PainelLateral } from "../../../_components/painel-lateral";
import { FormDadosProjeto } from "./form-dados-projeto";
import { LinkCliente } from "./link-cliente";

interface OpcaoCliente {
  id: string;
  nome: string;
  empresa: string | null;
}

interface Props {
  projeto: Projeto;
  clientes: OpcaoCliente[];
  cliente: { nome: string; whatsapp: string | null };
  base: string;
}

const iconeBotao =
  "press inline-flex size-11 items-center justify-center rounded-sm border border-border/60 text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground data-[ativo=true]:text-foreground";

// Os três ícones do canto do projeto: tudo que é consultado de vez em quando fica guardado aqui
export function AcoesProjeto({ projeto: p, clientes, cliente, base }: Props) {
  const [dados, setDados] = useState(false);
  const [link, setLink] = useState(false);
  const [confirmar, setConfirmar] = useState<null | "cancelar" | "excluir">(
    null,
  );
  const [pendente, startTransition] = useTransition();
  const permitidos = destinosPermitidos(p.etapa, p.ultimaEtapaAtiva);

  function pausarOuCancelar(etapa: "pausado" | "cancelado") {
    startTransition(async () => {
      const r = await mudarEtapa(p.id, etapa);
      if (r.ok)
        toast.success(
          etapa === "pausado" ? "Projeto pausado." : "Projeto cancelado.",
        );
      else toast.error(r.error);
      setConfirmar(null);
    });
  }

  function excluir() {
    startTransition(async () => {
      // Se der certo, a action leva para a página do cliente
      const r = await excluirProjeto(p.id);
      if (r && !r.ok) toast.error(r.error);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setDados(true)}
        aria-label="Dados do projeto"
        title="Dados do projeto"
        className={iconeBotao}
      >
        <SlidersHorizontal className="size-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => setLink(true)}
        aria-label="Link do cliente"
        title="Link do cliente"
        data-ativo={Boolean(p.tokenAcompanhamento)}
        className={iconeBotao}
      >
        <Link2 className="size-4" aria-hidden="true" />
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Mais ações"
            title="Mais ações"
            className={iconeBotao}
          >
            <Ellipsis className="size-4" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          {permitidos.has("pausado") ? (
            <DropdownMenuItem
              onSelect={() => pausarOuCancelar("pausado")}
              disabled={pendente}
            >
              Pausar projeto
            </DropdownMenuItem>
          ) : null}
          {permitidos.has("cancelado") ? (
            <DropdownMenuItem onSelect={() => setConfirmar("cancelar")}>
              Cancelar projeto
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setConfirmar("excluir")}
          >
            Excluir projeto
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <PainelLateral
        aberto={dados}
        aoMudar={setDados}
        titulo="Dados do projeto"
        descricao="Cliente, valores, datas, links e escopo."
      >
        <FormDadosProjeto
          key={`${p.etapa}-${p.iniciadoEm}-${p.entregueEm}-${p.clienteId}`}
          projeto={p}
          clientes={clientes}
        />
      </PainelLateral>

      <Modal
        aberto={link}
        aoMudar={setLink}
        titulo="Link do cliente"
        descricao="Página só de leitura com a etapa, as tarefas e a data prevista. Sem valores, notas ou cronograma."
      >
        <LinkCliente
          projetoId={p.id}
          base={base}
          token={p.tokenAcompanhamento}
          whatsappCliente={cliente.whatsapp}
          nomeCliente={cliente.nome}
          emIngles={p.moeda === "USD"}
        />
      </Modal>

      <Modal
        aberto={confirmar !== null}
        aoMudar={(v) => !v && setConfirmar(null)}
        titulo={
          confirmar === "excluir" ? `Excluir ${p.nome}?` : `Cancelar ${p.nome}?`
        }
        descricao={
          confirmar === "excluir"
            ? "O projeto, as tarefas, as sprints e o histórico somem do painel. O cliente continua. Não dá para desfazer."
            : "O projeto vai para Cancelados e dá para retomar depois. Se ainda estava na proposta, o contato vira Perdido."
        }
      >
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmar(null)}
            className="press min-h-11 rounded-sm border border-border px-4 text-label-md"
          >
            Voltar
          </button>
          <button
            type="button"
            disabled={pendente}
            onClick={() =>
              confirmar === "excluir"
                ? excluir()
                : pausarOuCancelar("cancelado")
            }
            className="press min-h-11 rounded-sm bg-destructive px-4 text-label-md font-medium text-white disabled:opacity-60"
          >
            {pendente
              ? "Aguarde…"
              : confirmar === "excluir"
                ? "Excluir"
                : "Cancelar projeto"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
