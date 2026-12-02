import { MoveLeft } from "lucide-react";
import Link from "next/link";
import { linkVoltar } from "../../_components/campos";
import { FormNovoCliente } from "./_components/form-novo-cliente";

export const metadata = { title: "Novo cliente" };

export default function NovoClientePage() {
  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <Link href="/admin/clientes" className={linkVoltar}>
        <MoveLeft className="size-3.5" aria-hidden="true" />
        Clientes
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-h2 tracking-tight">
          Novo <span className="italic text-muted-foreground">cliente.</span>
        </h1>
        <p className="text-body-sm text-muted-foreground">
          Se a pessoa já está em Contatos, prefira o botão “Virar cliente” na
          página dela: os dados vêm preenchidos e o status do contato acompanha
          o projeto.
        </p>
      </div>
      <FormNovoCliente />
    </div>
  );
}
