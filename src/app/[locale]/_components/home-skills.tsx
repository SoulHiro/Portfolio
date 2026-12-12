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
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { primaryButton } from "@/lib/buttons";

// Só entra em "used" o que tem projeto por trás; o resto fica em "learning"
const used = [
  { name: "TypeScript", icon: IconBrandTypescript },
  { name: "React", icon: IconBrandReact },
  { name: "Next.js", icon: IconBrandNextjs },
  { name: "Tailwind", icon: IconBrandTailwind },
  { name: "Node.js", icon: IconBrandNodejs },
  { name: "PostgreSQL", icon: IconDatabase },
  { name: "Rust", icon: IconBrandRust },
  { name: "Docker", icon: IconBrandDocker },
  { name: "Linux", icon: IconTerminal2 },
];
const learning = [
  { name: "Python", icon: IconBrandPython },
  { name: "AWS", icon: IconBrandAws },
  { name: "Kubernetes", icon: IconSteeringWheel },
  { name: "Terraform", icon: IconBrandTerraform },
  { name: "Observability", icon: IconActivity },
];

interface Fact {
  label: string;
  value: string;
}

interface Expertise {
  title: string;
  body: string;
}

function SplitTitle({ start, end }: { start: string; end: string }) {
  return (
    <h2 className="font-display text-h1 tracking-tight">
      {start} <span className="italic text-muted-foreground">{end}</span>
    </h2>
  );
}

function StackTray({ title, items }: { title: string; items: typeof used }) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-label-md text-muted-foreground">{title}</h3>
      <ul className="flex flex-wrap gap-2">
        {items.map(({ name, icon: Icon }) => (
          <li
            key={name}
            className="group flex w-[5.5rem] flex-col items-center gap-2 rounded-2xl bg-foreground/[0.06] px-1 py-4 text-label-xs transition-colors duration-200 hover:bg-foreground/[0.12]"
          >
            <Icon
              className="size-7 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:scale-110"
              stroke={1.5}
              aria-hidden="true"
            />
            {name}
          </li>
        ))}
      </ul>
    </div>
  );
}

// Ficha em linhas à esquerda e o que eu faço, em destaque, à direita
export async function HomeAbout() {
  const t = await getTranslations("Home");
  const facts = t.raw("about.facts") as Fact[];
  const items = t.raw("expertise.items") as Expertise[];

  return (
    <section className="flex flex-col gap-8 pt-24 md:pt-32">
      <SplitTitle start={t("about.title")} end={t("about.titleHighlight")} />
      <div className="grid gap-4 lg:grid-cols-2">
        <dl className="flex flex-col gap-0.5 overflow-hidden rounded-3xl">
          {facts.map((fact) => (
            <div
              key={fact.label}
              className="flex flex-1 flex-col justify-center bg-surface px-6 py-4"
            >
              <dt className="text-label-sm text-muted-foreground">
                {fact.label}
              </dt>
              <dd className="text-body-md">{fact.value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex h-full flex-col gap-6 rounded-3xl bg-surface-strong p-6 md:p-8">
          <h3 className="font-display text-h3">
            {t("expertise.title")}{" "}
            <span className="italic text-muted-foreground">
              {t("expertise.titleHighlight")}
            </span>
          </h3>
          <ul className="flex flex-col gap-5">
            {items.map((item) => (
              <li key={item.title} className="flex flex-col gap-1">
                <h4 className="text-body-md font-medium">{item.title}</h4>
                <p className="text-body-md text-muted-foreground text-pretty">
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

export async function HomeStack() {
  const t = await getTranslations("Home.stack");

  return (
    <section className="flex flex-col gap-8 pt-20 md:pt-28">
      <SplitTitle start={t("title")} end={t("titleHighlight")} />
      <div className="flex flex-col gap-8 rounded-3xl bg-surface p-6 md:p-8">
        <StackTray title={t("used")} items={used} />
        <StackTray title={t("learning")} items={learning} />
      </div>
    </section>
  );
}

export async function HomeClosing() {
  const t = await getTranslations("Home.closing");

  return (
    <section className="mt-4 mb-16 flex flex-col items-start justify-between gap-6 rounded-3xl bg-surface-strong p-7 md:flex-row md:items-center md:p-10">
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
