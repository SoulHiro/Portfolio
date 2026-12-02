"use client";

import Link from "next/link";
import { criarProjeto } from "@/modules/projetos/actions/projeto-actions";
import { campo, rotulo } from "../../../_components/campos";
import {
  CamposNovoProjeto,
  lerNovoProjeto,
} from "../../../_components/campos-formulario";
import { FormularioAcao } from "../../../_components/formulario-acao";

interface OpcaoCliente {
  id: string;
  nome: string;
  empresa: string | null;
}

export function FormNovoProjetoComCliente({
  clientes,
  clienteInicial,
}: {
  clientes: OpcaoCliente[];
  clienteInicial?: string;
}) {
  return (
    <FormularioAcao
      acao={(form) =>
        criarProjeto(String(form.get("clienteId") ?? ""), lerNovoProjeto(form))
      }
      textoBotao="Criar projeto"
      textoSalvando="Criando…"
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="clienteId" className={rotulo}>
          Cliente
        </label>
        <select
          id="clienteId"
          name="clienteId"
          required
          defaultValue={clienteInicial ?? ""}
          className={campo}
        >
          <option value="" disabled>
            Escolha o cliente
          </option>
          {clientes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.empresa ? `${c.nome} · ${c.empresa}` : c.nome}
            </option>
          ))}
        </select>
        <p className="text-body-sm text-muted-foreground">
          Não está na lista?{" "}
          <Link
            href="/admin/clientes/novo"
            className="underline decoration-border underline-offset-4 hover:text-foreground"
          >
            Cadastre o cliente primeiro
          </Link>
          .
        </p>
      </div>
      <CamposNovoProjeto />
    </FormularioAcao>
  );
}
