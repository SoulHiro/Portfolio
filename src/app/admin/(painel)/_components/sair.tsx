"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

export function Sair() {
  const router = useRouter();

  async function sair() {
    const { error } = await authClient.signOut();
    if (error) {
      toast.error("Não foi possível sair. Tente de novo.");
      return;
    }
    router.replace("/admin/entrar");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={sair}
      aria-label="Sair do painel"
      className="press inline-flex size-11 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <LogOut className="size-4" aria-hidden="true" />
    </button>
  );
}
