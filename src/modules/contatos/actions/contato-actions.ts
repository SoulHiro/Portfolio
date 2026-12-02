"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { contatos, notas, ORIGENS, STATUS } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { STATUS_LABEL } from "@/modules/contatos/labels";

export type ActionResult = { ok: true } | { ok: false; error: string };

const id = z.uuid();

function revalidar(contatoId?: string) {
  revalidatePath("/admin");
  if (contatoId) revalidatePath(`/admin/contatos/${contatoId}`);
}

export async function mudarStatus(
  contatoId: string,
  status: string,
): Promise<ActionResult> {
  await requireAdmin();
  const p = z
    .object({ contatoId: id, status: z.enum(STATUS) })
    .safeParse({ contatoId, status });
  if (!p.success) return { ok: false, error: "Status inválido." };

  try {
    const [atual] = await db
      .select({ status: contatos.status })
      .from(contatos)
      .where(eq(contatos.id, p.data.contatoId));
    if (!atual) return { ok: false, error: "Contato não encontrado." };
    if (atual.status === p.data.status) return { ok: true };

    await db
      .update(contatos)
      .set({ status: p.data.status, atualizadoEm: new Date() })
      .where(eq(contatos.id, p.data.contatoId));
    // Cada mudança de status entra na linha do tempo
    await db.insert(notas).values({
      contatoId: p.data.contatoId,
      tipo: "status",
      texto: `${STATUS_LABEL[atual.status]} → ${STATUS_LABEL[p.data.status]}`,
    });
    revalidar(p.data.contatoId);
    return { ok: true };
  } catch {
    return { ok: false, error: "Não foi possível mudar o status." };
  }
}

export async function adicionarNota(
  contatoId: string,
  texto: string,
): Promise<ActionResult> {
  await requireAdmin();
  const p = z
    .object({ contatoId: id, texto: z.string().trim().min(1).max(4000) })
    .safeParse({ contatoId, texto });
  if (!p.success)
    return { ok: false, error: "Escreva a nota antes de salvar." };

  try {
    await db
      .insert(notas)
      .values({ contatoId: p.data.contatoId, texto: p.data.texto });
    await db
      .update(contatos)
      .set({ atualizadoEm: new Date() })
      .where(eq(contatos.id, p.data.contatoId));
    revalidar(p.data.contatoId);
    return { ok: true };
  } catch {
    return { ok: false, error: "Não foi possível salvar a nota." };
  }
}

const etiquetasSchema = z.array(z.string().trim().min(1).max(40)).max(12);

export async function salvarEtiquetas(
  contatoId: string,
  etiquetas: string[],
): Promise<ActionResult> {
  await requireAdmin();
  const p = z
    .object({ contatoId: id, etiquetas: etiquetasSchema })
    .safeParse({ contatoId, etiquetas });
  if (!p.success)
    return {
      ok: false,
      error: "Etiquetas inválidas (até 12, com até 40 letras).",
    };

  try {
    await db
      .update(contatos)
      .set({
        etiquetas: [...new Set(p.data.etiquetas)],
        atualizadoEm: new Date(),
      })
      .where(eq(contatos.id, p.data.contatoId));
    revalidar(p.data.contatoId);
    return { ok: true };
  } catch {
    return { ok: false, error: "Não foi possível salvar as etiquetas." };
  }
}

const novoContatoSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome.").max(120),
  empresa: z.string().trim().max(120),
  whatsapp: z.string().trim().max(20),
  email: z.union([z.literal(""), z.email("E-mail inválido.")]),
  origem: z.enum(ORIGENS),
  etiquetas: etiquetasSchema,
  mensagem: z.string().trim().max(4000),
});

export type NovoContatoInput = z.input<typeof novoContatoSchema>;

// Cadastro manual (alguém que chegou pelo WhatsApp, Instagram, indicação...)
export async function criarContato(
  input: NovoContatoInput,
): Promise<ActionResult> {
  await requireAdmin();
  const p = novoContatoSchema.safeParse(input);
  if (!p.success)
    return {
      ok: false,
      error: p.error.issues[0]?.message ?? "Campos inválidos.",
    };

  const digits = p.data.whatsapp.replace(/\D/g, "");
  let novoId: string;
  try {
    const [novo] = await db
      .insert(contatos)
      .values({
        nome: p.data.nome,
        empresa: p.data.empresa || null,
        email: p.data.email || null,
        whatsapp: digits
          ? digits.length <= 11
            ? `55${digits}`
            : digits
          : null,
        origem: p.data.origem,
        etiquetas: [...new Set(p.data.etiquetas)],
        mensagem: p.data.mensagem || null,
      })
      .returning({ id: contatos.id });
    novoId = novo.id;
  } catch {
    return { ok: false, error: "Não foi possível salvar o contato." };
  }
  revalidar();
  redirect(`/admin/contatos/${novoId}`);
}

export async function excluirContato(contatoId: string): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(contatoId).success)
    return { ok: false, error: "Contato inválido." };
  try {
    await db.delete(contatos).where(eq(contatos.id, contatoId));
  } catch {
    return { ok: false, error: "Não foi possível excluir." };
  }
  revalidar();
  redirect("/admin");
}
