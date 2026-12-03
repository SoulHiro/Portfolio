import { timingSafeEqual } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { AvisoDiario, SECOES } from "@/emails/aviso-diario";
import {
  gerarDespesasRecorrentesDoDia,
  gerarMensalidadesDoDia,
} from "@/modules/financeiro/automacoes";
import { montarAvisoDiario } from "@/modules/projetos/aviso-diario";
import { formatarDia, hojeSP } from "@/modules/projetos/formatar";

// Chamado pela Vercel todo dia às 8h (vercel.json). A Vercel manda
// "Authorization: Bearer <CRON_SECRET>"; qualquer outra chamada é recusada.
export const dynamic = "force-dynamic";

function autorizado(req: NextRequest): boolean {
  const segredo = process.env.CRON_SECRET ?? "";
  const enviado =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!segredo || enviado.length !== segredo.length) return false;
  return timingSafeEqual(Buffer.from(enviado), Buffer.from(segredo));
}

export async function GET(req: NextRequest) {
  if (!autorizado(req)) {
    return NextResponse.json({ error: "não autorizado" }, { status: 401 });
  }

  const base = (process.env.BETTER_AUTH_URL ?? "https://victormts.dev").replace(
    /\/$/,
    "",
  );
  // ?previa=1 devolve o conteúdo sem mandar e-mail nem criar mensalidades (para testar)
  const previa = req.nextUrl.searchParams.get("previa") === "1";
  // Primeiro as mensalidades do mês: assim a régua já enxerga as que nasceram hoje
  const mensalidadesCriadas = previa
    ? 0
    : await gerarMensalidadesDoDia(hojeSP());
  const despesasCriadas = previa
    ? 0
    : await gerarDespesasRecorrentesDoDia(hojeSP());
  const itens = await montarAvisoDiario(base);

  if (itens.length === 0 || previa) {
    return NextResponse.json({
      enviado: false,
      mensalidadesCriadas,
      despesasCriadas,
      itens,
    });
  }

  const to = process.env.NOTIFY_EMAIL;
  if (!to)
    return NextResponse.json({ error: "NOTIFY_EMAIL vazio" }, { status: 500 });

  const data = formatarDia(hojeSP());
  // Assunto com a contagem de cada grupo entre colchetes: dá para filtrar no Gmail
  const contagem = SECOES.map((s) => ({
    ...s,
    n: itens.filter((i) => i.tipo === s.tipo).length,
  }))
    .filter((s) => s.n > 0)
    .map((s) => `[${s.n} ${s.titulo.toLowerCase()}]`)
    .join(" ");

  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: "Painel victormts.dev <contato@victormts.dev>",
    to,
    subject: `[Aviso diário] ${contagem}`,
    react: AvisoDiario({ itens, data, painelUrl: `${base}/admin/projetos` }),
  });
  if (error) {
    console.error("[aviso-diario] falha no envio", error);
    return NextResponse.json({ error: "falha no envio" }, { status: 502 });
  }
  return NextResponse.json({
    enviado: true,
    mensalidadesCriadas,
    total: itens.length,
  });
}
