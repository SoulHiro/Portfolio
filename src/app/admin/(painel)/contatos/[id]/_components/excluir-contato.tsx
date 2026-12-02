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
import { excluirContato } from "@/modules/contatos/actions/contato-actions";

export function ExcluirContato({
  contatoId,
  nome,
}: {
  contatoId: string;
  nome: string;
}) {
  const [pendente, startTransition] = useTransition();

  function excluir() {
    startTransition(async () => {
      // Em caso de sucesso a action redireciona para a lista; só volta aqui se der erro
      const r = await excluirContato(contatoId);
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
          Excluir contato
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Excluir {nome}?</DialogTitle>
          <DialogDescription>
            O contato e toda a linha do tempo dele somem do painel. Não dá para
            desfazer.
          </DialogDescription>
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
