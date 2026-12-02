"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import {
  COOKIE_TEMA_CONTRATO,
  type TemaContrato,
} from "@/modules/contratos/tema";

const escuroNoSistema = () =>
  window.matchMedia("(prefers-color-scheme: dark)").matches;

// Alterna claro/escuro só na página do contrato. A escolha fica num cookie para o servidor já
// mandar a página no tema certo (sem piscar). Voltando ao tema do aparelho, volta a seguir o sistema.
export function AlternarTema({ inicial }: { inicial: TemaContrato }) {
  const [tema, setTema] = useState(inicial);
  // No servidor não dá para saber o tema do aparelho: o ícone aparece depois de montar
  const [sistemaEscuro, setSistemaEscuro] = useState<boolean | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSistemaEscuro(mq.matches);
    const mudou = () => setSistemaEscuro(mq.matches);
    mq.addEventListener("change", mudou);
    return () => mq.removeEventListener("change", mudou);
  }, []);

  if (sistemaEscuro === null) return <span className="size-11" />;
  const escuro = tema === "sistema" ? sistemaEscuro : tema === "escuro";

  function alternar(e: React.MouseEvent<HTMLButtonElement>) {
    const querEscuro = !escuro;
    const novo: TemaContrato =
      querEscuro === escuroNoSistema()
        ? "sistema"
        : querEscuro
          ? "escuro"
          : "claro";
    setTema(novo);
    e.currentTarget.closest(".contrato-tema")?.setAttribute("data-tema", novo);
    // biome-ignore lint/suspicious/noDocumentCookie: preferência visual simples, lida pelo servidor
    document.cookie = `${COOKIE_TEMA_CONTRATO}=${novo}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={escuro ? "Usar tema claro" : "Usar tema escuro"}
      title={escuro ? "Tema claro" : "Tema escuro"}
      className="press inline-flex size-11 shrink-0 items-center justify-center rounded-sm border border-neutral-400 text-neutral-800 hover:border-neutral-900 print:hidden"
    >
      {escuro ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
    </button>
  );
}
