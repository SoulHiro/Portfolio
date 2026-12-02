"use client";

import { criarCliente } from "@/modules/projetos/actions/projeto-actions";
import {
  CamposCliente,
  lerCliente,
} from "../../../_components/campos-formulario";
import { FormularioAcao } from "../../../_components/formulario-acao";

export function FormNovoCliente() {
  return (
    <FormularioAcao
      acao={(form) => criarCliente(lerCliente(form))}
      textoBotao="Salvar cliente"
    >
      <CamposCliente />
    </FormularioAcao>
  );
}
