import { ArrowUpRight, MoveLeft } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { secondaryButton } from "./styles";

interface Fact {
  label: string;
  value: string;
}

export async function CaseHeader() {
  const t = await getTranslations("CaseDoutores");
  const facts = t.raw("facts") as Fact[];

  return (
    <header className="enter flex flex-col gap-10 pt-32 pb-16 md:pt-40 md:pb-20">
      <Link
        href={{ pathname: "/", hash: "work" }}
        style={{ "--i": 0 } as React.CSSProperties}
        className="group/back inline-flex min-h-11 w-fit items-center gap-2 text-label-md text-muted-foreground transition-colors hover:text-foreground"
      >
        <MoveLeft
          className="size-3.5 transition-transform duration-200 group-hover/back:-translate-x-0.5"
          aria-hidden="true"
        />
        {t("back")}
      </Link>

      <div
        style={{ "--i": 1 } as React.CSSProperties}
        className="flex flex-col gap-5"
      >
        <p className="font-mono text-label-sm tracking-widest text-muted-foreground uppercase">
          {t("kicker")}
        </p>
        <h1 className="font-display text-display-md tracking-tight text-balance">
          {t("title")}{" "}
          <span className="italic text-muted-foreground">
            {t("titleHighlight")}
          </span>
        </h1>
        <p className="max-w-[60ch] text-body-lg font-light text-muted-foreground text-pretty">
          {t("summary")}
        </p>
      </div>

      <dl
        style={{ "--i": 2 } as React.CSSProperties}
        className="grid grid-cols-1 gap-x-8 gap-y-5 border-y border-border/60 py-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        {facts.map((fact) => (
          <div key={fact.label} className="flex flex-col gap-1">
            <dt className="font-mono text-label-xs tracking-widest text-muted-foreground/80 uppercase">
              {fact.label}
            </dt>
            <dd className="text-body-sm text-pretty">{fact.value}</dd>
          </div>
        ))}
      </dl>

      <a
        href="https://doutorespalhacos.com/"
        target="_blank"
        rel="noopener noreferrer"
        style={{ "--i": 3 } as React.CSSProperties}
        className={`${secondaryButton} self-start`}
      >
        {t("live")}
        <ArrowUpRight className="size-4" aria-hidden="true" />
      </a>

      <div
        style={{ "--i": 4 } as React.CSSProperties}
        className="relative aspect-[4/3] overflow-hidden rounded-sm md:aspect-[16/9]"
      >
        <Image
          src="/images/doutores-hero.webp"
          alt={t("compare.afterAlt")}
          fill
          priority
          sizes="(min-width: 1280px) 1200px, 100vw"
          className="object-cover"
        />
      </div>
    </header>
  );
}
