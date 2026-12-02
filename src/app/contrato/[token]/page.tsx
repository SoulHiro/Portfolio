import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContratoCliente } from "@/components/contrato-cliente";
import {
  buscarPorToken,
  infoRequisicao,
  registrarEvento,
  textoAtual,
} from "@/modules/contratos/servico";

type Props = { params: Promise<{ token: string }> };

// Página do cliente: lê, completa os dados e assina. Depois de assinado, vira a página de verificação.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contrato",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ContratoClientePage({ params }: Props) {
  const { token } = await params;
  const c = await buscarPorToken(token);
  if (!c || c.status === "rascunho" || c.status === "cancelado") notFound();
  await registrarEvento(c.id, "visualizado", await infoRequisicao());
  return <ContratoCliente c={c} atual={await textoAtual(c)} />;
}
