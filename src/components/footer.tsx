import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

// Mesmo número nos dois idiomas, por isso fica fora das traduções
const CNPJ = "65.983.027/0001-97";

// Identificação da empresa e textos legais: a LGPD pede a privacidade por perto, e o AbacatePay, os termos
export async function Footer() {
  const t = await getTranslations("Footer");

  return (
    <footer className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 pt-5 pb-28 text-label-sm text-muted-foreground md:px-8 lg:px-12 lg:pb-6">
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        <span>{t("copyright", { year: new Date().getFullYear() })}</span>
        <span className="whitespace-nowrap">CNPJ {CNPJ}</span>
      </p>
      <div className="flex flex-wrap justify-end gap-x-5">
        <Link
          href="/termos"
          className="inline-flex min-h-11 items-center transition-colors hover:text-foreground"
        >
          {t("terms")}
        </Link>
        <Link
          href="/privacidade"
          className="inline-flex min-h-11 items-center transition-colors hover:text-foreground"
        >
          {t("privacy")}
        </Link>
      </div>
    </footer>
  );
}
