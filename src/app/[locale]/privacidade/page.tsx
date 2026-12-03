import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { H1 } from "@/components/ui/typography";
import { getPathname } from "@/i18n/navigation";
import { type Locale, routing } from "@/i18n/routing";

type Props = { params: Promise<{ locale: string }> };

type Section = { h: string; p: string };

const BASE_URL = "https://www.victormts.dev";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Privacy.meta" });
  const url = (l: Locale) =>
    `${BASE_URL}${getPathname({ locale: l, href: "/privacidade" })}`;

  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: url(locale as Locale),
      languages: { en: url("en"), "pt-BR": url("pt-br") },
    },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function PrivacyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Privacy");
  const sections = t.raw("sections") as Section[];

  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-10 py-32 md:py-40">
      <header className="flex flex-col gap-3">
        <H1>
          {t("title")}{" "}
          <span className="italic text-muted-foreground">
            {t("titleHighlight")}
          </span>
        </H1>
        <p className="font-mono text-label-sm text-muted-foreground/80">
          {t("updated")}
        </p>
      </header>

      {sections.map((s) => (
        <section key={s.h} className="flex flex-col gap-2">
          <h2 className="font-display text-h4 italic tracking-tight">{s.h}</h2>
          <p className="text-body-md text-muted-foreground text-pretty">
            {s.p}
          </p>
        </section>
      ))}
    </article>
  );
}
