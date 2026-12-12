"use client";

import {
  IconBriefcase,
  IconBriefcaseFilled,
  IconFolder,
  IconFolderFilled,
  IconHome,
  IconHomeFilled,
  IconMail,
  IconMailFilled,
} from "@tabler/icons-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Link, usePathname } from "@/i18n/navigation";

// Certificates e Studio entram aqui quando tiverem conteúdo
const items = [
  { href: "/", key: "home", icon: IconHome, active: IconHomeFilled },
  {
    href: "/projetos",
    key: "projects",
    icon: IconFolder,
    active: IconFolderFilled,
  },
  {
    href: "/servicos",
    key: "services",
    icon: IconBriefcase,
    active: IconBriefcaseFilled,
  },
  { href: "/contato", key: "contact", icon: IconMail, active: IconMailFilled },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

// Trilho estreito à esquerda no desktop; a mesma navegação vira barra inferior no celular
export function Navbar() {
  const t = useTranslations("Nav");
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <>
      <a
        href="#conteudo"
        className="sr-only z-[60] rounded-full bg-foreground px-5 py-3 text-label-md text-background focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        {t("skip")}
      </a>

      <header className="fixed inset-x-0 bottom-0 z-50 flex items-center bg-surface/95 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:inset-y-0 lg:right-auto lg:w-24 lg:flex-col lg:bg-transparent lg:px-0 lg:py-6 lg:backdrop-blur-none">
        <Link
          href="/"
          aria-label="Victor M. Santos"
          className="group press hidden lg:block"
        >
          <span className="scallop flex size-14 items-center justify-center bg-surface-strong dark:bg-[#3a2d2b]">
            <Image
              src="/hat.svg"
              alt=""
              width={591}
              height={343}
              unoptimized
              className="h-auto w-10 transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:-rotate-12"
            />
          </span>
        </Link>

        <nav aria-label={t("label")} className="flex-1 lg:mt-7 lg:flex-none">
          <ul className="flex lg:flex-col lg:gap-3">
            {items.map(({ href, key, icon, active }) => {
              const current = isActive(pathname, href);
              const Icon = current ? active : icon;
              return (
                <li key={key} className="flex-1">
                  <Link
                    href={href}
                    aria-current={current ? "page" : undefined}
                    className={`group press flex flex-col items-center gap-1 text-label-xs ${
                      current
                        ? "font-medium text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span className="relative flex h-8 w-14 items-center justify-center">
                      <span
                        aria-hidden="true"
                        className={`absolute inset-0 rounded-full bg-foreground/15 transition-[scale,opacity] duration-300 ease-out ${
                          current
                            ? "scale-x-100 opacity-100"
                            : "scale-x-50 opacity-0 group-hover:scale-x-100 group-hover:opacity-50"
                        }`}
                      />
                      <Icon
                        className="relative size-5"
                        stroke={1.6}
                        aria-hidden="true"
                      />
                    </span>
                    {t(key)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-1 flex items-center border-l border-border pl-1 lg:mt-auto lg:ml-0 lg:flex-col lg:gap-2 lg:border-0 lg:pl-0">
          <Link
            href={pathname}
            locale={locale === "en" ? "pt-br" : "en"}
            aria-label={t("language")}
            className="press flex size-11 items-center justify-center rounded-full text-label-sm font-medium text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
          >
            {locale === "en" ? "PT" : "EN"}
          </Link>
          <ThemeSwitcher label={t("theme")} />
        </div>
      </header>
    </>
  );
}
