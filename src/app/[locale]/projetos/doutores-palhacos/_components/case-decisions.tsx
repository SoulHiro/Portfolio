import { getTranslations } from "next-intl/server";
import { H2 } from "@/components/ui/typography";
import { caseSection } from "./styles";

interface Decision {
  name: string;
  body: string;
}

export async function CaseDecisions() {
  const t = await getTranslations("CaseDoutores.decisions");
  const items = t.raw("items") as Decision[];

  return (
    <section id="decisoes" className={caseSection}>
      <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-14">
        <H2 className="md:col-span-4">
          {t("title")}{" "}
          <span className="italic text-muted-foreground">
            {t("titleHighlight")}
          </span>
        </H2>

        <dl className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 md:col-span-8">
          {items.map((item) => (
            <div
              key={item.name}
              className="flex flex-col gap-2 border-t border-border/60 pt-5"
            >
              <dt className="font-mono text-label-sm tracking-wide">
                {item.name}
              </dt>
              <dd className="text-body-sm text-muted-foreground text-pretty">
                {item.body}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
