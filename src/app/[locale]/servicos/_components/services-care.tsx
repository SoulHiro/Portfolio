import { Check } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { H2 } from "@/components/ui/typography";
import { sectionClass } from "./styles";

export async function ServicesCare() {
  const t = await getTranslations("Services.care");
  const items = t.raw("items") as string[];

  return (
    <section id="manutencao" className={sectionClass}>
      <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-14">
        <div className="flex flex-col gap-5 md:col-span-6">
          <H2>
            {t("title")}{" "}
            <span className="italic text-muted-foreground tabular-nums">
              {t("titleHighlight")}
            </span>
          </H2>
          <p className="max-w-sm text-body-md text-muted-foreground text-pretty">
            {t("body")}
          </p>
        </div>

        <ul className="flex flex-col self-end md:col-span-6">
          {items.map((item) => (
            <li
              key={item}
              className="flex items-center gap-4 border-b border-border/60 py-4 text-body-md first:border-t"
            >
              <Check
                className="size-4 shrink-0 text-muted-foreground"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
