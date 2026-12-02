import { timingSafeEqual } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { contatos, ORIGENS, STATUS } from "@/db/schema";
import { registrarContato } from "@/modules/contatos/registrar-contato";

// API para ferramentas suas (Prospecção do Tinteiro, Claude): exige
// "Authorization: Bearer <INTAKE_TOKEN>". O site público não usa esta rota.

function autorizado(req: NextRequest): boolean {
  const token = process.env.INTAKE_TOKEN ?? "";
  const enviado =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!token || enviado.length !== token.length) return false;
  // Comparação em tempo constante: não deixa adivinhar o token pelo tempo de resposta
  return timingSafeEqual(Buffer.from(enviado), Buffer.from(token));
}

const novoSchema = z.object({
  nome: z.string().trim().min(1).max(120),
  email: z.email().nullish(),
  whatsapp: z.string().trim().max(20).nullish(),
  empresa: z.string().trim().max(120).nullish(),
  origem: z.enum(ORIGENS).default("prospeccao"),
  status: z.enum(STATUS).default("novo"),
  etiquetas: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  mensagem: z.string().trim().max(4000).nullish(),
  detalhes: z.record(z.string(), z.string()).default({}),
  // Lead que você mesmo cadastrou não precisa de aviso; contato que chegou sozinho, sim
  avisar: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  if (!autorizado(req)) {
    return NextResponse.json({ error: "não autorizado" }, { status: 401 });
  }

  const parsed = novoSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "campos inválidos", detalhes: z.flattenError(parsed.error) },
      { status: 400 },
    );
  }

  const { avisar, whatsapp, ...dados } = parsed.data;
  const digits = whatsapp?.replace(/\D/g, "") || null;
  const { contato, salvo } = await registrarContato(
    {
      ...dados,
      email: dados.email ?? null,
      empresa: dados.empresa ?? null,
      mensagem: dados.mensagem ?? null,
      whatsapp: digits && digits.length <= 11 ? `55${digits}` : digits,
    },
    { avisar },
  );

  if (!salvo) {
    return NextResponse.json({ error: "falha ao salvar" }, { status: 500 });
  }
  return NextResponse.json({ contato }, { status: 201 });
}

// Lista os contatos mais recentes. Filtros opcionais: ?status=novo&origem=prospeccao&limite=50
export async function GET(req: NextRequest) {
  if (!autorizado(req)) {
    return NextResponse.json({ error: "não autorizado" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const status = z.enum(STATUS).safeParse(sp.get("status"));
  const origem = z.enum(ORIGENS).safeParse(sp.get("origem"));
  const limite = Math.min(Number(sp.get("limite")) || 50, 200);

  const filtros = [
    status.success ? eq(contatos.status, status.data) : undefined,
    origem.success ? eq(contatos.origem, origem.data) : undefined,
  ].filter(Boolean);

  const lista = await db
    .select()
    .from(contatos)
    .where(filtros.length ? and(...filtros) : undefined)
    .orderBy(desc(contatos.criadoEm))
    .limit(limite);

  return NextResponse.json({ contatos: lista });
}
