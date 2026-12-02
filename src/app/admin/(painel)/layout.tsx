import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Sair } from "./_components/sair";

// Tudo dentro de (painel) exige login; a tela /admin/entrar fica de fora
export default async function PainelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdmin();

  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <nav aria-label="Painel" className="flex items-center gap-6">
            <Link
              href="/admin"
              className="font-display text-h5 italic tracking-tight"
            >
              Painel
            </Link>
            <Link
              href="/admin/contatos/novo"
              className="text-label-md text-muted-foreground transition-colors hover:text-foreground"
            >
              Novo contato
            </Link>
          </nav>
          <div className="flex items-center gap-4">
            <span className="hidden font-mono text-label-xs text-muted-foreground sm:inline">
              {session.user.email}
            </span>
            <Sair />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 md:px-6 md:py-10">
        {children}
      </main>
    </div>
  );
}
