import { IconBrandWhatsapp } from "@tabler/icons-react";
import { getTranslations } from "next-intl/server";
import { H2 } from "@/components/ui/typography";
import { whatsappUrl } from "@/lib/whatsapp";
import { PedidoForm } from "./pedido-form";
import { secondaryButton } from "./styles";

export async function ServicesOrder() {
  const t = await getTranslations("Services");
  const whatsapp = whatsappUrl(t("whatsappMessage"));

  return (
    <section
      id="pedido"
      className="grid min-h-svh scroll-mt-24 grid-cols-1 content-center items-start gap-12 py-24 md:grid-cols-12 md:gap-14 md:py-32"
    >
      <div className="flex flex-col gap-6 md:sticky md:top-32 md:col-span-5 md:self-start">
        <H2>
          {t("order.title")}{" "}
          <span className="italic text-muted-foreground">
            {t("order.titleHighlight")}
          </span>
        </H2>
        <p className="max-w-sm text-body-md text-muted-foreground">
          {t("order.subtitle")}
        </p>

        <div className="mt-2 flex flex-col gap-4">
          <p className="font-display text-h5 italic">{t("order.next.title")}</p>
          <ol className="flex flex-col">
            {(t.raw("order.next.items") as string[]).map((item, i) => (
              <li
                key={item}
                className="flex gap-4 border-t border-border/60 py-3 text-body-sm text-muted-foreground last:border-b"
              >
                <span className="font-mono text-label-xs text-muted-foreground/70 tabular-nums">
                  0{i + 1}
                </span>
                {item}
              </li>
            ))}
          </ol>
        </div>

        {whatsapp && (
          <div className="mt-4 flex flex-col gap-3 rounded-sm border border-border/60 p-6">
            <p className="font-display text-h5 italic">
              {t("order.asideTitle")}
            </p>
            <p className="text-body-sm text-muted-foreground">
              {t("order.asideBody")}
            </p>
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
          </div>
        )}
      </div>

      <div className="md:col-span-7">
        <PedidoForm />
      </div>
    </section>
  );
}
