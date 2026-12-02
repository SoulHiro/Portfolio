"use server";

import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Resend } from "resend";
import { z } from "zod";
import { db } from "@/db";
import { contratos, projetos } from "@/db/schema";
import { EmailContratoEnviado } from "@/emails/contrato";
import { requireAdmin } from "@/lib/auth";
import { validarDocumento } from "../documentos";
import { MODELO_VERSAO, TEXTO_ADITIVO, TEXTO_CONTRATO } from "../modelo";
import { CAMPOS, camposFaltando, numeroContrato, preencher } from "../render";
import {
  baseUrl,
  contextoDe,
  dadosIniciais,
  infoRequisicao,
  novoToken,
  registrarEvento,
} from "../servico";

export type ResultadoContrato = { ok: true } | { ok: false; error: string };
const erro = (error: string): ResultadoContrato => ({ ok: false, error });
const uuid = z.uuid();
const CHAVES = new Set(CAMPOS.map((c) => c.chave));

function revalidar() {
  revalidatePath("/admin", "layout");
}

async function carregar(id: string) {
  if (!uuid.safeParse(id).success) return null;
  const [c] = await db.select().from(contratos).where(eq(contratos.id, id));
  return c ?? null;
}

// Um contrato principal ativo por projeto; cancele o atual para fazer outro
export async function criarContrato(
  projetoId: string,
): Promise<ResultadoContrato> {
  await requireAdmin();
  if (!uuid.safeParse(projetoId).success) return erro("Projeto inválido.");
  const [ativo] = await db
    .select({ id: contratos.id })
    .from(contratos)
    .where(
      and(
        eq(contratos.projetoId, projetoId),
        eq(contratos.tipo, "contrato"),
        ne(contratos.status, "cancelado"),
      ),
    );
  if (ativo)
    return erro(
      "Este projeto já tem um contrato. Cancele o atual para fazer outro.",
    );
  const dados = await dadosIniciais(projetoId);
  if (!dados) return erro("Projeto não encontrado.");
  const [p] = await db
    .select({ clienteId: projetos.clienteId })
    .from(projetos)
    .where(eq(projetos.id, projetoId));

  let id: string;
  try {
    const info = await infoRequisicao();
    [{ id }] = await db
      .insert(contratos)
      .values({
        numero: sql`nextval('contrato_numero_seq')::int`,
        tipo: "contrato",
        projetoId,
        clienteId: p?.clienteId ?? null,
        modeloVersao: MODELO_VERSAO,
        texto: TEXTO_CONTRATO,
        dados,
        token: novoToken(),
      })
      .returning({ id: contratos.id });
    await registrarEvento(id, "criado", info);
  } catch {
    return erro("Não foi possível criar o contrato.");
  }
  revalidar();
  redirect(`/admin/contratos/${id}`);
}

// Aditivo: só sobre contrato assinado. Herda as partes do contrato pai.
export async function criarAditivo(
  contratoPaiId: string,
): Promise<ResultadoContrato> {
  await requireAdmin();
  const pai = await carregar(contratoPaiId);
  if (!pai || pai.tipo !== "contrato") return erro("Contrato não encontrado.");
  if (pai.status !== "assinado")
    return erro("Aditivo só depois do contrato assinado.");

  let id: string;
  try {
    const atuais = pai.projetoId ? await dadosIniciais(pai.projetoId) : null;
    const dados = {
      ...pai.dados,
      // Partes do contrato assinado; chave Pix e cidade atuais da sua empresa
      contratadaChavePix:
        atuais?.contratadaChavePix || pai.dados.contratadaChavePix || "",
      contratadaCidade:
        atuais?.contratadaCidade || pai.dados.contratadaCidade || "",
      aditivoItens: "",
      aditivoDescricao: "",
      valorCentavos: "",
      prazoDias: "10",
      mensalidadeCentavos: pai.dados.mensalidadeCentavos ?? "",
    };
    [{ id }] = await db
      .insert(contratos)
      .values({
        numero: sql`nextval('contrato_numero_seq')::int`,
        tipo: "aditivo",
        contratoPaiId: pai.id,
        projetoId: pai.projetoId,
        clienteId: pai.clienteId,
        modeloVersao: MODELO_VERSAO,
        texto: TEXTO_ADITIVO,
        dados,
        token: novoToken(),
      })
      .returning({ id: contratos.id });
    await registrarEvento(id, "criado", await infoRequisicao(), {
      contratoPai: pai.numero,
    });
  } catch {
    return erro("Não foi possível criar o aditivo.");
  }
  revalidar();
  redirect(`/admin/contratos/${id}`);
}

const salvarSchema = z.object({
  dados: z.record(z.string(), z.string().max(8000)),
  texto: z.string().min(50, "O texto do contrato está vazio.").max(100_000),
});

export async function salvarContrato(
  id: string,
  input: z.input<typeof salvarSchema>,
): Promise<ResultadoContrato> {
  await requireAdmin();
  const p = salvarSchema.safeParse(input);
  if (!p.success)
    return erro(p.error.issues[0]?.message ?? "Campos inválidos.");
  const c = await carregar(id);
  if (!c) return erro("Contrato não encontrado.");
  if (c.status !== "rascunho")
    return erro("Só dá para editar contrato em rascunho.");

  const dados = Object.fromEntries(
    Object.entries(p.data.dados)
      .filter(([k]) => CHAVES.has(k))
      .map(([k, v]) => [k, v.trim()]),
  );
  for (const k of [
    "contratanteDocumento",
    "contratanteRepresentanteCpf",
    "contratadaCnpj",
  ]) {
    if (
      dados[k] &&
      !validarDocumento(dados[k], k === "contratadaCnpj" ? "cnpj" : undefined)
    )
      return erro(
        `${CAMPOS.find((x) => x.chave === k)?.rotulo}: número inválido.`,
      );
  }
  try {
    await db
      .update(contratos)
      .set({ dados, texto: p.data.texto, atualizadoEm: new Date() })
      .where(and(eq(contratos.id, id), eq(contratos.status, "rascunho")));
    await registrarEvento(id, "editado", await infoRequisicao());
  } catch {
    return erro("Não foi possível salvar.");
  }
  revalidar();
  return { ok: true };
}

export async function restaurarTexto(id: string): Promise<ResultadoContrato> {
  await requireAdmin();
  const c = await carregar(id);
  if (!c) return erro("Contrato não encontrado.");
  if (c.status !== "rascunho")
    return erro("Só dá para editar contrato em rascunho.");
  await db
    .update(contratos)
    .set({
      texto: c.tipo === "aditivo" ? TEXTO_ADITIVO : TEXTO_CONTRATO,
      modeloVersao: MODELO_VERSAO,
      atualizadoEm: new Date(),
    })
    .where(eq(contratos.id, id));
  await registrarEvento(id, "texto_restaurado", await infoRequisicao());
  revalidar();
  return { ok: true };
}

// Rascunho → enviado: trava a edição e manda o link por e-mail ao cliente
export async function enviarContrato(id: string): Promise<ResultadoContrato> {
  const sessao = await requireAdmin();
  const c = await carregar(id);
  if (!c) return erro("Contrato não encontrado.");
  if (c.status !== "rascunho")
    return erro("Este contrato não está em rascunho.");

  const ctx = await contextoDe(c);
  const { faltando } = preencher(c.texto, c.dados, ctx);
  const { seus } = camposFaltando(faltando);
  if (seus.length) {
    const nomes = seus.map(
      (k) => CAMPOS.find((x) => x.chave === k)?.rotulo ?? k,
    );
    return erro(`Falta preencher: ${nomes.join(", ")}.`);
  }
  const email = c.dados.contratanteEmail ?? "";
  if (!z.email().safeParse(email).success)
    return erro(
      "O e-mail do contratante é obrigatório: é para ele que vai o código de assinatura.",
    );

  const info = await infoRequisicao();
  const agora = new Date();
  await db
    .update(contratos)
    .set({
      status: "enviado",
      enviadoEm: agora,
      envio: {
        adminEmail: sessao.user.email,
        ip: info.ip,
        userAgent: info.userAgent,
        enviadoEm: agora.toISOString(),
      },
      atualizadoEm: agora,
    })
    .where(and(eq(contratos.id, id), eq(contratos.status, "rascunho")));
  await registrarEvento(id, "enviado", info, { adminEmail: sessao.user.email });

  // E-mail com o link; se falhar, o link continua valendo e dá para mandar pelo WhatsApp
  try {
    const numero = numeroContrato(ctx.numero, ctx.ano);
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { data } = await resend.emails.send({
      from: `${c.dados.contratadaRazaoSocial || "victormts.dev"} <contato@victormts.dev>`,
      to: email,
      replyTo: c.dados.contratadaEmail || "contato@victormts.dev",
      subject: `${c.tipo === "aditivo" ? "Aditivo" : "Contrato"} nº ${numero} para assinatura`,
      react: EmailContratoEnviado({
        nome: c.dados.contratanteNome ?? "",
        numero,
        projeto: c.dados.projetoNome ?? "",
        url: `${baseUrl()}/contrato/${c.token}`,
        aditivo: c.tipo === "aditivo",
      }),
    });
    await registrarEvento(id, "link_enviado_email", null, {
      para: email,
      mensagemId: data?.id ?? null,
    });
  } catch {
    await registrarEvento(id, "falha_email_link", null, { para: email });
  }
  revalidar();
  return { ok: true };
}

// Enviado → rascunho: o link antigo para de funcionar e o código pendente é descartado
export async function voltarParaRascunho(
  id: string,
): Promise<ResultadoContrato> {
  await requireAdmin();
  const c = await carregar(id);
  if (!c) return erro("Contrato não encontrado.");
  if (c.status !== "enviado")
    return erro("Só contrato enviado (e não assinado) volta para rascunho.");
  await db
    .update(contratos)
    .set({
      status: "rascunho",
      token: novoToken(),
      codigoHash: null,
      codigoExpiraEm: null,
      codigoEnviadoEm: null,
      codigoMensagemId: null,
      codigoTentativas: 0,
      atualizadoEm: new Date(),
    })
    .where(and(eq(contratos.id, id), eq(contratos.status, "enviado")));
  await registrarEvento(id, "voltou_para_rascunho", await infoRequisicao());
  revalidar();
  return { ok: true };
}

export async function cancelarContrato(id: string): Promise<ResultadoContrato> {
  await requireAdmin();
  const c = await carregar(id);
  if (!c) return erro("Contrato não encontrado.");
  if (c.status === "assinado")
    return erro(
      "Contrato assinado não se cancela: faça um aditivo de encerramento (distrato).",
    );
  await db
    .update(contratos)
    .set({
      status: "cancelado",
      canceladoEm: new Date(),
      codigoHash: null,
      atualizadoEm: new Date(),
    })
    .where(
      and(
        eq(contratos.id, id),
        inArray(contratos.status, ["rascunho", "enviado"]),
      ),
    );
  await registrarEvento(id, "cancelado", await infoRequisicao());
  revalidar();
  return { ok: true };
}

// Só some de vez o que nunca foi enviado
export async function excluirRascunho(id: string): Promise<ResultadoContrato> {
  await requireAdmin();
  const c = await carregar(id);
  if (!c) return erro("Contrato não encontrado.");
  if (c.status !== "rascunho" || c.enviadoEm)
    return erro(
      "Só rascunho que nunca foi enviado pode ser excluído. Use cancelar.",
    );
  const projetoId = c.projetoId;
  await db
    .delete(contratos)
    .where(and(eq(contratos.id, id), eq(contratos.status, "rascunho")));
  revalidar();
  redirect(
    projetoId ? `/admin/projetos/${projetoId}?aba=contrato` : "/admin/projetos",
  );
}
