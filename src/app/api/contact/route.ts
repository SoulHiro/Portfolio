import { type NextRequest, NextResponse } from "next/server";
import { CAMPO_ARMADILHA, mesmaOrigem } from "@/lib/anti-bot/regras";
import { verificarEnvio } from "@/lib/anti-bot/verificar-envio";
import { contactSchema } from "@/lib/schemas/contact";
import { registrarContato } from "@/modules/contatos/registrar-contato";

// O formulário traduz o código do erro (Contact.form.error*)
const falha = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

// Não mandar e-mail de confirmação para o endereço digitado: ninguém prova que
// é dono dele, e robôs usavam isso para disparar mensagens a terceiros.
export async function POST(request: NextRequest) {
  try {
    const { headers } = request;
    if (!mesmaOrigem(headers.get("origin"), headers.get("host")))
      return falha("blocked", 403);

    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return falha("invalid", 400);
    const campos = body as Record<string, unknown>;

    const bloqueio = await verificarEnvio({
      formulario: "contato",
      headers,
      armadilha: campos[CAMPO_ARMADILHA],
      decorridoMs: campos.elapsed,
    });
    // Finge sucesso para não ensinar o robô
    if (bloqueio === "armadilha") return NextResponse.json({ success: true });
    if (bloqueio === "fast") return falha("fast", 400);
    if (bloqueio === "limit") return falha("limit", 429);
    if (bloqueio === "blocked") return falha("blocked", 403);

    const result = contactSchema.safeParse(campos);
    if (!result.success) return falha("invalid", 400);

    const { email, subject, message } = result.data;

    // Guarda no painel e avisa no e-mail (o assunto vira etiqueta)
    const { salvo, avisado } = await registrarContato({
      nome: email,
      email,
      origem: "contato",
      etiquetas: [subject],
      mensagem: message,
      detalhes: { assunto: subject },
    });
    if (!salvo && !avisado) return falha("send", 500);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[contato] falha ao processar envio", err);
    return falha("send", 500);
  }
}
