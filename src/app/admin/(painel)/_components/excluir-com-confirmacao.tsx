"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Resultado = { ok: true } | { ok: false; error: string } | undefined;

interface Props {
  rotuloBotao: string;
  titulo: string;
  descricao: string;
  // A action redireciona quando dá certo; só retorna se houver erro
  acao: () => Promise<Resultado>;
}

export function ExcluirComConfirmacao({
  rotuloBotao,
  titulo,
  descricao,
  acao,
}: Props) {
  const [pendente, startTransition] = useTransition();

  function excluir() {
    startTransition(async () => {
      const r = await acao();
      if (r && !r.ok) toast.error(r.error);
    });
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="min-h-11 w-fit text-label-md text-muted-foreground underline decoration-border underline-offset-4 hover:text-destructive"
        >
          {rotuloBotao}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descricao}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <button
              type="button"
              className="press min-h-11 rounded-sm border border-border px-4 text-label-md"
            >
              Cancelar
            </button>
          </DialogClose>
          <button
            type="button"
            onClick={excluir}
            disabled={pendente}
            className="press min-h-11 rounded-sm bg-destructive px-4 text-label-md font-medium text-white disabled:opacity-60"
          >
            {pendente ? "Excluindo…" : "Excluir"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
