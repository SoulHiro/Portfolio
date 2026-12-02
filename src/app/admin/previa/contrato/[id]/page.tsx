import { MoveLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContratoCliente } from "@/components/contrato-cliente";
import { requireAdmin } from "@/lib/auth";
import { buscarContrato, textoAtual } from "@/modules/contratos/servico";

type Props = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Prévia do contrato" };

// Fora do (painel) de propósito: sem o cabeçalho do painel, a tela fica igual à do cliente.
// Não registra "aberto pelo cliente" e os botões não salvam nem enviam nada.
export default async function PreviaContratoPage({ params }: Props) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const r = await buscarContrato(id);
  if (!r) notFound();
  const c = r.contrato;

  return (
    <>
      <aside
        aria-label="Aviso de prévia"
        className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-amber-300 px-4 py-2 text-body-sm text-neutral-900 print:hidden"
      >
        <p>
          <strong>Prévia: é assim que o cliente vê.</strong> Nada aqui é salvo
          nem enviado
          {c.status === "rascunho"
            ? "; o cliente só consegue abrir depois que você enviar"
            : ""}
          .
        </p>
        <Link
          href={`/admin/contratos/${c.id}`}
          className="inline-flex min-h-9 items-center gap-1.5 font-medium underline underline-offset-4"
        >
          <MoveLeft className="size-3.5" aria-hidden="true" />
          Voltar ao painel
        </Link>
      </aside>
      <ContratoCliente c={c} atual={await textoAtual(c)} previa />
    </>
  );
}
