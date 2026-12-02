"use client";

import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

interface Props {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
  titulo: string;
  descricao?: string;
  children: React.ReactNode;
  largura?: "md" | "lg";
}

// Painel que entra pela direita: para conteúdo longo (formulários) sem sair da página
export function PainelLateral({
  aberto,
  aoMudar,
  titulo,
  descricao,
  children,
  largura = "lg",
}: Props) {
  return (
    <DialogPrimitive.Root open={aberto} onOpenChange={aoMudar}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          className={cn(
            "fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border/60 bg-background shadow-2xl outline-none",
            "data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:duration-200 data-[state=closed]:duration-150",
            largura === "lg" ? "sm:max-w-xl" : "sm:max-w-md",
          )}
        >
          <header className="flex items-start justify-between gap-4 border-b border-border/60 px-5 py-4">
            <div className="flex flex-col gap-1">
              <DialogPrimitive.Title className="font-display text-h4 tracking-tight">
                {titulo}
              </DialogPrimitive.Title>
              {descricao ? (
                <DialogPrimitive.Description className="text-body-sm text-muted-foreground">
                  {descricao}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">
                  {titulo}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
              aria-label="Fechar"
            >
              <X className="size-4" aria-hidden="true" />
            </DialogPrimitive.Close>
          </header>
          <div className="flex-1 overflow-y-auto px-5 py-6">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

// Modal centralizado, mesmo visual do painel: para conteúdo curto (link do cliente, tarefa)
export function Modal({
  aberto,
  aoMudar,
  titulo,
  descricao,
  children,
}: Omit<Props, "largura">) {
  return (
    <DialogPrimitive.Root open={aberto} onOpenChange={aoMudar}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col rounded-sm border border-border/60 bg-background shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0">
          <header className="flex items-start justify-between gap-4 border-b border-border/60 px-5 py-4">
            <div className="flex flex-col gap-1">
              <DialogPrimitive.Title className="font-display text-h4 tracking-tight">
                {titulo}
              </DialogPrimitive.Title>
              {descricao ? (
                <DialogPrimitive.Description className="text-body-sm text-muted-foreground">
                  {descricao}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">
                  {titulo}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
              aria-label="Fechar"
            >
              <X className="size-4" aria-hidden="true" />
            </DialogPrimitive.Close>
          </header>
          <div className="overflow-y-auto px-5 py-5">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
