import "server-only";
import { Resend } from "resend";
import { db } from "@/db";
import { type Contato, contatos, type NovoContato } from "@/db/schema";
import { ContatoNovo } from "@/emails/contato-novo";
import { ORIGEM_LABEL } from "./labels";

const FROM = "Painel victormts.dev <contato@victormts.dev>";

export function siteUrl(): string {
  return (process.env.BETTER_AUTH_URL ?? "https://www.victormts.dev").replace(
    /\/$/,
    "",
  );
}

export interface RegistroResult {
  contato: Contato | null;
  salvo: boolean;
  avisado: boolean;
}

// Guarda o contato e manda o aviso. Um não depende do outro:
// se o banco cair, o aviso ainda chega por e-mail (e vice-versa), e nada se perde.
export async function registrarContato(
  dados: NovoContato,
  { avisar = true }: { avisar?: boolean } = {},
): Promise<RegistroResult> {
  let contato: Contato | null = null;
  try {
    [contato] = await db.insert(contatos).values(dados).returning();
  } catch (err) {
    console.error("[contatos] falha ao salvar", err);
  }

  if (!avisar) return { contato, salvo: !!contato, avisado: false };

  const avisado = await enviarAviso(
    contato ?? { ...dados, id: "", criadoEm: new Date() },
  );
  return { contato, salvo: !!contato, avisado };
}

async function enviarAviso(
  c: Pick<Contato, "id" | "nome" | "origem"> &
    Partial<
      Pick<
        Contato,
        | "email"
        | "whatsapp"
        | "empresa"
        | "etiquetas"
        | "mensagem"
        | "detalhes"
        | "criadoEm"
      >
    >,
): Promise<boolean> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return false;

  const origemLabel = ORIGEM_LABEL[c.origem];
  const etiquetas = c.etiquetas ?? [];
  const painelUrl = c.id
    ? `${siteUrl()}/admin/contatos/${c.id}`
    : `${siteUrl()}/admin`;
  // Assunto com etiquetas entre colchetes: fácil de filtrar no Gmail e de o Claude ler
  const subject = `[Contato novo] [${c.origem}]${etiquetas.map((e) => ` [${e}]`).join("")} ${c.nome}`;

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: FROM,
      to,
      ...(c.email ? { replyTo: c.email } : {}),
      subject,
      react: ContatoNovo({
        id: c.id,
        nome: c.nome,
        origem: c.origem,
        origemLabel,
        email: c.email ?? null,
        whatsapp: c.whatsapp ?? null,
        empresa: c.empresa ?? null,
        etiquetas,
        mensagem: c.mensagem ?? null,
        detalhes: c.detalhes ?? {},
        painelUrl,
        criadoEm: (c.criadoEm ?? new Date()).toISOString(),
      }),
    });
    if (error) console.error("[contatos] falha no aviso", error);
    return !error;
  } catch (err) {
    console.error("[contatos] falha no aviso", err);
    return false;
  }
}
