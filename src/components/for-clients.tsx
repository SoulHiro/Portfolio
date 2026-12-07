import { MoveRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { secondaryButton } from "@/lib/buttons";

// Faixa curta para donos de negócio: a venda de sites mora em /servicos,
// e a home só aponta o caminho sem misturar com o conteúdo para recrutadores
export async function ForClients() {
  const t = await getTranslations("ForClients");

  return (
    <aside
      aria-labelledby="for-clients-title"
      data-reveal
      className="my-10 flex flex-col gap-5 border-y border-border/60 py-8 sm:flex-row sm:items-center sm:justify-between sm:gap-10"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="for-clients-title"
          className="font-display text-h3 italic leading-tight tracking-tight"
        >
          {t("title")}
        </h2>
        <p className="max-w-prose text-body-md text-muted-foreground text-pretty">
          {t("body")}
        </p>
      </div>
      <Link
        href="/servicos"
        className={`${secondaryButton} shrink-0 self-start sm:self-auto`}
      >
        {t("cta")}
        <MoveRight className="size-4" aria-hidden="true" />
      </Link>
    </aside>
  );
}
