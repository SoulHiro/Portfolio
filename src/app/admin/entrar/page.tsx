import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, isAdminEmail } from "@/lib/auth";
import { EntrarGithub } from "./_components/entrar-github";

type Props = { searchParams: Promise<{ error?: string }> };

export const metadata = { title: "Entrar" };

export default async function EntrarPage({ searchParams }: Props) {
  // Já logado: vai direto para o painel
  const session = await auth.api.getSession({ headers: await headers() });
  if (session && isAdminEmail(session.user.email)) redirect("/admin");

  const { error } = await searchParams;

  return (
    <main className="flex min-h-svh items-center justify-center px-4">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-label-xs tracking-widest text-muted-foreground uppercase">
            victormts.dev
          </p>
          <h1 className="font-display text-h2 tracking-tight">
            Painel{" "}
            <span className="italic text-muted-foreground">de contatos.</span>
          </h1>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-sm border border-destructive/40 bg-destructive/10 px-4 py-3 text-body-sm"
          >
            Essa conta do GitHub não tem acesso ao painel.
          </p>
        ) : null}

        <EntrarGithub />
      </div>
    </main>
  );
}
