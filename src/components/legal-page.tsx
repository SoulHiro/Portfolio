import { getTranslations } from "next-intl/server";
import { H1 } from "@/components/ui/typography";

interface LegalSection {
  h: string;
  p: string;
}

interface LegalPageProps {
  namespace: "Privacy" | "Terms";
}

// Privacidade e termos de uso têm o mesmo formato: título, data e seções curtas
export async function LegalPage({ namespace }: LegalPageProps) {
  const t = await getTranslations(namespace);
  const sections = t.raw("sections") as LegalSection[];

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
