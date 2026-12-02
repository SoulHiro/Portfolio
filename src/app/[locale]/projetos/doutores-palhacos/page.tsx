import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { type Locale, routing } from "@/i18n/routing";
import { CaseCompare } from "./_components/case-compare";
import { CaseDecisions } from "./_components/case-decisions";
import { CaseHeader } from "./_components/case-header";
import { CaseNext } from "./_components/case-next";
import { CaseProblem } from "./_components/case-problem";
import { CaseProcess } from "./_components/case-process";
import { CaseResults } from "./_components/case-results";

type Props = { params: Promise<{ locale: string }> };

const BASE_URL = "https://www.victormts.dev";

function urlFor(locale: Locale) {
  return `${BASE_URL}${getPathname({ locale, href: "/projetos/doutores-palhacos" })}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "CaseDoutores.meta" });

  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: urlFor(locale as Locale),
      languages: {
        en: urlFor("en"),
        "pt-BR": urlFor("pt-br"),
        "x-default": urlFor("en"),
      },
    },
    openGraph: {
      title: t("title"),
      description: t("description"),
      url: urlFor(locale as Locale),
      images: [
        { url: "/images/doutores-hero.webp", width: 1600, height: 1200 },
      ],
    },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function CaseDoutoresPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <article>
      <CaseHeader />
      <CaseProblem />
      <CaseCompare />
      <CaseProcess />
      <CaseDecisions />
      <CaseResults />
      <CaseNext />
    </article>
  );
}
