import { cn } from "@/lib/utils";
import type { Status } from "@/modules/contatos/constantes";
import { STATUS_LABEL } from "@/modules/contatos/labels";

// Cor só onde ajuda a decidir: novo chama atenção, fechado e perdido ficam calmos
const tom: Record<Status, string> = {
  novo: "border-amber-400/50 text-amber-200 bg-amber-400/10",
  respondido: "border-border text-foreground",
  conversando: "border-sky-400/40 text-sky-200 bg-sky-400/10",
  proposta: "border-violet-400/40 text-violet-200 bg-violet-400/10",
  fechado: "border-emerald-400/40 text-emerald-200 bg-emerald-400/10",
  perdido: "border-border text-muted-foreground",
};

export function StatusBadge({
  status,
  className,
}: {
  status: Status;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-sm border px-2 py-0.5 font-mono text-label-xs tracking-wide whitespace-nowrap",
        tom[status],
        className,
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
