import { ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ContactForm } from "@/components/contact-form";
import { P } from "@/components/ui/typography";
import { socialLinks } from "@/lib/social-links";

const EMAIL = "contato@victormts.dev";

export async function Contact() {
  const t = await getTranslations("Contact");

  return (
    <section
      id="contact"
      className="flex min-h-[calc(100svh-12rem)] items-center py-16"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 w-full">
        {/* Left — info */}
        <div data-reveal className="flex flex-col gap-8 justify-center">
          <h1 className="font-display text-display-sm tracking-tight">
            {t("title1")}{" "}
            <span className="text-muted-foreground italic">
              {t("titleHighlight")}
            </span>
          </h1>

          <P size="lg" className="text-muted-foreground font-light max-w-xs">
            {t("description")}
          </P>

          <address className="not-italic flex flex-col gap-1.5">
            <span className="font-display text-h3 italic leading-tight tracking-tight">
              R. País Leme, 215 — Conj. 1713
            </span>
            <span className="text-body-md text-muted-foreground">
              Pinheiros · São Paulo, SP
            </span>
            <span className="font-mono text-label-sm text-muted-foreground/50 mt-1">
              CEP 05424-150
            </span>
          </address>

          <a
            href={`mailto:${EMAIL}`}
            className="text-body-md text-muted-foreground hover:text-foreground transition-colors duration-300 w-fit break-all"
          >
            {EMAIL}
          </a>

          <ul
            aria-label={t("elsewhere")}
            className="flex flex-col gap-0.5 overflow-hidden rounded-3xl"
          >
            {socialLinks.map(({ href, icon: Icon, label }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-4 bg-surface px-5 py-3 text-body-md transition-colors hover:bg-foreground/10"
                >
                  <Icon className="size-5" stroke={1.6} aria-hidden="true" />
                  {label}
                  <ArrowUpRight
                    className="ml-auto size-4 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Right — form */}
        <div data-reveal className="flex flex-col justify-center">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
