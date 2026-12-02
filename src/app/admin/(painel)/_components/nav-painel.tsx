"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const itens = [
  {
    href: "/admin",
    label: "Contatos",
    ativo: (p: string) => p === "/admin" || p.startsWith("/admin/contatos"),
  },
  {
    href: "/admin/projetos",
    label: "Projetos",
    ativo: (p: string) => p.startsWith("/admin/projetos"),
  },
  {
    href: "/admin/clientes",
    label: "Clientes",
    ativo: (p: string) => p.startsWith("/admin/clientes"),
  },
  {
    href: "/admin/financeiro",
    label: "Financeiro",
    ativo: (p: string) => p.startsWith("/admin/financeiro"),
  },
];

export function NavPainel() {
  const pathname = usePathname();

  return (
    <ul className="flex items-center gap-1 sm:gap-2">
      {itens.map((item) => {
        const ativo = item.ativo(pathname);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={ativo ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center px-2 text-label-md transition-colors",
                ativo
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
