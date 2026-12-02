"use client";

import {
  atualizarCliente,
  criarProjeto,
} from "@/modules/projetos/actions/projeto-actions";
import {
  CamposCliente,
  CamposNovoProjeto,
  lerCliente,
  lerNovoProjeto,
} from "../../../_components/campos-formulario";
import { FormularioAcao } from "../../../_components/formulario-acao";

interface DadosCliente {
  id: string;
  nome: string;
  empresa: string | null;
  email: string | null;
  whatsapp: string | null;
  cidade: string | null;
  observacoes: string | null;
}

export function FormEditarCliente({ cliente: c }: { cliente: DadosCliente }) {
  // WhatsApp salvo com 55 na frente; no campo mostra só DDD + número
  const whats =
    c.whatsapp?.startsWith("55") && c.whatsapp.length <= 13
      ? c.whatsapp.slice(2)
      : c.whatsapp;
  return (
    <FormularioAcao
      acao={(form) => atualizarCliente(c.id, lerCliente(form))}
      textoBotao="Salvar dados"
      sucesso="Cliente atualizado."
    >
      <CamposCliente
        padrao={{
          nome: c.nome,
          empresa: c.empresa ?? "",
          email: c.email ?? "",
          whatsapp: whats ?? "",
          cidade: c.cidade ?? "",
          observacoes: c.observacoes ?? "",
        }}
      />
    </FormularioAcao>
  );
}

export function FormNovoProjeto({ clienteId }: { clienteId: string }) {
  return (
    <FormularioAcao
      acao={(form) => criarProjeto(clienteId, lerNovoProjeto(form))}
      textoBotao="Criar projeto"
      textoSalvando="Criando…"
    >
      <CamposNovoProjeto />
    </FormularioAcao>
  );
}
