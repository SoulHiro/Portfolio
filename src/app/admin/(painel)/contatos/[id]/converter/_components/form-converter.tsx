"use client";

import {
  type ClienteInput,
  converterContato,
  type NovoProjetoInput,
} from "@/modules/projetos/actions/projeto-actions";
import { titulosecao } from "../../../../_components/campos";
import {
  CamposCliente,
  CamposNovoProjeto,
  lerCliente,
  lerNovoProjeto,
} from "../../../../_components/campos-formulario";
import { FormularioAcao } from "../../../../_components/formulario-acao";

interface Props {
  contatoId: string;
  cliente: ClienteInput;
  projeto: NovoProjetoInput;
  orcamentoPedido?: string;
}

export function FormConverter({
  contatoId,
  cliente,
  projeto,
  orcamentoPedido,
}: Props) {
  return (
    <FormularioAcao
      acao={(form) =>
        converterContato(contatoId, lerCliente(form), lerNovoProjeto(form))
      }
      textoBotao="Criar cliente e projeto"
      textoSalvando="Criando…"
    >
      <section aria-labelledby="sec-cliente" className="flex flex-col gap-5">
        <h2 id="sec-cliente" className={titulosecao}>
          Cliente
        </h2>
        <CamposCliente padrao={cliente} />
      </section>

      <section
        aria-labelledby="sec-projeto"
        className="flex flex-col gap-5 border-t border-border/60 pt-8"
      >
        <div className="flex flex-col gap-1">
          <h2 id="sec-projeto" className={titulosecao}>
            Primeiro projeto
          </h2>
          {orcamentoPedido ? (
            <p className="text-body-sm text-muted-foreground">
              No pedido, a pessoa indicou o orçamento:{" "}
              <strong className="text-foreground">{orcamentoPedido}</strong>
            </p>
          ) : null}
        </div>
        <CamposNovoProjeto padrao={projeto} />
      </section>
    </FormularioAcao>
  );
}
