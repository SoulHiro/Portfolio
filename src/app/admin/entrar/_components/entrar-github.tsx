"use client";

import { IconBrandGithub } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { primaryButton } from "@/lib/buttons";

export function EntrarGithub() {
  const [carregando, setCarregando] = useState(false);

  async function entrar() {
    setCarregando(true);
    const { error } = await authClient.signIn.social({
      provider: "github",
      callbackURL: "/admin",
      errorCallbackURL: "/admin/entrar?error=1",
    });
    // Sem erro, o navegador já está indo para o GitHub
    if (error) {
      toast.error("Não foi possível abrir o login do GitHub.");
      setCarregando(false);
    }
  }

  return (
    <button
      type="button"
      onClick={entrar}
      disabled={carregando}
      className={`${primaryButton} disabled:opacity-60`}
    >
      <IconBrandGithub className="size-4" aria-hidden="true" />
      {carregando ? "Abrindo o GitHub…" : "Entrar com o GitHub"}
    </button>
  );
}
