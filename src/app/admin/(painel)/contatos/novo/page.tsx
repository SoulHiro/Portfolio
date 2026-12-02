import { MoveLeft } from "lucide-react";
import Link from "next/link";
import { listarEtiquetas } from "@/modules/contatos/queries";
import { FormNovoContato } from "./_components/form-novo-contato";

export const metadata = { title: "Novo contato" };

export default async function NovoContatoPage() {
  const sugestoes = await listarEtiquetas();

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <Link
        href="/admin"
        className="inline-flex min-h-11 w-fit items-center gap-2 text-label-md text-muted-foreground transition-colors hover:text-foreground"
      >
        <MoveLeft className="size-3.5" aria-hidden="true" />
        Contatos
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-h2 tracking-tight">
          Novo <span className="italic text-muted-foreground">contato.</span>
        </h1>
        <p className="text-body-sm text-muted-foreground">
          Para quem chegou fora do site: WhatsApp, Instagram, indicação ou
          prospecção.
        </p>
      </div>
      <FormNovoContato sugestoes={sugestoes} />
    </div>
  );
}
