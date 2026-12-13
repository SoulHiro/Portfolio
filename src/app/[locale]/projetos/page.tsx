import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { primaryButton, secondaryButton } from "@/lib/buttons";
import { pageMetadata } from "@/lib/page-metadata";
import { RepoList } from "./_components/repo-list";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Projects.meta" });
  return pageMetadata({
    href: "/projetos",
    locale,
    title: t("title"),
    description: t("description"),
  });
}

const others = [
  {
    key: "ambar",
    name: "Âmbar",
    tech: "Next.js, Drizzle, PostgreSQL",
    live: "https://ambar-ecommerce.vercel.app/",
    code: "https://github.com/SoulHiro/AmbarCommerce",
  },
  {
    key: "edtech",
    name: "EdTech",
    tech: "HTML, CSS, JavaScript",
    live: "https://soulhiro.github.io/EdTech-Frontend/",
    code: "https://github.com/SoulHiro/EdTech-Frontend",
  },
  {
    key: "campomind",
    name: "CampoMind",
    tech: "Next.js, Drizzle, Better Auth",
    live: "https://campo-mind.vercel.app/",
    code: null,
  },
] as const;

const panel =
  "grid scroll-mt-24 overflow-hidden rounded-3xl bg-surface md:grid-cols-2";

export default async function ProjectsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Projects");
  const points = t.raw("diniz.points") as string[];

  return (
    <div className="flex flex-col gap-6 pt-8 pb-16 lg:pt-12">
      <h1 className="mb-4 font-display text-display-sm tracking-tight">
        {t("title")}{" "}
        <span className="italic text-muted-foreground">
          {t("titleHighlight")}
        </span>
      </h1>

      <article id="diniz" className={`${panel} bg-surface-strong`}>
        <div className="relative min-h-64">
          <Image
            src="/projetos/capas/diniz.webp"
            alt={t("diniz.alt")}
            fill
            priority
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col gap-4 p-6 md:p-8">
          <h2 className="font-display text-h2 tracking-tight">Diniz Gourmet</h2>
          <p className="text-body-md text-pretty">{t("diniz.summary")}</p>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-body-sm text-muted-foreground">
            {points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <p className="text-label-md">
            Next.js, Express, Socket.io, PostgreSQL, Drizzle
          </p>
          <div className="mt-auto flex flex-wrap gap-3 pt-4">
            <a
              href="https://github.com/SoulHiro/DinizGourmet"
              target="_blank"
              rel="noopener noreferrer"
              className={primaryButton}
            >
              {t("code")}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
            <a
              href="https://dinizgourmet.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryButton}
            >
              {t("live")}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </article>

      <article className={panel}>
        <div className="relative min-h-64 md:order-2">
          <Image
            src="/projetos/capas/doutores.webp"
            alt={t("doutores.alt")}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col gap-4 p-6 md:p-8">
          <h2 className="font-display text-h2 tracking-tight">
            Doutores Palhaços
          </h2>
          <p className="text-body-md text-pretty">{t("doutores.summary")}</p>
          <p className="text-label-md">Next.js, TypeScript, GSAP, Resend</p>
          <div className="mt-auto flex flex-wrap gap-3 pt-4">
            <Link href="/projetos/doutores-palhacos" className={primaryButton}>
              {t("caseStudy")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <a
              href="https://doutorespalhacos.com/"
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryButton}
            >
              {t("live")}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </article>

      <article className={panel}>
        <div className="relative min-h-64">
          <Image
            src="/projetos/capas/center-cafe.webp"
            alt={t("centercafe.alt")}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col gap-4 p-6 md:p-8">
          <h2 className="font-display text-h2 tracking-tight">Center Café</h2>
          <p className="text-body-md text-pretty">{t("centercafe.summary")}</p>
          <p className="text-label-md">
            TypeScript, discord.js, PostgreSQL, Claude
          </p>
          <div className="mt-auto flex flex-wrap gap-3 pt-4">
            <Link href="/projetos/center-cafe" className={primaryButton}>
              {t("centercafe.open")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>

      <h2 className="pt-10 font-display text-h2 tracking-tight">
        {t("others")}
      </h2>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {others.map((project) => (
          <li
            key={project.key}
            className="flex flex-col gap-3 rounded-3xl bg-surface p-3"
          >
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl">
              <Image
                src={`/projetos/capas/${project.key}.webp`}
                alt={t(`${project.key}.alt`)}
                fill
                sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"
                className="object-cover object-top"
              />
            </div>
            <h3 className="px-3 pt-2 font-display text-h4">{project.name}</h3>
            <p className="px-3 text-body-sm text-muted-foreground">
              {t(`${project.key}.summary`)}
            </p>
            <p className="px-3 text-label-md">{project.tech}</p>
            <div className="mt-auto flex flex-wrap gap-3 px-3 pt-2 pb-3">
              <a
                href={project.live}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${t("live")}: ${project.name}`}
                className={secondaryButton}
              >
                {t("live")}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
              {project.code && (
                <a
                  href={project.code}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${t("code")}: ${project.name}`}
                  className={secondaryButton}
                >
                  {t("code")}
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>

      <RepoList />
    </div>
  );
}
