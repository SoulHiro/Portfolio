import { cn } from "@/lib/utils";
import { ETAPA_LABEL, type Etapa } from "@/modules/projetos/constantes";

// Mesma lógica do status do contato: cor só onde ajuda a decidir
const tom: Record<Etapa, string> = {
  proposta: "border-amber-400/50 text-amber-200 bg-amber-400/10",
  briefing: "border-sky-400/40 text-sky-200 bg-sky-400/10",
  design: "border-sky-400/40 text-sky-200 bg-sky-400/10",
  desenvolvimento: "border-sky-400/40 text-sky-200 bg-sky-400/10",
  revisao: "border-violet-400/40 text-violet-200 bg-violet-400/10",
  publicado: "border-emerald-400/40 text-emerald-200 bg-emerald-400/10",
  manutencao: "border-emerald-400/40 text-emerald-200 bg-emerald-400/10",
  pausado: "border-border text-muted-foreground",
  cancelado: "border-border text-muted-foreground line-through",
};

export function EtapaBadge({
  etapa,
  className,
}: {
  etapa: Etapa;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-sm border px-2 py-0.5 font-mono text-label-xs tracking-wide whitespace-nowrap",
        tom[etapa],
        className,
      )}
    >
      {ETAPA_LABEL[etapa]}
    </span>
  );
}

// "atrasado 2 dias" em vermelho, "faltam 3 dias" em âmbar, o resto discreto
export function PrazoTexto({
  info,
}: {
  info: { texto: string; tom: "atrasado" | "perto" | "ok" } | null;
}) {
  if (!info) return <span className="text-muted-foreground">sem prazo</span>;
  return (
    <span
      className={cn(
        info.tom === "atrasado" && "font-medium text-red-300",
        info.tom === "perto" && "text-amber-200",
        info.tom === "ok" && "text-muted-foreground",
      )}
    >
      {info.texto}
    </span>
  );
}
