import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

// Só o copyright e a privacidade, que a LGPD pede por perto por causa dos formulários
export async function Footer() {
  const t = await getTranslations("Footer");

  return (
    <footer className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-5 pb-28 text-label-sm text-muted-foreground md:px-8 lg:px-12 lg:pb-6">
      <p>{t("copyright", { year: new Date().getFullYear() })}</p>
      <Link
        href="/privacidade"
        className="inline-flex min-h-11 items-center transition-colors hover:text-foreground"
      >
        {t("privacy")}
      </Link>
    </footer>
  );
}
