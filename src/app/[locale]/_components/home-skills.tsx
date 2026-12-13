import {
  IconActivity,
  IconBrandAws,
  IconBrandDocker,
  IconBrandNextjs,
  IconBrandNodejs,
  IconBrandPython,
  IconBrandReact,
  IconBrandRust,
  IconBrandTailwind,
  IconBrandTerraform,
  IconBrandTypescript,
  IconDatabase,
  IconSteeringWheel,
  IconTerminal2,
} from "@tabler/icons-react";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { primaryButton } from "@/lib/buttons";

interface Expertise {
  title: string;
  body: string;
}

interface Credit {
  role: string;
  names: string[];
}

// PostgreSQL, Kubernetes e Linux não têm marca no Tabler: usam o ícone mais próximo
const techIcons: Record<string, typeof IconDatabase> = {
  TypeScript: IconBrandTypescript,
  React: IconBrandReact,
  "Next.js": IconBrandNextjs,
  "Tailwind CSS": IconBrandTailwind,
  "Node.js": IconBrandNodejs,
  PostgreSQL: IconDatabase,
  Python: IconBrandPython,
  Rust: IconBrandRust,
  Docker: IconBrandDocker,
  Linux: IconTerminal2,
  AWS: IconBrandAws,
  Kubernetes: IconSteeringWheel,
  Terraform: IconBrandTerraform,
};

// Um desenho por área, na ordem dos textos: vitrine, engrenagens e chave
const drawings = [
  { src: "/servicos/loja.webp", w: 720, h: 669 },
  { src: "/servicos/relogio.webp", w: 720, h: 639 },
  { src: "/servicos/chave.webp", w: 720, h: 581 },
];

function SplitTitle({ start, end }: { start: string; end: string }) {
  return (
    <h2 className="font-display text-h1 tracking-tight">
      {start} <span className="italic text-muted-foreground">{end}</span>
    </h2>
  );
}

// Uma pasta de arquivo: aba, declaração, ficha de papel presa e as três áreas
export async function HomeAbout() {
  const t = await getTranslations("Home");
  const note = t.raw("about.note") as string[];
  const items = t.raw("expertise.items") as Expertise[];

  return (
    <section className="reveal flex flex-col gap-8 pt-24 md:pt-32">
      <SplitTitle start={t("about.title")} end={t("about.titleHighlight")} />

      <div>
        <p className="relative ml-8 w-fit rounded-t-2xl bg-surface-strong px-7 pt-3 pb-2 font-display text-h5 italic">
          {t("about.tab")}
        </p>
        <div className="rounded-3xl bg-surface-strong p-6 md:p-10">
          <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between md:gap-12">
            <p className="max-w-[24ch] font-display text-h1 tracking-tight text-pretty">
              {t("about.statement")}{" "}
              <span className="italic text-muted-foreground">
                {t("about.statementHighlight")}
              </span>
            </p>

            {/* Ficha de papel: clara nos dois temas */}
            <div className="relative w-fit shrink-0 rotate-2 rounded-lg bg-[#e9e2dc] px-6 pt-7 pb-6 text-[#231c1b] transition-transform duration-500 ease-out hover:rotate-0 md:-mt-16">
              <span
                aria-hidden="true"
                className="absolute -top-3 left-8 h-9 w-3.5 rounded-full border-2 border-[#8a7f7a]"
              />
              <h3 className="mb-3 font-display text-h4 italic">
                {t("about.noteTitle")}
              </h3>
              <ul className="flex flex-col font-mono text-label-sm">
                {note.map((line) => (
                  <li key={line} className="border-t border-[#231c1b]/20 py-2">
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <ul className="mt-12 grid gap-8 md:grid-cols-3 md:gap-10">
            {items.map((item, i) => (
              <li key={item.title} className="group flex flex-col gap-2">
                <Image
                  src={drawings[i].src}
                  alt=""
                  width={drawings[i].w}
                  height={drawings[i].h}
                  sizes="96px"
                  className="chalk-redraw mb-2 h-20 w-auto self-start"
                />
                <h3 className="font-display text-h4">{item.title}</h3>
                <p className="text-body-sm text-muted-foreground text-pretty">
                  {item.body}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

// As tecnologias como créditos de um filme: função à esquerda, elenco à direita
export async function HomeStack() {
  const t = await getTranslations("Home.stack");
  const credits = t.raw("credits") as Credit[];

  return (
    <section className="reveal flex flex-col gap-10 pt-24 md:pt-32">
      <SplitTitle start={t("title")} end={t("titleHighlight")} />
      <dl className="flex flex-col gap-8">
        {credits.map((credit) => (
          <div
            key={credit.role}
            className="grid gap-x-8 gap-y-1 md:grid-cols-[10rem_1fr] md:items-center"
          >
            <dt className="text-body-md text-muted-foreground">
              {credit.role}
            </dt>
            <dd>
              <ul className="flex flex-wrap gap-x-7 gap-y-3">
                {credit.names.map((name) => {
                  const Icon = techIcons[name] ?? IconActivity;
                  return (
                    <li
                      key={name}
                      className="group flex items-center gap-2.5 font-display text-h4"
                    >
                      <Icon
                        className="size-7 text-muted-foreground transition-colors duration-200 group-hover:text-foreground"
                        stroke={1.4}
                        aria-hidden="true"
                      />
                      {name}
                    </li>
                  );
                })}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export async function HomeClosing() {
  const t = await getTranslations("Home.closing");

  return (
    <section className="reveal mt-4 mb-16 flex flex-col items-start justify-between gap-6 rounded-3xl bg-surface-strong p-7 md:flex-row md:items-center md:p-10">
      <div className="flex flex-col gap-2">
        <SplitTitle start={t("title")} end={t("titleHighlight")} />
        <p className="text-body-md text-muted-foreground">{t("body")}</p>
      </div>
      <Link href="/contato" className={primaryButton}>
        {t("cta")}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </section>
  );
}
