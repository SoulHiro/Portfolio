import { IconBrandWhatsapp } from "@tabler/icons-react";
import { Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { H2 } from "@/components/ui/typography";
import { whatsappUrl } from "@/lib/whatsapp";
import { secondaryButton, sectionClass } from "./styles";

type Item = { q: string; a: string };

export async function ServicesFaq() {
  const t = await getTranslations("Services");
  const items = t.raw("faq.items") as Item[];
  const whatsapp = whatsappUrl(t("whatsappMessage"));

  return (
    <section id="perguntas" className={sectionClass}>
      <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-14">
        {/* No celular a coluna "some" (contents) e o cartão vai para depois das perguntas */}
        <div className="contents md:sticky md:top-32 md:col-span-5 md:flex md:flex-col md:gap-8 md:self-start">
          <H2>
            {t("faq.title")}{" "}
            <span className="italic text-muted-foreground">
              {t("faq.titleHighlight")}
            </span>
          </H2>

          <div className="order-last flex flex-col gap-3 rounded-sm border border-border/60 p-6 md:order-none">
            <p className="font-display text-h5 italic">{t("faq.stillTitle")}</p>
            <p className="text-body-sm text-muted-foreground">
              {whatsapp ? t("faq.stillBody") : t("faq.stillBodyForm")}
            </p>
            {whatsapp ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className={`${secondaryButton} mt-2 self-start`}
              >
                <IconBrandWhatsapp
                  className="size-4"
                  stroke={1.5}
                  aria-hidden="true"
                />
                {t("hero.whatsapp")}
              </a>
            ) : (
              <a
                href="#pedido"
                className={`${secondaryButton} mt-2 self-start`}
              >
                {t("hero.primary")}
              </a>
            )}
          </div>
        </div>

        <div className="md:col-span-7">
          {items.map((item) => (
            <details
              key={item.q}
              className="group border-b border-border/60 first:border-t"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-6 py-5 rounded-sm font-display text-h5 tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                {item.q}
                <Plus
                  className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-[var(--ease-out)] group-open:rotate-45"
                  aria-hidden="true"
                />
              </summary>
              <p className="max-w-prose pb-6 text-body-md text-muted-foreground text-pretty">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
