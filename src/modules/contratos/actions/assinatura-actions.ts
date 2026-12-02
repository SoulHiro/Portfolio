"use server";

import { randomInt } from "node:crypto";
import { and, count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { Resend } from "resend";
import { z } from "zod";
import { db } from "@/db";
import {
  clientes,
  cobrancas,
  contratoEventos,
  contratos,
  projetos,
} from "@/db/schema";
import { EmailCodigoContrato, EmailContratoAssinado } from "@/emails/contrato";
import { criarEntradaEntregaSeFaltar } from "@/modules/financeiro/automacoes";
import { dividirEntradaEntrega } from "@/modules/financeiro/regras";
import { hojeSP } from "@/modules/projetos/formatar";
import { formatarDocumento, soDigitos, validarDocumento } from "../documentos";
import { gerarPdfContrato } from "../pdf";
import {
  CAMPOS_DO_CLIENTE,
  CONSENTIMENTO,
  camposFaltando,
  ehPj,
  numeroContrato,
  paraBlocos,
  preencher,
} from "../render";
import {
  baseUrl,
  buscarPorToken,
  codigoConfere,
  contextoDe,
  hashCodigo,
  infoRequisicao,
  registrarEvento,
  sha256,
} from "../servico";

// Ações públicas (sem login): tudo é conferido pelo token do link e pelo status do contrato.

export type ResultadoAssinatura =
  | { ok: true; aviso?: string }
  | { ok: false; error: string };
const erro = (error: string): ResultadoAssinatura => ({ ok: false, error });

const MINUTOS_CODIGO = 10;
const ESPERA_REENVIO_S = 60;
const MAX_CODIGOS = 8;
const MAX_TENTATIVAS = 5;

function mascararEmail(email: string): string {
  const [u, dom] = email.split("@");
  if (!dom) return email;
  return `${u.slice(0, 2)}${"•".repeat(Math.max(1, u.length - 2))}@${dom}`;
}

async function contratoAberto(token: string) {
  const c = await buscarPorToken(token);
  if (!c || c.status !== "enviado") return null;
  return c;
}

const dadosClienteSchema = z.record(z.string(), z.string().trim().max(500));

// O cliente completa ou corrige os próprios dados (só os campos marcados como "do cliente")
export async function salvarDadosCliente(
  token: string,
  campos: Record<string, string>,
): Promise<ResultadoAssinatura> {
  const p = dadosClienteSchema.safeParse(campos);
  if (!p.success) return erro("Dados inválidos.");
  const c = await contratoAberto(token);
  if (!c) return erro("Este contrato não está disponível para assinatura.");

  const novos: Record<string, string> = {};
  for (const [k, v] of Object.entries(p.data))
    if (CAMPOS_DO_CLIENTE.has(k)) novos[k] = v;
  const pj = ehPj(c.dados);
  if (novos.contratanteDocumento !== undefined) {
    if (!validarDocumento(novos.contratanteDocumento, pj ? "cnpj" : "cpf"))
      return erro(
        pj
          ? "CNPJ inválido. Confira os números."
          : "CPF inválido. Confira os números.",
      );
    novos.contratanteDocumento = formatarDocumento(novos.contratanteDocumento);
  }
  if (novos.contratanteRepresentanteCpf !== undefined && pj) {
    if (!validarDocumento(novos.contratanteRepresentanteCpf, "cpf"))
      return erro("CPF do representante inválido.");
    novos.contratanteRepresentanteCpf = formatarDocumento(
      novos.contratanteRepresentanteCpf,
    );
  }
  if (
    novos.contratanteEndereco !== undefined &&
    novos.contratanteEndereco.length < 15
  )
    return erro("Informe o endereço completo, com número, cidade e CEP.");

  const antes = Object.fromEntries(
    Object.keys(novos).map((k) => [k, c.dados[k] ?? ""]),
  );
  await db
    .update(contratos)
    .set({
      dados: { ...c.dados, ...novos },
      // Dados mudaram: código já enviado não vale mais (o texto assinado precisa ser o que ele viu)
      codigoHash: null,
      codigoExpiraEm: null,
      atualizadoEm: new Date(),
    })
    .where(and(eq(contratos.id, c.id), eq(contratos.status, "enviado")));
  await registrarEvento(c.id, "dados_do_cliente", await infoRequisicao(), {
    antes,
    depois: novos,
  });
  revalidatePath(`/contrato/${token}`);
  return { ok: true };
}

export async function enviarCodigo(
  token: string,
): Promise<ResultadoAssinatura> {
  const c = await contratoAberto(token);
  if (!c) return erro("Este contrato não está disponível para assinatura.");
  const ctx = await contextoDe(c);
  const { faltando } = preencher(c.texto, c.dados, ctx);
  if (faltando.length) {
    const { doCliente } = camposFaltando(faltando);
    return erro(
      doCliente.length
        ? "Preencha os seus dados acima antes de assinar."
        : "O contrato está incompleto. Fale com a CONTRATADA.",
    );
  }
  if (
    c.codigoEnviadoEm &&
    Date.now() - c.codigoEnviadoEm.getTime() < ESPERA_REENVIO_S * 1000
  )
    return erro("Aguarde um minuto para pedir outro código.");
  const [{ n }] = await db
    .select({ n: count() })
    .from(contratoEventos)
    .where(
      and(
        eq(contratoEventos.contratoId, c.id),
        eq(contratoEventos.tipo, "codigo_enviado"),
      ),
    );
  if (n >= MAX_CODIGOS)
    return erro(
      "Limite de códigos atingido. Fale com a CONTRATADA para liberar.",
    );

  const email = c.dados.contratanteEmail ?? "";
  const codigo = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const agora = new Date();
  let mensagemId: string | null = null;
  // Só no computador de desenvolvimento, sem chave do Resend: o código aparece no log do servidor
  const semEmailLocal =
    !process.env.RESEND_API_KEY && process.env.NODE_ENV === "development";
  if (semEmailLocal) {
    console.info(
      `[contrato ${c.numero}] código de teste (só em desenvolvimento): ${codigo}`,
    );
    mensagemId = "desenvolvimento";
  } else
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const { data, error } = await resend.emails.send({
        from: `${c.dados.contratadaRazaoSocial || "victormts.dev"} <contato@victormts.dev>`,
        to: email,
        subject: `Código para assinar: ${codigo}`,
        react: EmailCodigoContrato({
          nome: c.dados.contratanteNome ?? "",
          numero: numeroContrato(ctx.numero, ctx.ano),
          codigo,
        }),
      });
      if (error) throw error;
      mensagemId = data?.id ?? null;
    } catch {
      return erro(
        "Não foi possível enviar o código agora. Tente de novo em instantes.",
      );
    }
  await db
    .update(contratos)
    .set({
      codigoHash: hashCodigo(c.id, codigo),
      codigoExpiraEm: new Date(agora.getTime() + MINUTOS_CODIGO * 60_000),
      codigoEnviadoEm: agora,
      codigoMensagemId: mensagemId,
      codigoTentativas: 0,
      atualizadoEm: agora,
    })
    .where(and(eq(contratos.id, c.id), eq(contratos.status, "enviado")));
  await registrarEvento(c.id, "codigo_enviado", await infoRequisicao(), {
    para: email,
    mensagemId,
  });
  return { ok: true, aviso: `Código enviado para ${mascararEmail(email)}.` };
}

const assinarSchema = z.object({
  codigo: z.string().regex(/^\d{6}$/, "O código tem 6 números."),
  nome: z.string().trim().min(3, "Digite o seu nome completo.").max(160),
  aceito: z.literal(true, "Marque que leu e concorda com o contrato."),
  fuso: z.string().max(80).optional(),
  horaNavegador: z.string().max(80).optional(),
  tela: z.string().max(40).optional(),
});

export async function assinarContrato(
  token: string,
  input: z.input<typeof assinarSchema>,
): Promise<ResultadoAssinatura> {
  const p = assinarSchema.safeParse(input);
  if (!p.success) return erro(p.error.issues[0]?.message ?? "Dados inválidos.");
  const c = await contratoAberto(token);
  if (!c) return erro("Este contrato não está disponível para assinatura.");
  const info = await infoRequisicao();

  if (!c.codigoHash || !c.codigoExpiraEm || !c.codigoEnviadoEm)
    return erro("Peça um código primeiro.");
  if (c.codigoExpiraEm.getTime() < Date.now())
    return erro("O código expirou. Peça outro.");
  if (!codigoConfere(c.id, p.data.codigo, c.codigoHash)) {
    const tentativas = c.codigoTentativas + 1;
    await db
      .update(contratos)
      .set({
        codigoTentativas: tentativas,
        // Muitas tentativas: o código morre e é preciso pedir outro
        ...(tentativas >= MAX_TENTATIVAS
          ? { codigoHash: null, codigoExpiraEm: null }
          : {}),
      })
      .where(and(eq(contratos.id, c.id), eq(contratos.status, "enviado")));
    await registrarEvento(c.id, "codigo_errado", info, { tentativas });
    return erro(
      tentativas >= MAX_TENTATIVAS
        ? "Código errado muitas vezes. Peça um código novo."
        : "Código incorreto. Confira o e-mail e tente de novo.",
    );
  }

  // Texto final: exatamente o que está na tela, com os dados de agora e a data de hoje
  const hoje = hojeSP();
  const ctx = await contextoDe(c, hoje);
  const { texto, faltando } = preencher(c.texto, c.dados, ctx);
  if (faltando.length)
    return erro("O contrato está incompleto. Fale com a CONTRATADA.");
  const hashTexto = sha256(texto);
  const assinadoEm = new Date();
  const numero = numeroContrato(ctx.numero, ctx.ano);
  const url = `${baseUrl()}/contrato/${token}`;
  const aceite = {
    nome: p.data.nome,
    email: c.dados.contratanteEmail ?? "",
    documento: c.dados.contratanteDocumento || null,
    ip: info.ip,
    userAgent: info.userAgent,
    idioma: info.idioma,
    fusoNavegador: p.data.fuso ?? null,
    horaNavegador: p.data.horaNavegador ?? null,
    telaNavegador: p.data.tela ?? null,
    cidadeIp: info.cidade,
    regiaoIp: info.regiao,
    paisIp: info.pais,
    consentimento: CONSENTIMENTO,
    codigoEnviadoEm: c.codigoEnviadoEm.toISOString(),
    codigoMensagemId: c.codigoMensagemId,
    codigoConfirmadoEm: assinadoEm.toISOString(),
    tentativasErradas: c.codigoTentativas,
    modeloVersao: c.modeloVersao,
    url,
  };

  let pdf: Buffer;
  try {
    pdf = await gerarPdfContrato({
      titulo: `${c.tipo === "aditivo" ? "Aditivo" : "Contrato"} nº ${numero} — ${c.dados.projetoNome ?? ""}`,
      numero,
      blocos: paraBlocos(texto),
      hashTexto,
      aceite,
      envio: c.envio,
      assinadoEm: assinadoEm.toISOString(),
      urlVerificacao: url,
    });
  } catch {
    await registrarEvento(c.id, "falha_pdf", info);
    return erro(
      "Não foi possível gerar o documento agora. Tente de novo em instantes.",
    );
  }

  // Uma única gravação, e só se ainda estiver "enviado": evita assinatura dupla
  const gravado = await db
    .update(contratos)
    .set({
      status: "assinado",
      assinadoEm,
      textoAssinado: texto,
      hashTexto,
      aceite,
      pdfBase64: pdf.toString("base64"),
      hashPdf: sha256(pdf),
      codigoHash: null,
      codigoExpiraEm: null,
      atualizadoEm: assinadoEm,
    })
    .where(and(eq(contratos.id, c.id), eq(contratos.status, "enviado")))
    .returning({ id: contratos.id });
  if (!gravado.length)
    return erro("Este contrato já foi assinado ou mudou. Recarregue a página.");
  await registrarEvento(c.id, "assinado", info, {
    hashTexto,
    hashPdf: sha256(pdf),
    nome: p.data.nome,
  });

  // Depois da assinatura: nada aqui pode desfazer o contrato, então falhas só viram evento
  try {
    await depoisDeAssinar(c.id, hoje);
  } catch {
    await registrarEvento(c.id, "falha_pos_assinatura", null);
  }
  try {
    const quando = new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "America/Sao_Paulo",
    }).format(assinadoEm);
    const resend = new Resend(process.env.RESEND_API_KEY);
    const para = [aceite.email, process.env.NOTIFY_EMAIL].filter(
      (x): x is string => Boolean(x),
    );
    await resend.emails.send({
      from: `${c.dados.contratadaRazaoSocial || "victormts.dev"} <contato@victormts.dev>`,
      to: para,
      replyTo: c.dados.contratadaEmail || "contato@victormts.dev",
      subject: `${c.tipo === "aditivo" ? "Aditivo" : "Contrato"} nº ${numero} assinado`,
      react: EmailContratoAssinado({
        numero,
        projeto: c.dados.projetoNome ?? "",
        nome: p.data.nome,
        assinadoEm: quando,
        hash: hashTexto,
        url,
      }),
      attachments: [
        { filename: `contrato-${numero.replace("/", "-")}.pdf`, content: pdf },
      ],
    });
    await registrarEvento(c.id, "copia_enviada", null, { para });
  } catch {
    await registrarEvento(c.id, "falha_email_copia", null);
  }
  revalidatePath(`/contrato/${token}`);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

// Leva para o cliente e o projeto o que foi assinado, e cria as cobranças
async function depoisDeAssinar(contratoId: string, hoje: string) {
  const [c] = await db
    .select()
    .from(contratos)
    .where(eq(contratos.id, contratoId));
  if (!c) return;
  const d = c.dados;

  if (c.clienteId) {
    const pj = ehPj(d);
    await db
      .update(clientes)
      .set({
        tipoPessoa: pj ? "pj" : "pf",
        documento: d.contratanteDocumento || null,
        endereco: d.contratanteEndereco || null,
        razaoSocial: pj ? d.contratanteRazaoSocial || null : null,
        representante: pj ? d.contratanteRepresentante || null : null,
        representanteCpf:
          pj && d.contratanteRepresentanteCpf
            ? soDigitos(d.contratanteRepresentanteCpf)
            : null,
        atualizadoEm: new Date(),
      })
      .where(eq(clientes.id, c.clienteId));
  }
  if (!c.projetoId) return;
  const valor = Number(d.valorCentavos) || 0;
  const pct = Math.min(100, Math.max(0, Number(d.entradaPct ?? 50)));

  if (c.tipo === "contrato") {
    // O contrato assinado manda: valor, mensalidade e dia de vencimento do projeto seguem ele
    await db
      .update(projetos)
      .set({
        valorCentavos: valor || null,
        mensalidadeCentavos: Number(d.mensalidadeCentavos) || null,
        diaVencimento: Number(d.mensalidadeDia) || null,
        atualizadoEm: new Date(),
      })
      .where(eq(projetos.id, c.projetoId));
    await criarEntradaEntregaSeFaltar(c.projetoId, hoje, pct);
    return;
  }

  // Aditivo: entrada vence hoje; saldo vence na aprovação dos itens
  if (!valor) return;
  const ctx = await contextoDe(c);
  const { entrada, entrega } = dividirEntradaEntrega(valor, pct);
  const [p] = await db
    .select({ moeda: projetos.moeda })
    .from(projetos)
    .where(eq(projetos.id, c.projetoId));
  const base = `Aditivo nº ${ctx.aditivoNumero}`;
  const linhas = [
    entrada > 0 && {
      projetoId: c.projetoId,
      tipo: "parcela" as const,
      descricao: `${base} — entrada (${pct}%)`,
      valorCentavos: entrada,
      moeda: p?.moeda ?? "BRL",
      vencimento: hoje,
    },
    entrega > 0 && {
      projetoId: c.projetoId,
      tipo: "parcela" as const,
      descricao: `${base} — saldo (${100 - pct}%)`,
      valorCentavos: entrega,
      moeda: p?.moeda ?? "BRL",
      vencimento: null,
    },
  ].filter((l) => l !== false);
  if (linhas.length) await db.insert(cobrancas).values(linhas);
}
