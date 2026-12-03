import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { H2 } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import { sectionClass } from "./styles";

const items = [
  { key: "sites", image: "/servicos/loja.webp", w: 720, h: 669 },
  { key: "systems", image: "/servicos/relogio.webp", w: 720, h: 639 },
  { key: "automations", image: "/servicos/chave.webp", w: 720, h: 581 },
] as const;

export async function ServicesOffer() {
  const t = await getTranslations("Services.offer");

  return (
    <section id="servicos" className={cn(sectionClass, "md:pb-12")}>
      <H2 className="mb-12 md:mb-16">
        {t("title")}{" "}
        <span className="italic text-muted-foreground">
          {t("titleHighlight")}
        </span>
      </H2>

      <ol className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
        {items.map((item, index) => {
          const kinds = t.raw(`items.${item.key}.kinds`) as string[];
          return (
            <li
              key={item.key}
              className="group flex flex-col rounded-sm border border-border/60 bg-foreground/[0.02] p-6 transition-[transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-0.5 hover:border-foreground/25 md:p-7"
            >
              <span className="font-mono text-label-xs tracking-widest text-muted-foreground/70">
                /0{index + 1}
              </span>

              <div className="my-6 flex h-36 items-center justify-center md:h-44">
                <Image
                  src={item.image}
                  alt={t(`items.${item.key}.alt`)}
                  width={item.w}
                  height={item.h}
                  sizes="(min-width: 768px) 14rem, 12rem"
                  className="chalk-redraw h-full w-auto object-contain"
                />
              </div>

              <h3 className="font-display text-h3 italic tracking-tight">
                {t(`items.${item.key}.name`)}
              </h3>
              <p className="mt-2 text-body-sm text-muted-foreground text-pretty">
                {t(`items.${item.key}.body`)}
              </p>

              <ul className="mt-5 flex flex-col">
                {kinds.map((kind) => (
                  <li
                    key={kind}
                    className="border-t border-border/50 py-2 text-body-sm text-foreground/85"
                  >
                    {kind}
                  </li>
                ))}
              </ul>

              <p className="mt-auto flex items-baseline justify-between gap-3 border-t border-border/60 pt-5">
                <span className="font-mono text-label-xs uppercase tracking-widest text-muted-foreground/70">
                  {t("from")}
                </span>
                {/* Moeda (R$ ou US$) separada do número: o espaço inseguível fica estreito demais na serifa */}
                {(() => {
                  const [, currency = "", amount = ""] =
                    t(`items.${item.key}.price`).match(/^(\S+)\s+(.*)$/) ?? [];
                  return (
                    <span className="font-display text-h3 italic tabular-nums">
                      <span className="mr-[0.26em]">{currency}</span>
                      {amount}
                    </span>
                  );
                })()}
              </p>
            </li>
          );
        })}
      </ol>

      <p className="mt-8 max-w-2xl text-body-sm text-muted-foreground text-pretty">
        {t("note")}
      </p>
    </section>
  );
}
