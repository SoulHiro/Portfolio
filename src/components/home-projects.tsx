import { ArrowUpRight, GitBranch, MoveRight } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

type Project = {
  name: string;
  description: string;
  technologies: string[];
  liveUrl: string | null;
  githubRepo: string | null;
  image: string;
  imageAlt: string;
  caseStudy?: boolean;
  status?: string;
};

function ProjectCard({
  project,
  caseStudyLabel,
  liveLabel,
  className = "",
  priority = false,
  compact = false,
  imageSize = "(max-width: 1024px) 100vw, 50vw",
  ...rest
}: {
  project: Project;
  caseStudyLabel: string;
  liveLabel: string;
  className?: string;
  priority?: boolean;
  compact?: boolean;
  imageSize?: string;
  [key: string]: unknown;
}) {
  const githubUrl = project.githubRepo
    ? `https://github.com/${project.githubRepo}`
    : null;

  return (
    <div className={`group relative overflow-hidden ${className}`} {...rest}>
      <Image
        src={project.image}
        alt={project.imageAlt}
        fill
        quality={90}
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        priority={priority}
        sizes={imageSize}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/5" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.68' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
          opacity: 0.22,
          mixBlendMode: "screen",
        }}
        aria-hidden="true"
      />

      <div className="absolute top-4 right-4 flex items-center gap-2">
        {project.status && (
          <span className="font-mono text-label-xs text-white/80 tracking-widest uppercase bg-black/50 backdrop-blur-sm px-2.5 py-1 border border-white/15 rounded-sm">
            {project.status}
          </span>
        )}
        {project.caseStudy && (
          <span className="font-mono text-label-xs text-white/85 tracking-widest uppercase bg-black/50 backdrop-blur-sm px-2.5 py-1 border border-white/15 rounded-sm">
            {caseStudyLabel}
          </span>
        )}
      </div>

      <div
        className={`absolute inset-x-0 bottom-0 flex flex-col gap-3 ${compact ? "p-5" : "p-6 md:p-8"}`}
      >
        <div>
          <h3
            className={`font-display text-white leading-tight ${compact ? "text-h4" : "text-h3"}`}
          >
            <em>{project.name}</em>
          </h3>
          {project.description && (
            <p
              className={`text-white/65 leading-relaxed mt-1 ${compact ? "text-label-sm" : "text-body-sm mt-1.5 max-w-sm"}`}
            >
              {project.description}
            </p>
          )}
        </div>
        <p className="font-mono text-label-xs text-white/65 tracking-wide">
          {project.technologies.join("  ·  ")}
        </p>
        <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
          {project.caseStudy && (
            <Link
              href="/projetos/doutores-palhacos"
              className="inline-flex items-center gap-1.5 text-label-sm font-medium press min-h-11 rounded-sm text-black bg-white border border-white px-3.5 py-1.5 hover:bg-white/85"
            >
              {caseStudyLabel}
              <MoveRight className="size-3.5" aria-hidden="true" />
            </Link>
          )}
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-label-sm font-medium press min-h-11 rounded-sm text-white border border-white/30 px-3.5 py-1.5 hover:bg-white hover:text-black"
            >
              {project.caseStudy ? liveLabel : project.name}
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          )}
          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-label-sm press min-h-11 rounded-sm text-white/75 border border-white/20 px-3.5 py-1.5 hover:text-white hover:border-white/40"
            >
              <GitBranch className="size-3.5" />
              GitHub
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export async function HomeProjects() {
  const t = await getTranslations("HomeProjects");

  const ambar: Project = {
    name: "Âmbar Ecommerce",
    description: t("ambar.description"),
    technologies: ["Next.js", "TypeScript", "Drizzle ORM", "PostgreSQL"],
    liveUrl: "https://ambar-ecommerce.vercel.app/",
    githubRepo: "SoulHiro/AmbarCommerce",
    image: "/images/ambar-banner.webp",
    imageAlt: t("ambar.imageAlt"),
  };

  const campomind: Project = {
    name: "CampoMind",
    description: t("campomind.description"),
    technologies: [
      "Next.js 16",
      "React 19",
      "Drizzle ORM",
      "Neon",
      "Better Auth",
    ],
    liveUrl: "https://campo-mind.vercel.app/",
    // Repositório privado: sem botão de GitHub para não levar o visitante a um 404
    githubRepo: null,
    image: "/images/campomind-banner.webp",
    imageAlt: t("campomind.imageAlt"),
    // Projeto de estudo: a etiqueta deixa claro que não é produto comercial
    status: t("campomind.status"),
  };

  const doutores: Project = {
    name: "Doutores Palhaços",
    description: t("doutores.description"),
    technologies: ["Next.js", "TypeScript", "GSAP", "Resend"],
    liveUrl: "https://doutorespalhacos.com/",
    githubRepo: null,
    image: "/images/doutores-hero.webp",
    imageAlt: t("doutores.imageAlt"),
    caseStudy: true,
  };

  return (
    <section id="work" className="py-16 md:py-24">
      <div
        data-hp-header=""
        className="flex flex-col items-center mb-12 relative"
      >
        <Image
          src="/hat.svg"
          width={591}
          height={343}
          unoptimized
          alt=""
          aria-hidden="true"
          data-hp-hat=""
          className="w-10 h-auto left-[calc(50%+1.25rem)] mb-2 absolute"
          style={{ top: "0.5rem", rotate: "20deg" }}
        />
        <Image
          src="/cat.svg"
          width={512}
          height={268}
          unoptimized
          alt=""
          aria-hidden="true"
          data-hp-cat=""
          className="w-[7.5rem] h-[7.5rem]"
        />
        <h2
          data-hp-title=""
          className="font-display text-display-md tracking-tight leading-tight text-center"
        >
          {t("title")}{" "}
          <span className="italic text-muted-foreground">
            {t("titleHighlight")}
          </span>
        </h2>
      </div>

      <div
        data-hp-grid=""
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
      >
        <ProjectCard
          project={ambar}
          caseStudyLabel={t("caseStudy")}
          liveLabel={t("live")}
          className="aspect-square"
          compact
          priority
          imageSize="(max-width: 640px) 100vw, 33vw"
          data-hp-card=""
        />
        <ProjectCard
          project={campomind}
          caseStudyLabel={t("caseStudy")}
          liveLabel={t("live")}
          className="aspect-square"
          compact
          imageSize="(max-width: 640px) 100vw, 33vw"
          data-hp-card=""
        />
        <ProjectCard
          project={doutores}
          caseStudyLabel={t("caseStudy")}
          liveLabel={t("live")}
          className="aspect-square sm:col-span-2 sm:aspect-[2/1] lg:col-span-1 lg:aspect-square"
          compact
          imageSize="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 33vw"
          data-hp-card=""
        />
      </div>
    </section>
  );
}
