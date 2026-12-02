import { MoveLeft } from "lucide-react";
import Link from "next/link";
import { listarClientesParaSelecao } from "@/modules/projetos/queries";
import { botaoPrimario, linkVoltar } from "../../_components/campos";
import { FormNovoProjetoComCliente } from "./_components/form-novo-projeto";

export const metadata = { title: "Novo projeto" };

type Props = { searchParams: Promise<{ cliente?: string }> };

export default async function NovoProjetoPage({ searchParams }: Props) {
  const [clientes, { cliente }] = await Promise.all([
    listarClientesParaSelecao(),
    searchParams,
  ]);

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <Link href="/admin/projetos" className={linkVoltar}>
        <MoveLeft className="size-3.5" aria-hidden="true" />
        Projetos
      </Link>
      <h1 className="font-display text-h2 tracking-tight">
        Novo <span className="italic text-muted-foreground">projeto.</span>
      </h1>

      {clientes.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-sm border border-dashed border-border p-6">
          <p className="text-body-md">
            Todo projeto pertence a um cliente, e ainda não há nenhum.
          </p>
          <Link href="/admin/clientes/novo" className={botaoPrimario}>
            Cadastrar cliente
          </Link>
        </div>
      ) : (
        <FormNovoProjetoComCliente
          clientes={clientes}
          clienteInicial={
            clientes.some((c) => c.id === cliente) ? cliente : undefined
          }
        />
      )}
    </div>
  );
}
