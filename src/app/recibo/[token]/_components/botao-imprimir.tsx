"use client";

import { Printer } from "lucide-react";

// A janela de impressão do navegador já salva em PDF: sem biblioteca de PDF no servidor
export function BotaoImprimir({ texto }: { texto: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="press inline-flex min-h-11 items-center gap-2 rounded-sm bg-neutral-900 px-4 text-label-md font-medium text-white hover:bg-neutral-700"
    >
      <Printer className="size-4" aria-hidden="true" />
      {texto}
    </button>
  );
}
