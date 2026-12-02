"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Small } from "@/components/ui/typography";
import { Link, usePathname } from "@/i18n/navigation";

function LiveClock() {
  const locale = useLocale();
  const countryCode = locale === "pt-br" ? "BR" : "US";
  const [currentTime, setCurrentTime] = useState<Date | null>(null);

  useEffect(() => {
    setCurrentTime(new Date());
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Small
      size="xs"
      className="text-muted-foreground tracking-wide"
      suppressHydrationWarning
    >
      {currentTime
        ? `${countryCode} — ${currentTime.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
        : `${countryCode} — --:--:--`}
    </Small>
  );
}

export function Navbar() {
  const t = useTranslations("Services");
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);

  // Roda de novo a cada troca de página: o Navbar fica montado no layout
  useEffect(() => {
    // Fora da home não há animação longa no topo: a barra ganha fundo assim que a página rola
    if (pathname !== "/") {
      const onScroll = () => setIsScrolled(window.scrollY > 8);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      return () => window.removeEventListener("scroll", onScroll);
    }

    const hero = document.getElementById("hero-section");
    if (!hero) {
      setIsScrolled(false);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setIsScrolled(!entry?.isIntersecting),
      { threshold: 0 },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, [pathname]);

  const headerBg = isScrolled
    ? "bg-background/50 backdrop-blur-md border-b border-border/50"
    : "";

  return (
    <header
      className={`fixed z-50 top-0 left-0 w-full transition-all duration-300 ${headerBg}`}
    >
      <div className="flex items-center justify-between px-4 py-4 lg:px-8 lg:py-6 max-w-7xl mx-auto">
        <Link href="/">
          <span className="whitespace-nowrap font-mono text-label-xs tracking-[4px] text-muted-foreground/70 uppercase">
            Victor M. Santos
          </span>
        </Link>

        <div className="flex items-center gap-4 sm:gap-6">
          <Link
            href="/servicos"
            className="-my-3 py-3 font-mono text-label-xs uppercase tracking-[3px] text-muted-foreground/80 transition-colors duration-200 hover:text-foreground"
          >
            {t("nav")}
          </Link>
          {/* No celular o relógio sai para caber o link de serviços */}
          <span className="hidden sm:inline">
            <LiveClock />
          </span>
          <LocaleSwitcher />
        </div>
      </div>
    </header>
  );
}
