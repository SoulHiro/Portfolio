import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, asc, count, desc, eq, lt } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import {
  type Contrato,
  clientes,
  configFinanceiro,
  contratoEventos,
  contratos,
  projetos,
} from "@/db/schema";
import { TIPO_LABEL } from "@/modules/projetos/constantes";
import { hojeSP } from "@/modules/projetos/formatar";
import {
  type Contexto,
  type DadosContrato,
  paraBlocos,
  preencher,
} from "./render";

export function novoToken(): string {
  return randomBytes(24).toString("base64url");
}

export const TOKEN_CONTRATO = /^[A-Za-z0-9_-]{32}$/;

export function sha256(texto: string | Buffer): string {
  return createHash("sha256").update(texto).digest("hex");
}

// Código de 6 dígitos: só o hash vai para o banco, com o id do contrato e um segredo do servidor
export function hashCodigo(contratoId: string, codigo: string): string {
  const segredo = process.env.BETTER_AUTH_SECRET ?? "";
  return sha256(`${segredo}:${contratoId}:${codigo}`);
}

export function codigoConfere(
  contratoId: string,
  codigo: string,
  hash: string,
): boolean {
  const a = Buffer.from(hashCodigo(contratoId, codigo));
  const b = Buffer.from(hash);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function baseUrl(): string {
  return (process.env.BETTER_AUTH_URL ?? "https://victormts.dev").replace(
    /\/$/,
    "",
  );
}

export interface InfoRequisicao {
  ip: string | null;
  userAgent: string | null;
  idioma: string | null;
  cidade: string | null;
  regiao: string | null;
  pais: string | null;
}

// O que dá para saber de quem fez a requisição (na Vercel, a localização aproximada vem do IP)
export async function infoRequisicao(): Promise<InfoRequisicao> {
  const h = await headers();
  const decodificar = (v: string | null) => {
    if (!v) return null;
    try {
      return decodeURIComponent(v);
    } catch {
      return v;
    }
  };
  return {
    ip:
      h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      h.get("x-real-ip") ||
      null,
    userAgent: h.get("user-agent")?.slice(0, 500) ?? null,
    idioma: h.get("accept-language")?.slice(0, 100) ?? null,
    cidade: decodificar(h.get("x-vercel-ip-city")),
    regiao: h.get("x-vercel-ip-country-region"),
    pais: h.get("x-vercel-ip-country"),
  };
}

export async function registrarEvento(
  contratoId: string,
  tipo: string,
  info: InfoRequisicao | null,
  detalhe?: Record<string, unknown>,
) {
  await db.insert(contratoEventos).values({
    contratoId,
    tipo,
    ip: info?.ip ?? null,
    userAgent: info?.userAgent ?? null,
    detalhe: detalhe ?? null,
  });
}

// Dados iniciais de um contrato novo: cliente, projeto e a sua empresa (configurações)
export async function dadosIniciais(
  projetoId: string,
): Promise<DadosContrato | null> {
  const [linha] = await db
    .select({ p: projetos, c: clientes })
    .from(projetos)
    .innerJoin(clientes, eq(clientes.id, projetos.clienteId))
    .where(eq(projetos.id, projetoId));
  if (!linha) return null;
  const [cfg] = await db
    .select()
    .from(configFinanceiro)
    .where(eq(configFinanceiro.id, 1));
  const { p, c } = linha;
  const s = (v: string | number | null | undefined) =>
    v == null ? "" : String(v);
  return {
    tipoPessoa: c.tipoPessoa,
    contratanteNome: c.nome,
    contratanteRazaoSocial: s(
      c.razaoSocial ?? (c.tipoPessoa === "pj" ? c.empresa : null),
    ),
    contratanteDocumento: s(c.documento),
    contratanteEndereco: s(c.endereco),
    contratanteRepresentante: s(
      c.representante ?? (c.tipoPessoa === "pj" ? c.nome : null),
    ),
    contratanteRepresentanteCpf: s(c.representanteCpf),
    contratanteEmail: s(c.email),
    contratanteWhatsapp: s(c.whatsapp),
    contratadaRazaoSocial: s(cfg?.emissorNome),
    contratadaCnpj: s(cfg?.emissorDocumento),
    contratadaEndereco: s(cfg?.emissorEndereco),
    contratadaRepresentante: s(cfg?.emissorRepresentante),
    contratadaEmail: s(cfg?.emissorEmail ?? "contato@victormts.dev"),
    contratadaWhatsapp: s(cfg?.emissorWhatsapp),
    contratadaChavePix: s(cfg?.chavePix),
    contratadaCidade: s(cfg?.emissorCidade),
    projetoNome: p.nome,
    projetoTipo: TIPO_LABEL[p.tipo].toLowerCase(),
    escopo: s(p.escopo),
    prazoDias: "20",
    moeda: p.moeda,
    valorCentavos: s(p.valorCentavos),
    entradaPct: s(cfg?.percentualEntrada ?? 50),
    mensalidadeCentavos: s(p.mensalidadeCentavos),
    mensalidadeDia: s(p.diaVencimento),
    mensalidadeAlteracoes: "2",
    aditivoItens: "",
    aditivoDescricao: "",
  };
}

function anoDe(d: Date): number {
  return Number(
    new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      timeZone: "America/Sao_Paulo",
    }).format(d),
  );
}

// Número, número do contrato pai e número do aditivo: tudo o que o texto precisa além dos dados
export async function contextoDe(
  c: Contrato,
  data?: string,
): Promise<Contexto> {
  const ctx: Contexto = {
    numero: c.numero,
    ano: anoDe(c.criadoEm),
    data: data ?? hojeSP(),
  };
  if (c.tipo === "aditivo" && c.contratoPaiId) {
    const [pai] = await db
      .select({ numero: contratos.numero, criadoEm: contratos.criadoEm })
      .from(contratos)
      .where(eq(contratos.id, c.contratoPaiId));
    const [{ n }] = await db
      .select({ n: count() })
      .from(contratos)
      .where(
        and(
          eq(contratos.contratoPaiId, c.contratoPaiId),
          lt(contratos.criadoEm, c.criadoEm),
        ),
      );
    if (pai) {
      ctx.numeroPai = pai.numero;
      ctx.anoPai = anoDe(pai.criadoEm);
    }
    ctx.aditivoNumero = n + 1;
  }
  return ctx;
}

export async function textoAtual(c: Contrato) {
  const ctx = await contextoDe(c);
  const r = preencher(c.texto, c.dados, ctx);
  return { ...r, ctx, blocos: paraBlocos(r.texto) };
}

export async function contratosDoProjeto(projetoId: string) {
  return db
    .select({
      id: contratos.id,
      numero: contratos.numero,
      tipo: contratos.tipo,
      status: contratos.status,
      contratoPaiId: contratos.contratoPaiId,
      criadoEm: contratos.criadoEm,
      enviadoEm: contratos.enviadoEm,
      assinadoEm: contratos.assinadoEm,
      token: contratos.token,
    })
    .from(contratos)
    .where(eq(contratos.projetoId, projetoId))
    .orderBy(asc(contratos.criadoEm));
}

export async function buscarContrato(id: string) {
  const [c] = await db.select().from(contratos).where(eq(contratos.id, id));
  if (!c) return null;
  const eventos = await db
    .select()
    .from(contratoEventos)
    .where(eq(contratoEventos.contratoId, id))
    .orderBy(desc(contratoEventos.criadoEm));
  return { contrato: c, eventos };
}

export async function buscarPorToken(token: string) {
  if (!TOKEN_CONTRATO.test(token)) return null;
  const [c] = await db
    .select()
    .from(contratos)
    .where(eq(contratos.token, token));
  return c ?? null;
}
