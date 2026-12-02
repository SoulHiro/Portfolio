import { cn } from "@/lib/utils";
import {
  type Bloco,
  rotuloToken,
  type Trecho,
} from "@/modules/contratos/render";

function Trechos({ trechos }: { trechos: Trecho[] }) {
  return (
    <>
      {trechos.map((t, i) =>
        t.faltando ? (
          <mark
            key={i}
            className="rounded-sm bg-amber-200/20 px-1 text-amber-700 dark:text-amber-200"
          >
            [{rotuloToken(t.texto)}: a preencher]
          </mark>
        ) : t.negrito ? (
          <strong key={i} className="font-semibold">
            {t.texto}
          </strong>
        ) : (
          <span key={i}>{t.texto}</span>
        ),
      )}
    </>
  );
}

// Texto do contrato em blocos: mesma estrutura do PDF
export function ContratoTexto({
  blocos,
  className,
}: {
  blocos: Bloco[];
  className?: string;
}) {
  const itens: React.ReactNode[] = [];
  let lista: Bloco[] = [];
  const fecharLista = (chave: string) => {
    if (!lista.length) return;
    itens.push(
      <ul key={chave} className="my-2 flex list-disc flex-col gap-1 pl-6">
        {lista.map((b, i) => (
          <li key={i}>
            <Trechos trechos={b.trechos} />
          </li>
        ))}
      </ul>,
    );
    lista = [];
  };

  blocos.forEach((b, i) => {
    if (b.tipo === "item") {
      lista.push(b);
      return;
    }
    fecharLista(`lista-${i}`);
    if (b.tipo === "titulo")
      itens.push(
        <h2
          key={i}
          className="mb-4 text-center font-display text-h4 tracking-tight text-balance"
        >
          <Trechos trechos={b.trechos} />
        </h2>,
      );
    else if (b.tipo === "secao")
      itens.push(
        <h3 key={i} className="mt-6 mb-2 text-body-md font-semibold">
          <Trechos trechos={b.trechos} />
        </h3>,
      );
    else
      itens.push(
        <p key={i} className="mb-3 text-pretty">
          <Trechos trechos={b.trechos} />
        </p>,
      );
  });
  fecharLista("lista-fim");

  return (
    <div className={cn("text-body-sm leading-relaxed", className)}>{itens}</div>
  );
}
