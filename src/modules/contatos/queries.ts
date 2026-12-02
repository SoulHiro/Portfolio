import "server-only";
import {
  and,
  arrayContains,
  asc,
  count,
  desc,
  eq,
  ilike,
  or,
} from "drizzle-orm";
import { db } from "@/db";
import { contatos, notas, type Origem, type Status } from "@/db/schema";

export interface FiltrosContatos {
  status?: Status;
  origem?: Origem;
  etiqueta?: string;
  busca?: string;
}

export async function listarContatos(f: FiltrosContatos) {
  const termo = f.busca?.trim();
  const filtros = [
    f.status ? eq(contatos.status, f.status) : undefined,
    f.origem ? eq(contatos.origem, f.origem) : undefined,
    f.etiqueta ? arrayContains(contatos.etiquetas, [f.etiqueta]) : undefined,
    termo
      ? or(
          ilike(contatos.nome, `%${termo}%`),
          ilike(contatos.email, `%${termo}%`),
          ilike(contatos.empresa, `%${termo}%`),
          ilike(contatos.whatsapp, `%${termo.replace(/\D/g, "") || termo}%`),
        )
      : undefined,
  ].filter(Boolean);

  return db
    .select()
    .from(contatos)
    .where(filtros.length ? and(...filtros) : undefined)
    .orderBy(desc(contatos.criadoEm))
    .limit(300);
}

// Quantos contatos há em cada status (para as abas do painel)
export async function contarPorStatus(): Promise<
  Partial<Record<Status, number>>
> {
  const rows = await db
    .select({ status: contatos.status, total: count() })
    .from(contatos)
    .groupBy(contatos.status);
  return Object.fromEntries(rows.map((r) => [r.status, r.total]));
}

export async function buscarContato(id: string) {
  const [contato] = await db
    .select()
    .from(contatos)
    .where(eq(contatos.id, id))
    .limit(1);
  if (!contato) return null;
  const linhaDoTempo = await db
    .select()
    .from(notas)
    .where(eq(notas.contatoId, id))
    .orderBy(asc(notas.criadoEm));
  return { contato, linhaDoTempo };
}

// Todas as etiquetas já usadas, para sugerir no filtro e no editor
export async function listarEtiquetas(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ etiquetas: contatos.etiquetas })
    .from(contatos);
  return [...new Set(rows.flatMap((r) => r.etiquetas))].sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  );
}
