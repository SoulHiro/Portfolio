"use server";

import { randomBytes } from "node:crypto";
import { and, asc, eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import {
  clientes,
  contatos,
  ETAPAS,
  type Etapa,
  MOEDAS,
  modelosProjeto,
  notas,
  projetoEventos,
  projetos,
  projetoTarefas,
  TIPOS_PROJETO,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { STATUS_LABEL } from "@/modules/contatos/labels";
import {
  CHECKLIST_PADRAO,
  type Cronograma,
  destinosPermitidos,
  ETAPA_LABEL,
  ETAPAS_COM_TEMPO,
  etapasPuladas,
} from "@/modules/projetos/constantes";
import { hojeSP, textoParaCentavos } from "@/modules/projetos/formatar";

export type ActionResult = { ok: true } | { ok: false; error: string };

const uuid = z.uuid();

function revalidarTudo() {
  revalidatePath("/admin", "layout");
}

function normalizarWhatsapp(raw: string): string | null {
  const d = raw.replace(/\D/g, "");
  if (!d) return null;
  return d.length <= 11 ? `55${d}` : d;
}

// Campos de dinheiro chegam como texto ("1.200,00"); viram centavos ou erro
const dinheiro = z.string().transform((v, ctx) => {
  const c = textoParaCentavos(v);
  if (c === "invalido") {
    ctx.addIssue({ code: "custom", message: "Valor inválido." });
    return z.NEVER;
  }
  return c;
});

const urlOpcional = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => v === "" || /^https?:\/\/\S+$/i.test(v),
    "Os links precisam começar com http:// ou https://.",
  )
  .transform((v) => v || null);

const dataOpcional = z
  .string()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Data inválida.")
  .transform((v) => v || null);

const texto = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

// ─── Clientes ───────────────────────────────────────────────────────────────

const clienteSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome.").max(120),
  empresa: texto(120),
  email: z
    .union([z.literal(""), z.email("E-mail inválido.")])
    .transform((v) => v || null),
  whatsapp: z.string().max(20).transform(normalizarWhatsapp),
  cidade: texto(80),
  observacoes: texto(4000),
});

export type ClienteInput = z.input<typeof clienteSchema>;

export async function criarCliente(input: ClienteInput): Promise<ActionResult> {
  await requireAdmin();
  const p = clienteSchema.safeParse(input);
  if (!p.success)
    return {
      ok: false,
      error: p.error.issues[0]?.message ?? "Campos inválidos.",
    };

  let id: string;
  try {
    [{ id }] = await db
      .insert(clientes)
      .values(p.data)
      .returning({ id: clientes.id });
  } catch {
    return { ok: false, error: "Não foi possível salvar o cliente." };
  }
  revalidarTudo();
  redirect(`/admin/clientes/${id}`);
}

export async function atualizarCliente(
  id: string,
  input: ClienteInput,
): Promise<ActionResult> {
  await requireAdmin();
  const p = clienteSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !p.success) {
    return {
      ok: false,
      error: p.error?.issues[0]?.message ?? "Campos inválidos.",
    };
  }
  try {
    await db
      .update(clientes)
      .set({ ...p.data, atualizadoEm: new Date() })
      .where(eq(clientes.id, id));
  } catch {
    return { ok: false, error: "Não foi possível salvar." };
  }
  revalidarTudo();
  return { ok: true };
}

export async function excluirCliente(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success)
    return { ok: false, error: "Cliente inválido." };
  try {
    await db.delete(clientes).where(eq(clientes.id, id));
  } catch {
    return { ok: false, error: "Não foi possível excluir." };
  }
  revalidarTudo();
  redirect("/admin/clientes");
}

// ─── Projetos ───────────────────────────────────────────────────────────────

const novoProjetoSchema = z.object({
  nome: z.string().trim().min(1, "Dê um nome ao projeto.").max(120),
  tipo: z.enum(TIPOS_PROJETO),
  moeda: z.enum(MOEDAS),
  valor: dinheiro,
  prazo: dataOpcional,
  escopo: texto(8000),
});

export type NovoProjetoInput = z.input<typeof novoProjetoSchema>;

// Cria o projeto com a checklist padrão do tipo e o primeiro evento da linha do tempo
async function inserirProjeto(
  clienteId: string,
  d: z.output<typeof novoProjetoSchema>,
) {
  const [projeto] = await db
    .insert(projetos)
    .values({
      clienteId,
      nome: d.nome,
      tipo: d.tipo,
      moeda: d.moeda,
      valorCentavos: d.valor,
      prazo: d.prazo,
      escopo: d.escopo,
    })
    .returning({ id: projetos.id });

  // Checklist do modelo editado no painel; sem modelo, a padrão do código
  const [modelo] = await db
    .select({ checklist: modelosProjeto.checklist })
    .from(modelosProjeto)
    .where(eq(modelosProjeto.tipo, d.tipo));
  const checklist = modelo?.checklist ?? CHECKLIST_PADRAO[d.tipo];
  if (checklist.length)
    await db.insert(projetoTarefas).values(
      checklist.map((titulo, i) => ({
        projetoId: projeto.id,
        titulo,
        ordem: i,
      })),
    );
  await db.insert(projetoEventos).values({
    projetoId: projeto.id,
    tipo: "etapa",
    texto: "Projeto criado em Proposta",
  });
  return projeto.id;
}

export async function criarProjeto(
  clienteId: string,
  input: NovoProjetoInput,
): Promise<ActionResult> {
  await requireAdmin();
  const p = novoProjetoSchema.safeParse(input);
  if (!uuid.safeParse(clienteId).success || !p.success) {
    return {
      ok: false,
      error: p.error?.issues[0]?.message ?? "Campos inválidos.",
    };
  }
  let id: string;
  try {
    id = await inserirProjeto(clienteId, p.data);
  } catch {
    return { ok: false, error: "Não foi possível criar o projeto." };
  }
  revalidarTudo();
  redirect(`/admin/projetos/${id}`);
}

// Contato → cliente + primeiro projeto, mantendo o status do contato coerente
export async function converterContato(
  contatoId: string,
  cliente: ClienteInput,
  projeto: NovoProjetoInput,
): Promise<ActionResult> {
  await requireAdmin();
  const c = clienteSchema.safeParse(cliente);
  const p = novoProjetoSchema.safeParse(projeto);
  if (!uuid.safeParse(contatoId).success || !c.success || !p.success) {
    return {
      ok: false,
      error:
        c.error?.issues[0]?.message ??
        p.error?.issues[0]?.message ??
        "Campos inválidos.",
    };
  }

  let projetoId: string;
  try {
    const [contato] = await db
      .select({ status: contatos.status })
      .from(contatos)
      .where(eq(contatos.id, contatoId));
    if (!contato) return { ok: false, error: "Contato não encontrado." };

    const [existente] = await db
      .select({ id: clientes.id })
      .from(clientes)
      .where(eq(clientes.contatoId, contatoId));
    if (existente)
      return { ok: false, error: "Esse contato já virou cliente." };

    const [novo] = await db
      .insert(clientes)
      .values({ ...c.data, contatoId })
      .returning({ id: clientes.id });
    projetoId = await inserirProjeto(novo.id, p.data);

    // Se o contato ainda estava antes da proposta, ele passa para "Proposta enviada"
    if (["novo", "respondido", "conversando"].includes(contato.status)) {
      await mudarStatusContato(
        contatoId,
        contato.status,
        "proposta",
        "virou cliente",
      );
    } else {
      await db.insert(notas).values({
        contatoId,
        tipo: "status",
        texto: `Virou cliente: projeto "${p.data.nome}" criado`,
      });
    }
  } catch {
    return { ok: false, error: "Não foi possível converter o contato." };
  }
  revalidarTudo();
  redirect(`/admin/projetos/${projetoId}`);
}

async function mudarStatusContato(
  contatoId: string,
  de: keyof typeof STATUS_LABEL,
  para: keyof typeof STATUS_LABEL,
  motivo: string,
) {
  await db
    .update(contatos)
    .set({ status: para, atualizadoEm: new Date() })
    .where(eq(contatos.id, contatoId));
  await db.insert(notas).values({
    contatoId,
    tipo: "status",
    texto: `${STATUS_LABEL[de]} → ${STATUS_LABEL[para]} (automático: ${motivo})`,
  });
}

const dadosProjetoSchema = z.object({
  clienteId: uuid,
  nome: z.string().trim().min(1, "Dê um nome ao projeto.").max(120),
  tipo: z.enum(TIPOS_PROJETO),
  moeda: z.enum(MOEDAS),
  valor: dinheiro,
  mensalidade: dinheiro,
  prazo: dataOpcional,
  iniciadoEm: dataOpcional,
  entregueEm: dataOpcional,
  escopo: texto(8000),
  urlProducao: urlOpcional,
  urlPrevia: urlOpcional,
  urlRepositorio: urlOpcional,
  urlNotion: urlOpcional,
});

export type DadosProjetoInput = z.input<typeof dadosProjetoSchema>;

export async function atualizarProjeto(
  id: string,
  input: DadosProjetoInput,
): Promise<ActionResult> {
  await requireAdmin();
  const p = dadosProjetoSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !p.success) {
    return {
      ok: false,
      error: p.error?.issues[0]?.message ?? "Campos inválidos.",
    };
  }
  const { valor, mensalidade, ...resto } = p.data;
  try {
    const [antes] = await db
      .select({ clienteId: projetos.clienteId, clienteNome: clientes.nome })
      .from(projetos)
      .innerJoin(clientes, eq(clientes.id, projetos.clienteId))
      .where(eq(projetos.id, id));
    if (!antes) return { ok: false, error: "Projeto não encontrado." };

    await db
      .update(projetos)
      .set({
        ...resto,
        valorCentavos: valor,
        mensalidadeCentavos: mensalidade,
        atualizadoEm: new Date(),
      })
      .where(eq(projetos.id, id));

    // Trocar de cliente fica registrado: é raro e muda o histórico do projeto
    if (antes.clienteId !== p.data.clienteId) {
      const [novo] = await db
        .select({ nome: clientes.nome })
        .from(clientes)
        .where(eq(clientes.id, p.data.clienteId));
      await db.insert(projetoEventos).values({
        projetoId: id,
        tipo: "nota",
        texto: `Cliente trocado: ${antes.clienteNome} → ${novo?.nome ?? "?"}`,
      });
    }
  } catch {
    return { ok: false, error: "Não foi possível salvar." };
  }
  revalidarTudo();
  return { ok: true };
}

const DEPOIS_DA_PROPOSTA: Etapa[] = [
  "briefing",
  "design",
  "desenvolvimento",
  "revisao",
  "publicado",
  "manutencao",
];

export async function mudarEtapa(
  id: string,
  etapa: string,
): Promise<ActionResult> {
  await requireAdmin();
  const p = z
    .object({ id: uuid, etapa: z.enum(ETAPAS) })
    .safeParse({ id, etapa });
  if (!p.success) return { ok: false, error: "Etapa inválida." };
  const nova = p.data.etapa;

  try {
    const [atual] = await db
      .select({
        etapa: projetos.etapa,
        ultimaEtapaAtiva: projetos.ultimaEtapaAtiva,
        nome: projetos.nome,
        iniciadoEm: projetos.iniciadoEm,
        entregueEm: projetos.entregueEm,
        contatoId: clientes.contatoId,
      })
      .from(projetos)
      .innerJoin(clientes, eq(clientes.id, projetos.clienteId))
      .where(eq(projetos.id, p.data.id));
    if (!atual) return { ok: false, error: "Projeto não encontrado." };
    if (atual.etapa === nova) return { ok: true };

    // A mesma regra da tela, conferida aqui: nada de pular etapa obrigatória
    if (!destinosPermitidos(atual.etapa, atual.ultimaEtapaAtiva).has(nova)) {
      return {
        ok: false,
        error: `De ${ETAPA_LABEL[atual.etapa]} não dá para ir direto para ${ETAPA_LABEL[nova]}.`,
      };
    }
    const saindoDoTrilho = nova === "pausado" || nova === "cancelado";
    const ultimaEtapaAtiva =
      saindoDoTrilho && atual.etapa !== "pausado" && atual.etapa !== "cancelado"
        ? atual.etapa
        : saindoDoTrilho
          ? atual.ultimaEtapaAtiva
          : null;
    const puladas = etapasPuladas(atual.etapa, nova);

    // Datas preenchidas sozinhas: início ao sair da proposta, entrega ao ir para o ar
    const hoje = hojeSP();
    const iniciadoEm =
      !atual.iniciadoEm && DEPOIS_DA_PROPOSTA.includes(nova)
        ? hoje
        : atual.iniciadoEm;
    const entregueEm =
      !atual.entregueEm && (nova === "publicado" || nova === "manutencao")
        ? hoje
        : atual.entregueEm;

    await db
      .update(projetos)
      .set({
        etapa: nova,
        ultimaEtapaAtiva,
        iniciadoEm,
        entregueEm,
        atualizadoEm: new Date(),
      })
      .where(eq(projetos.id, p.data.id));
    await db.insert(projetoEventos).values({
      projetoId: p.data.id,
      tipo: "etapa",
      texto:
        `${ETAPA_LABEL[atual.etapa]} → ${ETAPA_LABEL[nova]}` +
        (puladas.length
          ? ` (pulou ${puladas.map((e) => ETAPA_LABEL[e]).join(" e ")})`
          : ""),
    });

    // Sincronia com o contato de origem
    if (atual.contatoId) {
      const [contato] = await db
        .select({ status: contatos.status })
        .from(contatos)
        .where(eq(contatos.id, atual.contatoId));
      if (contato) {
        if (DEPOIS_DA_PROPOSTA.includes(nova) && contato.status !== "fechado") {
          await mudarStatusContato(
            atual.contatoId,
            contato.status,
            "fechado",
            `projeto "${atual.nome}" foi para ${ETAPA_LABEL[nova]}`,
          );
        } else if (
          nova === "cancelado" &&
          atual.etapa === "proposta" &&
          contato.status !== "perdido"
        ) {
          await mudarStatusContato(
            atual.contatoId,
            contato.status,
            "perdido",
            `proposta do projeto "${atual.nome}" cancelada`,
          );
        }
      }
    }
  } catch {
    return { ok: false, error: "Não foi possível mudar a etapa." };
  }
  revalidarTudo();
  return { ok: true };
}

export async function adicionarEvento(
  id: string,
  textoNota: string,
): Promise<ActionResult> {
  await requireAdmin();
  const p = z
    .object({ id: uuid, texto: z.string().trim().min(1).max(4000) })
    .safeParse({ id, texto: textoNota });
  if (!p.success)
    return { ok: false, error: "Escreva a nota antes de salvar." };
  try {
    await db
      .insert(projetoEventos)
      .values({ projetoId: p.data.id, texto: p.data.texto });
    await db
      .update(projetos)
      .set({ atualizadoEm: new Date() })
      .where(eq(projetos.id, p.data.id));
  } catch {
    return { ok: false, error: "Não foi possível salvar a nota." };
  }
  revalidarTudo();
  return { ok: true };
}

export async function excluirProjeto(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success)
    return { ok: false, error: "Projeto inválido." };
  let clienteId: string;
  try {
    const [apagado] = await db
      .delete(projetos)
      .where(eq(projetos.id, id))
      .returning({ clienteId: projetos.clienteId });
    if (!apagado) return { ok: false, error: "Projeto não encontrado." };
    clienteId = apagado.clienteId;
  } catch {
    return { ok: false, error: "Não foi possível excluir." };
  }
  revalidarTudo();
  redirect(`/admin/clientes/${clienteId}`);
}

// ─── Checklist ──────────────────────────────────────────────────────────────

export async function adicionarTarefa(
  projetoId: string,
  titulo: string,
): Promise<ActionResult> {
  await requireAdmin();
  const p = z
    .object({ projetoId: uuid, titulo: z.string().trim().min(1).max(200) })
    .safeParse({ projetoId, titulo });
  if (!p.success) return { ok: false, error: "Escreva a tarefa." };
  try {
    const [{ ultima }] = await db
      .select({ ultima: max(projetoTarefas.ordem) })
      .from(projetoTarefas)
      .where(eq(projetoTarefas.projetoId, p.data.projetoId));
    await db.insert(projetoTarefas).values({
      projetoId: p.data.projetoId,
      titulo: p.data.titulo,
      ordem: (ultima ?? -1) + 1,
    });
  } catch {
    return { ok: false, error: "Não foi possível adicionar." };
  }
  revalidarTudo();
  return { ok: true };
}

export async function marcarTarefa(
  projetoId: string,
  tarefaId: string,
  feita: boolean,
): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(projetoId).success || !uuid.safeParse(tarefaId).success) {
    return { ok: false, error: "Tarefa inválida." };
  }
  try {
    await db
      .update(projetoTarefas)
      .set({ feita, concluidaEm: feita ? new Date() : null })
      .where(
        and(
          eq(projetoTarefas.id, tarefaId),
          eq(projetoTarefas.projetoId, projetoId),
        ),
      );
  } catch {
    return { ok: false, error: "Não foi possível atualizar." };
  }
  revalidarTudo();
  return { ok: true };
}

export async function excluirTarefa(
  projetoId: string,
  tarefaId: string,
): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(projetoId).success || !uuid.safeParse(tarefaId).success) {
    return { ok: false, error: "Tarefa inválida." };
  }
  try {
    await db
      .delete(projetoTarefas)
      .where(
        and(
          eq(projetoTarefas.id, tarefaId),
          eq(projetoTarefas.projetoId, projetoId),
        ),
      );
  } catch {
    return { ok: false, error: "Não foi possível excluir." };
  }
  revalidarTudo();
  return { ok: true };
}

export async function renomearTarefa(
  projetoId: string,
  tarefaId: string,
  titulo: string,
): Promise<ActionResult> {
  await requireAdmin();
  const p = z
    .object({
      projetoId: uuid,
      tarefaId: uuid,
      titulo: z.string().trim().min(1).max(200),
    })
    .safeParse({ projetoId, tarefaId, titulo });
  if (!p.success) return { ok: false, error: "Escreva a tarefa." };
  try {
    await db
      .update(projetoTarefas)
      .set({ titulo: p.data.titulo })
      .where(
        and(
          eq(projetoTarefas.id, p.data.tarefaId),
          eq(projetoTarefas.projetoId, p.data.projetoId),
        ),
      );
  } catch {
    return { ok: false, error: "Não foi possível renomear." };
  }
  revalidarTudo();
  return { ok: true };
}

// Sobe ou desce uma tarefa trocando a ordem com a vizinha
export async function moverTarefa(
  projetoId: string,
  tarefaId: string,
  direcao: "cima" | "baixo",
): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(projetoId).success || !uuid.safeParse(tarefaId).success) {
    return { ok: false, error: "Tarefa inválida." };
  }
  try {
    const lista = await db
      .select({ id: projetoTarefas.id, ordem: projetoTarefas.ordem })
      .from(projetoTarefas)
      .where(eq(projetoTarefas.projetoId, projetoId))
      .orderBy(asc(projetoTarefas.ordem), asc(projetoTarefas.criadoEm));
    const i = lista.findIndex((t) => t.id === tarefaId);
    const j = direcao === "cima" ? i - 1 : i + 1;
    if (i === -1 || j < 0 || j >= lista.length) return { ok: true };
    // Renumera tudo em sequência: evita empate de ordem entre tarefas antigas
    const nova = [...lista];
    [nova[i], nova[j]] = [nova[j], nova[i]];
    for (const [k, t] of nova.entries()) {
      if (t.ordem !== k) {
        await db
          .update(projetoTarefas)
          .set({ ordem: k })
          .where(eq(projetoTarefas.id, t.id));
      }
    }
  } catch {
    return { ok: false, error: "Não foi possível mover." };
  }
  revalidarTudo();
  return { ok: true };
}

// ─── Notas da linha do tempo ───────────────────────────────────────────────
// Só notas: mudanças de etapa são o histórico e não se editam

export async function editarEvento(
  projetoId: string,
  eventoId: string,
  textoNovo: string,
): Promise<ActionResult> {
  await requireAdmin();
  const p = z
    .object({
      projetoId: uuid,
      eventoId: uuid,
      texto: z.string().trim().min(1).max(4000),
    })
    .safeParse({ projetoId, eventoId, texto: textoNovo });
  if (!p.success) return { ok: false, error: "A nota não pode ficar vazia." };
  try {
    await db
      .update(projetoEventos)
      .set({ texto: p.data.texto })
      .where(
        and(
          eq(projetoEventos.id, p.data.eventoId),
          eq(projetoEventos.projetoId, p.data.projetoId),
          eq(projetoEventos.tipo, "nota"),
        ),
      );
  } catch {
    return { ok: false, error: "Não foi possível salvar." };
  }
  revalidarTudo();
  return { ok: true };
}

export async function excluirEvento(
  projetoId: string,
  eventoId: string,
): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(projetoId).success || !uuid.safeParse(eventoId).success) {
    return { ok: false, error: "Nota inválida." };
  }
  try {
    await db
      .delete(projetoEventos)
      .where(
        and(
          eq(projetoEventos.id, eventoId),
          eq(projetoEventos.projetoId, projetoId),
          eq(projetoEventos.tipo, "nota"),
        ),
      );
  } catch {
    return { ok: false, error: "Não foi possível excluir." };
  }
  revalidarTudo();
  return { ok: true };
}

// ─── Cronograma ─────────────────────────────────────────────────────────────

const diasSchema = z.coerce.number().int().min(0).max(365);

export async function salvarCronograma(
  projetoId: string,
  dias: Record<string, string>,
): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(projetoId).success)
    return { ok: false, error: "Projeto inválido." };
  const cronograma: Cronograma = {};
  for (const etapa of ETAPAS_COM_TEMPO) {
    const v = dias[etapa];
    if (v === undefined || v === "") continue;
    const n = diasSchema.safeParse(v);
    if (!n.success)
      return { ok: false, error: "Use dias inteiros de 0 a 365." };
    cronograma[etapa] = n.data;
  }
  try {
    await db
      .update(projetos)
      .set({ cronogramaDias: cronograma, atualizadoEm: new Date() })
      .where(eq(projetos.id, projetoId));
  } catch {
    return { ok: false, error: "Não foi possível salvar o cronograma." };
  }
  revalidarTudo();
  return { ok: true };
}

// ─── Modelos por tipo (checklist + dias ideais) ─────────────────────────────

const modeloSchema = z.object({
  tipo: z.enum(TIPOS_PROJETO),
  checklist: z.array(z.string().trim().min(1).max(200)).max(40),
  cronograma: z.record(
    z.enum(ETAPAS_COM_TEMPO),
    z.number().int().min(0).max(365),
  ),
});

export async function salvarModelo(
  input: z.input<typeof modeloSchema>,
): Promise<ActionResult> {
  await requireAdmin();
  const p = modeloSchema.safeParse(input);
  if (!p.success)
    return {
      ok: false,
      error: "Confira as tarefas (até 40) e os dias (0 a 365).",
    };
  try {
    await db
      .insert(modelosProjeto)
      .values({ ...p.data, atualizadoEm: new Date() })
      .onConflictDoUpdate({
        target: modelosProjeto.tipo,
        set: {
          checklist: p.data.checklist,
          cronograma: p.data.cronograma,
          atualizadoEm: new Date(),
        },
      });
  } catch {
    return { ok: false, error: "Não foi possível salvar o modelo." };
  }
  revalidarTudo();
  return { ok: true };
}

// Volta o tipo para o padrão do código (apaga o modelo salvo)
export async function restaurarModelo(tipo: string): Promise<ActionResult> {
  await requireAdmin();
  const p = z.enum(TIPOS_PROJETO).safeParse(tipo);
  if (!p.success) return { ok: false, error: "Tipo inválido." };
  try {
    await db.delete(modelosProjeto).where(eq(modelosProjeto.tipo, p.data));
  } catch {
    return { ok: false, error: "Não foi possível restaurar." };
  }
  revalidarTudo();
  return { ok: true };
}

// ─── Link de acompanhamento do cliente ──────────────────────────────────────

// Gera (ou troca) o link secreto. O token anterior deixa de funcionar na hora.
export async function gerarLinkAcompanhamento(
  projetoId: string,
): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(projetoId).success)
    return { ok: false, error: "Projeto inválido." };
  // 24 bytes aleatórios em base64url: impossível de adivinhar, curto para o WhatsApp
  const token = randomBytes(24).toString("base64url");
  try {
    await db
      .update(projetos)
      .set({ tokenAcompanhamento: token })
      .where(eq(projetos.id, projetoId));
  } catch {
    return { ok: false, error: "Não foi possível gerar o link." };
  }
  revalidarTudo();
  return { ok: true };
}

export async function desativarLinkAcompanhamento(
  projetoId: string,
): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(projetoId).success)
    return { ok: false, error: "Projeto inválido." };
  try {
    await db
      .update(projetos)
      .set({ tokenAcompanhamento: null })
      .where(eq(projetos.id, projetoId));
  } catch {
    return { ok: false, error: "Não foi possível desativar." };
  }
  revalidarTudo();
  return { ok: true };
}
