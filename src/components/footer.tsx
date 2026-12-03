import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { socialLinks } from "@/lib/social-links";

const EMAIL = "contato@victormts.dev";

const linkClass =
  "inline-flex min-h-11 items-center text-body-sm text-muted-foreground transition-colors duration-200 hover:text-foreground";

// Rodapé do site: o único lugar fixo com os caminhos para serviços, privacidade e contato
export async function Footer() {
  const t = await getTranslations("Footer");
  const year = new Date().getFullYear();

  return (
    <footer className="mx-auto w-full max-w-7xl border-t border-border/60 px-4 md:px-6 lg:px-8">
      <div className="flex flex-col gap-8 py-10 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-2">
          <span className="font-mono text-label-xs uppercase tracking-[4px] text-muted-foreground/80">
            Victor M. Santos
          </span>
          <a href={`mailto:${EMAIL}`} className={`${linkClass} w-fit`}>
            {EMAIL}
          </a>
        </div>

        <nav aria-label={t("navLabel")} className="flex flex-wrap gap-x-8">
          <Link href="/servicos" className={linkClass}>
            {t("services")}
          </Link>
          <a href="/cv.pdf" download className={linkClass}>
            {t("cv")}
          </a>
          <Link href="/privacidade" className={linkClass}>
            {t("privacy")}
          </Link>
        </nav>

        <ul
          aria-label={t("social")}
          className="flex items-center gap-1 md:-mr-3"
        >
          {socialLinks.map(({ href, icon: Icon, label }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="flex size-11 items-center justify-center text-muted-foreground transition-colors duration-200 hover:text-foreground"
              >
                <Icon className="size-5" stroke={1.5} />
              </a>
            </li>
          ))}
        </ul>
      </div>

      <p className="pb-8 font-mono text-label-xs text-muted-foreground/80">
        {t("copyright", { year })}
      </p>
    </footer>
  );
}
