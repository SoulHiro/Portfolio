import "server-only";
import { and, asc, eq, isNotNull, isNull } from "drizzle-orm";
import { db } from "@/db";
import { clientes, cobrancas, despesas, projetos } from "@/db/schema";
import type { ItemAviso } from "@/modules/projetos/aviso-diario";
import { formatarDia, formatarDinheiro } from "@/modules/projetos/formatar";
import { linkWhatsapp, montarMensagem, tipoMensagemAberta } from "./mensagens";
import { buscarConfigFinanceiro } from "./queries";
import {
  DIAS_SUSPENSAO_POSSIVEL,
  descricaoParaCliente,
  diasAte,
  momentoRegua,
} from "./regras";

// Itens de dinheiro do aviso diário: a régua de cobrança e as notas fiscais por emitir
export async function avisosFinanceiros(
  base: string,
  hoje: string,
): Promise<ItemAviso[]> {
  const config = await buscarConfigFinanceiro();
  const itens: ItemAviso[] = [];

  const campos = {
    id: cobrancas.id,
    tipo: cobrancas.tipo,
    descricao: cobrancas.descricao,
    competencia: cobrancas.competencia,
    valorCentavos: cobrancas.valorCentavos,
    moeda: cobrancas.moeda,
    vencimento: cobrancas.vencimento,
    projetoId: projetos.id,
    projeto: projetos.nome,
    cliente: clientes.nome,
    whatsapp: clientes.whatsapp,
  };

  const abertas = await db
    .select(campos)
    .from(cobrancas)
    .innerJoin(projetos, eq(projetos.id, cobrancas.projetoId))
    .innerJoin(clientes, eq(clientes.id, projetos.clienteId))
    .where(
      and(
        isNull(cobrancas.pagoEm),
        isNull(cobrancas.canceladaEm),
        isNotNull(cobrancas.vencimento),
      ),
    )
    .orderBy(asc(cobrancas.vencimento));

  for (const c of abertas) {
    if (!c.vencimento) continue;
    const dias = diasAte(c.vencimento, hoje);
    const momento = momentoRegua(dias);
    if (!momento) continue;

    const valor = formatarDinheiro(c.valorCentavos, c.moeda);
    const en = c.moeda === "USD";
    let detalhe: string;
    if (momento === "lembrete")
      detalhe = `${valor} · vence ${dias === 1 ? "amanhã" : `em ${dias} dias`} (${formatarDia(c.vencimento)}) · mandar lembrete`;
    else if (momento === "hoje") detalhe = `${valor} · vence hoje`;
    else {
      const atraso = -dias;
      detalhe = `${valor} · atrasada há ${atraso} ${atraso === 1 ? "dia" : "dias"} · cobrar`;
      if (atraso >= DIAS_SUSPENSAO_POSSIVEL)
        detalhe += " · suspensão possível (só com cláusula no contrato)";
    }

    const mensagem = montarMensagem(tipoMensagemAberta(dias), {
      nomeCliente: c.cliente,
      descricao: descricaoParaCliente(c, en),
      valor,
      vencimento: c.vencimento,
      diasParaVencer: dias,
      chavePix: config.chavePix,
      en,
    });

    itens.push({
      tipo: momento === "atraso" ? "cobranca_atrasada" : "cobranca_lembrete",
      titulo: `${c.descricao} · ${c.cliente} (${c.projeto})`,
      detalhe,
      url: `${base}/admin/projetos/${c.projetoId}?aba=financeiro`,
      whatsapp: c.whatsapp ? linkWhatsapp(c.whatsapp, mensagem) : undefined,
    });
  }

  // Cliente que precisa de nota: pagamento sem NFS-e registrada
  const semNota = await db
    .select({ ...campos, pagoEm: cobrancas.pagoEm })
    .from(cobrancas)
    .innerJoin(projetos, eq(projetos.id, cobrancas.projetoId))
    .innerJoin(clientes, eq(clientes.id, projetos.clienteId))
    .where(
      and(
        eq(clientes.precisaNota, true),
        isNotNull(cobrancas.pagoEm),
        isNull(cobrancas.canceladaEm),
        isNull(cobrancas.nfseNumero),
      ),
    )
    .orderBy(asc(cobrancas.pagoEm));

  for (const c of semNota) {
    itens.push({
      tipo: "nota_pendente",
      titulo: `${c.descricao} · ${c.cliente} (${c.projeto})`,
      detalhe: `${formatarDinheiro(c.valorCentavos, c.moeda)} pago em ${formatarDia(c.pagoEm)} · emitir NFS-e`,
      url: `${base}/admin/projetos/${c.projetoId}?aba=financeiro`,
    });
  }

  // Contas a pagar: vencendo em até 3 dias ou atrasadas
  const contas = await db
    .select({
      id: despesas.id,
      descricao: despesas.descricao,
      valorCentavos: despesas.valorCentavos,
      moeda: despesas.moeda,
      vencimento: despesas.vencimento,
    })
    .from(despesas)
    .where(and(isNull(despesas.pagoEm), isNotNull(despesas.vencimento)))
    .orderBy(asc(despesas.vencimento));

  for (const d of contas) {
    if (!d.vencimento) continue;
    const dias = diasAte(d.vencimento, hoje);
    if (dias > 3) continue;
    const quando =
      dias < 0
        ? `venceu há ${-dias} ${dias === -1 ? "dia" : "dias"}`
        : dias === 0
          ? "vence hoje"
          : `vence ${dias === 1 ? "amanhã" : `em ${dias} dias`}`;
    itens.push({
      tipo: "conta_a_pagar",
      titulo: d.descricao,
      detalhe: `${formatarDinheiro(d.valorCentavos, d.moeda)} · ${quando} (${formatarDia(d.vencimento)})`,
      url: `${base}/admin/financeiro?visao=despesas`,
    });
  }

  return itens;
}
