"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { projetoEventos, projetos } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { vencerNaAprovacao } from "@/modules/financeiro/automacoes";
import { formatarDia, hojeSP } from "../formatar";

// Revisão segue o contrato: apresentação → 5 dias úteis para aprovar ou mandar UMA lista →
// até 2 rodadas → aprovado (expresso, por silêncio ou pelo fim das rodadas) → saldo vence em 3 dias úteis.

export type ResultadoRevisao =
  | { ok: true; aviso?: string }
  | { ok: false; error: string };
const erro = (error: string): ResultadoRevisao => ({ ok: false, error });
const RODADAS_INCLUIDAS = 2;

async function carregar(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [p] = await db
    .select({
      etapa: projetos.etapa,
      rodadas: projetos.revisaoRodadas,
      aguardando: projetos.revisaoAguardando,
      aprovadoEm: projetos.aprovadoEm,
    })
    .from(projetos)
    .where(eq(projetos.id, id));
  return p ?? null;
}

async function nota(projetoId: string, texto: string) {
  await db.insert(projetoEventos).values({ projetoId, tipo: "etapa", texto });
}

// O cliente mandou a lista de ajustes: abre uma rodada
export async function registrarRodada(
  projetoId: string,
): Promise<ResultadoRevisao> {
  await requireAdmin();
  const p = await carregar(projetoId);
  if (!p) return erro("Projeto não encontrado.");
  if (p.etapa !== "revisao") return erro("Rodadas só na etapa Revisão.");
  if (p.aprovadoEm) return erro("O projeto já foi aprovado.");
  if (p.aguardando === "ajustes")
    return erro("Já há uma rodada aberta. Entregue os ajustes antes.");
  const rodada = p.rodadas + 1;
  await db
    .update(projetos)
    .set({
      revisaoRodadas: rodada,
      revisaoAguardando: "ajustes",
      revisaoDesde: hojeSP(),
      atualizadoEm: new Date(),
    })
    .where(eq(projetos.id, projetoId));
  const extra = rodada > RODADAS_INCLUIDAS;
  await nota(
    projetoId,
    extra
      ? `Rodada extra ${rodada} aberta (fora das ${RODADAS_INCLUIDAS} incluídas: orçar à parte, contrato 2.7)`
      : `Rodada de ajustes ${rodada} de ${RODADAS_INCLUIDAS} aberta (lista do cliente recebida)`,
  );
  revalidatePath("/admin", "layout");
  return {
    ok: true,
    aviso: extra
      ? "Rodada extra: pelo contrato, ela é orçada à parte."
      : undefined,
  };
}

async function aprovar(projetoId: string, como: string) {
  const hoje = hojeSP();
  await db
    .update(projetos)
    .set({
      aprovadoEm: hoje,
      revisaoAguardando: null,
      atualizadoEm: new Date(),
    })
    .where(eq(projetos.id, projetoId));
  await vencerNaAprovacao(projetoId, hoje);
  await nota(
    projetoId,
    `Entrega aprovada ${como} em ${formatarDia(hoje)}: o saldo vence em 3 dias úteis`,
  );
}

// Ajustes da rodada entregues: começa de novo o prazo de 5 dias úteis do cliente.
// Entregue a 2ª rodada, o projeto está aprovado (contrato 2.7).
export async function ajustesEntregues(
  projetoId: string,
): Promise<ResultadoRevisao> {
  await requireAdmin();
  const p = await carregar(projetoId);
  if (!p) return erro("Projeto não encontrado.");
  if (p.etapa !== "revisao" || p.aguardando !== "ajustes")
    return erro("Não há rodada aberta.");
  await db
    .update(projetos)
    .set({
      revisaoAguardando: "cliente",
      revisaoDesde: hojeSP(),
      atualizadoEm: new Date(),
    })
    .where(eq(projetos.id, projetoId));
  await nota(projetoId, `Ajustes da rodada ${p.rodadas} entregues ao cliente`);
  if (p.rodadas >= RODADAS_INCLUIDAS) {
    await aprovar(
      projetoId,
      `pelo fim das ${RODADAS_INCLUIDAS} rodadas (contrato 2.7)`,
    );
    revalidatePath("/admin", "layout");
    return {
      ok: true,
      aviso:
        "Fim das rodadas: entrega aprovada pelo contrato. O saldo vence em 3 dias úteis.",
    };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

const MOTIVOS = {
  expressa: "pelo cliente",
  silencio: "por silêncio de 5 dias úteis (contrato 2.5)",
} as const;

export async function aprovarEntrega(
  projetoId: string,
  motivo: keyof typeof MOTIVOS,
): Promise<ResultadoRevisao> {
  await requireAdmin();
  if (!(motivo in MOTIVOS)) return erro("Motivo inválido.");
  const p = await carregar(projetoId);
  if (!p) return erro("Projeto não encontrado.");
  if (p.etapa !== "revisao") return erro("A aprovação é na etapa Revisão.");
  if (p.aprovadoEm) return erro("Já aprovado.");
  if (p.aguardando === "ajustes")
    return erro("Há uma rodada aberta: entregue os ajustes antes.");
  await aprovar(projetoId, MOTIVOS[motivo]);
  revalidatePath("/admin", "layout");
  return { ok: true, aviso: "Aprovado. O saldo vence em 3 dias úteis." };
}
