import { getTranslations } from "next-intl/server";
import { H2 } from "@/components/ui/typography";
import { caseSection } from "./styles";

interface Result {
  value: string;
  unit: string;
  label: string;
  context: string;
}

export async function CaseResults() {
  const t = await getTranslations("CaseDoutores.results");
  const items = t.raw("items") as Result[];

  return (
    <section id="resultados" className={caseSection}>
      <H2 className="mb-12 md:mb-16">
        {t("title")}{" "}
        <span className="italic text-muted-foreground">
          {t("titleHighlight")}
        </span>
      </H2>

      <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-sm border border-border/60 bg-border/60 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex flex-col gap-3 bg-background p-6 md:p-8"
          >
            {/* O número vem antes no visual, mas o leitor de tela lê o rótulo primeiro */}
            <dt className="order-2 text-body-md">{item.label}</dt>
            <dd className="order-1 font-display text-display-sm tracking-tight tabular-nums">
              {item.value}
              {item.unit && (
                <span className="ml-1 text-h4 italic text-muted-foreground">
                  {item.unit}
                </span>
              )}
            </dd>
            <dd className="order-3 text-body-sm text-muted-foreground text-pretty">
              {item.context}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
