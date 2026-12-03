import "server-only";
import { and, asc, eq, inArray, lt } from "drizzle-orm";
import { db } from "@/db";
import {
  clientes,
  contatos,
  modelosProjeto,
  projetoEventos,
  projetos,
} from "@/db/schema";
import { avisosFinanceiros } from "@/modules/financeiro/aviso";
import { diasUteisEntre } from "@/modules/financeiro/regras";
import {
  cronogramaDoProjeto,
  EM_ANDAMENTO,
  ETAPA_LABEL,
  tempoPorEtapa,
} from "./constantes";
import { formatarDia, hojeSP, infoPrazo } from "./formatar";

export interface ItemAviso {
  tipo:
    | "atrasado"
    | "vencendo"
    | "etapa_estourada"
    | "proposta_parada"
    | "contato_sem_resposta"
    | "cobranca_atrasada"
    | "cobranca_lembrete"
    | "nota_pendente"
    | "revisao_silencio"
    | "conta_a_pagar";
  titulo: string;
  detalhe: string;
  url: string;
  // Link do WhatsApp com a mensagem pronta para o cliente (cobranças)
  whatsapp?: string;
}

const DIA_MS = 86_400_000;

// Tudo o que pede atenção hoje. Lista vazia = não manda e-mail.
export async function montarAvisoDiario(base: string): Promise<ItemAviso[]> {
  const hoje = hojeSP();
  const agora = new Date();
  const itens: ItemAviso[] = [];

  const ativos = await db
    .select({
      id: projetos.id,
      nome: projetos.nome,
      tipo: projetos.tipo,
      etapa: projetos.etapa,
      prazo: projetos.prazo,
      cronogramaDias: projetos.cronogramaDias,
      atualizadoEm: projetos.atualizadoEm,
      revisaoAguardando: projetos.revisaoAguardando,
      revisaoDesde: projetos.revisaoDesde,
      aprovadoEm: projetos.aprovadoEm,
      cliente: clientes.nome,
    })
    .from(projetos)
    .innerJoin(clientes, eq(clientes.id, projetos.clienteId))
    .where(inArray(projetos.etapa, [...EM_ANDAMENTO]))
    .orderBy(asc(projetos.prazo));

  const eventos = ativos.length
    ? await db
        .select({
          projetoId: projetoEventos.projetoId,
          tipo: projetoEventos.tipo,
          texto: projetoEventos.texto,
          criadoEm: projetoEventos.criadoEm,
        })
        .from(projetoEventos)
        .where(
          and(
            inArray(
              projetoEventos.projetoId,
              ativos.map((p) => p.id),
            ),
            eq(projetoEventos.tipo, "etapa"),
          ),
        )
    : [];

  const modelos = new Map(
    (await db.select().from(modelosProjeto)).map((m) => [m.tipo, m.cronograma]),
  );

  for (const p of ativos) {
    const url = `${base}/admin/projetos/${p.id}`;
    const quem = `${p.nome} (${p.cliente})`;
    const prazo = infoPrazo(p.prazo, hoje);

    if (prazo && prazo.dias < 0) {
      itens.push({
        tipo: "atrasado",
        titulo: quem,
        detalhe: `${prazo.texto} · prazo ${formatarDia(p.prazo)}`,
        url,
      });
    } else if (prazo && prazo.dias <= 3) {
      itens.push({
        tipo: "vencendo",
        titulo: quem,
        detalhe: `${prazo.texto} · em ${ETAPA_LABEL[p.etapa]}`,
        url,
      });
    }

    // Etapa atual passou dos dias ideais do cronograma
    const dias =
      tempoPorEtapa(
        eventos.filter((e) => e.projetoId === p.id),
        agora,
      )[p.etapa] ?? 0;
    const plano = cronogramaDoProjeto(
      p.tipo,
      p.cronogramaDias,
      modelos.get(p.tipo),
    );
    const ideal = plano[p.etapa as keyof typeof plano];
    if (ideal !== undefined && dias > ideal + 0.5) {
      itens.push({
        tipo: "etapa_estourada",
        titulo: quem,
        detalhe: `${Math.round(dias)} dias em ${ETAPA_LABEL[p.etapa]} (ideal: ${ideal})`,
        url,
      });
    }

    // Contrato 2.5: 5 dias úteis sem resposta à apresentação ou aos ajustes = aprovado
    if (
      p.etapa === "revisao" &&
      p.revisaoAguardando === "cliente" &&
      !p.aprovadoEm &&
      p.revisaoDesde &&
      diasUteisEntre(p.revisaoDesde, hoje) >= 5
    ) {
      itens.push({
        tipo: "revisao_silencio",
        titulo: quem,
        detalhe: `${diasUteisEntre(p.revisaoDesde, hoje)} dias úteis sem resposta na Revisão · pelo contrato (2.5) já conta como aprovado: marque no painel`,
        url,
      });
    }

    if (
      p.etapa === "proposta" &&
      agora.getTime() - p.atualizadoEm.getTime() > 7 * DIA_MS
    ) {
      const parada = Math.floor(
        (agora.getTime() - p.atualizadoEm.getTime()) / DIA_MS,
      );
      itens.push({
        tipo: "proposta_parada",
        titulo: quem,
        detalhe: `sem movimento há ${parada} dias`,
        url,
      });
    }
  }

  const semResposta = await db
    .select({
      id: contatos.id,
      nome: contatos.nome,
      origem: contatos.origem,
      criadoEm: contatos.criadoEm,
    })
    .from(contatos)
    .where(
      and(
        eq(contatos.status, "novo"),
        lt(contatos.criadoEm, new Date(agora.getTime() - DIA_MS)),
      ),
    )
    .orderBy(asc(contatos.criadoEm));

  for (const c of semResposta) {
    const horas = Math.floor(
      (agora.getTime() - c.criadoEm.getTime()) / 3_600_000,
    );
    itens.push({
      tipo: "contato_sem_resposta",
      titulo: c.nome,
      detalhe:
        horas >= 48
          ? `esperando há ${Math.floor(horas / 24)} dias`
          : `esperando há ${horas}h`,
      url: `${base}/admin/contatos/${c.id}`,
    });
  }

  itens.push(...(await avisosFinanceiros(base, hoje)));

  return itens;
}
