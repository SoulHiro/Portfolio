import { type NextRequest, NextResponse } from "next/server";
import {
  buscarPorToken,
  infoRequisicao,
  registrarEvento,
} from "@/modules/contratos/servico";

export const dynamic = "force-dynamic";

// PDF gerado e guardado no momento da assinatura: é sempre o mesmo arquivo (o hash dele está no banco)
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const c = await buscarPorToken(token);
  if (!c || c.status !== "assinado" || !c.pdfBase64) {
    return NextResponse.json({ error: "não encontrado" }, { status: 404 });
  }
  await registrarEvento(c.id, "pdf_baixado", await infoRequisicao());
  const pdf = Buffer.from(c.pdfBase64, "base64");
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="contrato-${c.numero}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
