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
  projetoSprints,
  projetos,
  projetoTarefas,
  TIPOS_PROJETO,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { STATUS_LABEL } from "@/modules/contatos/labels";
import {
  formatarDocumento,
  validarDocumento,
} from "@/modules/contratos/documentos";
import {
  criarEntradaEntregaSeFaltar,
  saldoEmAberto,
  vencerEntrega,
} from "@/modules/financeiro/automacoes";
import {
  CHECKLIST_PADRAO,
  type Cronograma,
  destinosPermitidos,
  ETAPA_LABEL,
  ETAPAS_COM_TEMPO,
  etapasPuladas,
  STATUS_TAREFA,
} from "@/modules/projetos/constantes";
import { hojeSP, textoParaCentavos } from "@/modules/projetos/formatar";

export type ActionResult = { ok: true } | { ok: false; error: string };

const uuid = z.uuid();

// Mudança em tarefa ou sprint também conta como "projeto atualizado" (o cliente vê essa data)
async function tocarProjeto(projetoId: string) {
  await db
    .update(projetos)
    .set({ atualizadoEm: new Date() })
    .where(eq(projetos.id, projetoId));
}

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
  precisaNota: z.boolean().default(false),
  observacoes: texto(4000),
  // Dados do contrato (opcionais aqui; o contrato pede os que faltarem)
  tipoPessoa: z.enum(["pf", "pj"]).default("pf"),
  documento: z
    .string()
    .trim()
    .max(20)
    .default("")
    .refine((v) => v === "" || validarDocumento(v), "CPF ou CNPJ inválido.")
    .transform((v) => (v ? formatarDocumento(v) : null)),
  razaoSocial: texto(160).default(""),
  representante: texto(120).default(""),
  representanteCpf: z
    .string()
    .trim()
    .max(20)
    .default("")
    .refine(
      (v) => v === "" || validarDocumento(v, "cpf"),
      "CPF do representante inválido.",
    )
    .transform((v) => (v ? formatarDocumento(v) : null)),
  endereco: texto(300).default(""),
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
  diaVencimento: z
    .string()
    .refine(
      (v) => v === "" || (/^\d{1,2}$/.test(v) && +v >= 1 && +v <= 31),
      "Dia de vencimento entre 1 e 31.",
    )
    .transform((v) => (v ? Number(v) : null)),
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
    const noAr = (e: Etapa) => e === "publicado" || e === "manutencao";

    // Contrato 3.2 b e 3.7: só vai para o ar com entrada e saldo pagos
    if (noAr(nova) && !noAr(atual.etapa)) {
      const abertas = await saldoEmAberto(p.data.id);
      if (abertas > 0)
        return {
          ok: false,
          error:
            "Ainda há entrada ou saldo sem pagamento. Pelo contrato, o projeto só vai para o ar depois do saldo pago: marque como paga no Financeiro.",
        };
    }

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
        // Entrou em Revisão: a apresentação foi feita e o cliente tem 5 dias úteis (contrato 2.5)
        ...(nova === "revisao"
          ? { revisaoAguardando: "cliente" as const, revisaoDesde: hoje }
          : {}),
        ...(noAr(nova) ? { revisaoAguardando: null } : {}),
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

    // Financeiro: fechou → entrada e entrega; foi para o ar → a entrega vence hoje
    if (atual.etapa === "proposta" && DEPOIS_DA_PROPOSTA.includes(nova))
      await criarEntradaEntregaSeFaltar(p.data.id, hoje);
    if (nova === "publicado" || nova === "manutencao")
      await vencerEntrega(p.data.id, hoje);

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
  sprintId?: string | null,
  status?: string,
): Promise<ActionResult> {
  await requireAdmin();
  const p = z
    .object({
      projetoId: uuid,
      titulo: z.string().trim().min(1).max(200),
      sprintId: uuid.nullish(),
      status: z.enum(STATUS_TAREFA).default("a_fazer"),
    })
    .safeParse({ projetoId, titulo, sprintId, status });
  if (!p.success) return { ok: false, error: "Escreva a tarefa." };
  try {
    const [{ ultima }] = await db
      .select({ ultima: max(projetoTarefas.ordem) })
      .from(projetoTarefas)
      .where(eq(projetoTarefas.projetoId, p.data.projetoId));
    await db.insert(projetoTarefas).values({
      projetoId: p.data.projetoId,
      titulo: p.data.titulo,
      sprintId: p.data.sprintId ?? null,
      status: p.data.status,
      feita: p.data.status === "feito",
      concluidaEm: p.data.status === "feito" ? new Date() : null,
      ordem: (ultima ?? -1) + 1,
    });
    await tocarProjeto(projetoId);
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
      .set({
        feita,
        status: feita ? "feito" : "a_fazer",
        concluidaEm: feita ? new Date() : null,
      })
      .where(
        and(
          eq(projetoTarefas.id, tarefaId),
          eq(projetoTarefas.projetoId, projetoId),
        ),
      );
    await tocarProjeto(projetoId);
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
    await tocarProjeto(projetoId);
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

// ─── Tarefas: status, sprint e datas ────────────────────────────────────────

const tarefaSchema = z.object({
  titulo: z.string().trim().min(1, "Escreva a tarefa.").max(200),
  status: z.enum(STATUS_TAREFA),
  sprintId: z
    .string()
    .transform((v) => v || null)
    .pipe(uuid.nullable()),
  inicio: dataOpcional,
  fim: dataOpcional,
});

export type TarefaInput = z.input<typeof tarefaSchema>;

export async function salvarTarefa(
  projetoId: string,
  tarefaId: string,
  input: TarefaInput,
): Promise<ActionResult> {
  await requireAdmin();
  const p = tarefaSchema.safeParse(input);
  if (
    !uuid.safeParse(projetoId).success ||
    !uuid.safeParse(tarefaId).success ||
    !p.success
  ) {
    return {
      ok: false,
      error: p.error?.issues[0]?.message ?? "Tarefa inválida.",
    };
  }
  if (p.data.inicio && p.data.fim && p.data.fim < p.data.inicio) {
    return { ok: false, error: "O fim não pode ser antes do início." };
  }
  try {
    const feita = p.data.status === "feito";
    const [antes] = await db
      .select({ status: projetoTarefas.status })
      .from(projetoTarefas)
      .where(
        and(
          eq(projetoTarefas.id, tarefaId),
          eq(projetoTarefas.projetoId, projetoId),
        ),
      );
    if (!antes) return { ok: false, error: "Tarefa não encontrada." };
    await db
      .update(projetoTarefas)
      .set({
        ...p.data,
        feita,
        // Mantém a data de conclusão se já estava feita; zera se voltou
        ...(antes.status !== p.data.status
          ? { concluidaEm: feita ? new Date() : null }
          : {}),
      })
      .where(eq(projetoTarefas.id, tarefaId));
    await tocarProjeto(projetoId);
  } catch {
    return { ok: false, error: "Não foi possível salvar a tarefa." };
  }
  revalidarTudo();
  return { ok: true };
}

export async function mudarStatusTarefa(
  projetoId: string,
  tarefaId: string,
  status: string,
): Promise<ActionResult> {
  await requireAdmin();
  const p = z.enum(STATUS_TAREFA).safeParse(status);
  if (
    !uuid.safeParse(projetoId).success ||
    !uuid.safeParse(tarefaId).success ||
    !p.success
  ) {
    return { ok: false, error: "Status inválido." };
  }
  try {
    await db
      .update(projetoTarefas)
      .set({
        status: p.data,
        feita: p.data === "feito",
        concluidaEm: p.data === "feito" ? new Date() : null,
      })
      .where(
        and(
          eq(projetoTarefas.id, tarefaId),
          eq(projetoTarefas.projetoId, projetoId),
        ),
      );
    await tocarProjeto(projetoId);
  } catch {
    return { ok: false, error: "Não foi possível mover a tarefa." };
  }
  revalidarTudo();
  return { ok: true };
}

// ─── Sprints ────────────────────────────────────────────────────────────────

const sprintSchema = z.object({
  nome: z.string().trim().min(1, "Dê um nome à sprint.").max(80),
  objetivo: texto(500),
  inicio: dataOpcional,
  fim: dataOpcional,
});

export type SprintInput = z.input<typeof sprintSchema>;

export async function salvarSprint(
  projetoId: string,
  sprintId: string | null,
  input: SprintInput,
): Promise<ActionResult> {
  await requireAdmin();
  const p = sprintSchema.safeParse(input);
  if (!uuid.safeParse(projetoId).success || !p.success) {
    return {
      ok: false,
      error: p.error?.issues[0]?.message ?? "Sprint inválida.",
    };
  }
  if (p.data.inicio && p.data.fim && p.data.fim < p.data.inicio) {
    return { ok: false, error: "O fim não pode ser antes do início." };
  }
  try {
    if (sprintId) {
      if (!uuid.safeParse(sprintId).success)
        return { ok: false, error: "Sprint inválida." };
      await db
        .update(projetoSprints)
        .set(p.data)
        .where(
          and(
            eq(projetoSprints.id, sprintId),
            eq(projetoSprints.projetoId, projetoId),
          ),
        );
    } else {
      const [{ ultima }] = await db
        .select({ ultima: max(projetoSprints.ordem) })
        .from(projetoSprints)
        .where(eq(projetoSprints.projetoId, projetoId));
      await db
        .insert(projetoSprints)
        .values({ ...p.data, projetoId, ordem: (ultima ?? -1) + 1 });
    }
    await tocarProjeto(projetoId);
  } catch {
    return { ok: false, error: "Não foi possível salvar a sprint." };
  }
  revalidarTudo();
  return { ok: true };
}

// As tarefas da sprint voltam para o backlog (não são apagadas)
export async function excluirSprint(
  projetoId: string,
  sprintId: string,
): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(projetoId).success || !uuid.safeParse(sprintId).success) {
    return { ok: false, error: "Sprint inválida." };
  }
  try {
    await db
      .delete(projetoSprints)
      .where(
        and(
          eq(projetoSprints.id, sprintId),
          eq(projetoSprints.projetoId, projetoId),
        ),
      );
  } catch {
    return { ok: false, error: "Não foi possível excluir a sprint." };
  }
  revalidarTudo();
  return { ok: true };
}

export async function criarTarefa(
  projetoId: string,
  input: TarefaInput,
): Promise<ActionResult> {
  await requireAdmin();
  const p = tarefaSchema.safeParse(input);
  if (!uuid.safeParse(projetoId).success || !p.success) {
    return {
      ok: false,
      error: p.error?.issues[0]?.message ?? "Tarefa inválida.",
    };
  }
  if (p.data.inicio && p.data.fim && p.data.fim < p.data.inicio) {
    return { ok: false, error: "O fim não pode ser antes do início." };
  }
  try {
    const [{ ultima }] = await db
      .select({ ultima: max(projetoTarefas.ordem) })
      .from(projetoTarefas)
      .where(eq(projetoTarefas.projetoId, projetoId));
    const feita = p.data.status === "feito";
    await db.insert(projetoTarefas).values({
      ...p.data,
      projetoId,
      feita,
      concluidaEm: feita ? new Date() : null,
      ordem: (ultima ?? -1) + 1,
    });
    await tocarProjeto(projetoId);
  } catch {
    return { ok: false, error: "Não foi possível criar a tarefa." };
  }
  revalidarTudo();
  return { ok: true };
}
