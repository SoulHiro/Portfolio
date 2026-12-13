import { IconBrandGithub } from "@tabler/icons-react";
import { ArrowUpRight, Star } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { secondaryButton } from "@/lib/buttons";
import { getShowcaseRepos, SHOWCASE_REPOS } from "@/lib/github";

const PROFILE = "https://github.com/SoulHiro";

export async function RepoList() {
  const t = await getTranslations("Projects.repos");
  const format = await getFormatter();
  const live = await getShowcaseRepos();

  // Mais recente primeiro; sem dados da API, fica a ordem da lista
  const repos = SHOWCASE_REPOS.map((name) => ({
    name,
    data: live.get(name),
  })).sort((a, b) =>
    (b.data?.pushed_at ?? "").localeCompare(a.data?.pushed_at ?? ""),
  );

  return (
    <section className="flex flex-col gap-6 pt-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-h2 tracking-tight">
          {t("title")}{" "}
          <span className="italic text-muted-foreground">
            {t("titleHighlight")}
          </span>
        </h2>
        <a
          href={`${PROFILE}?tab=repositories`}
          target="_blank"
          rel="noopener noreferrer"
          className={secondaryButton}
        >
          <IconBrandGithub className="size-4" stroke={1.6} aria-hidden="true" />
          {t("all")}
        </a>
      </div>

      <ul className="grid gap-x-12 md:grid-cols-2">
        {repos.map(({ name, data }) => (
          <li key={name} className="reveal border-t border-border">
            <a
              href={data?.html_url ?? `${PROFILE}/${name}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex h-full flex-col gap-1.5 py-5"
            >
              <span className="flex items-center gap-3">
                <span className="font-display text-h4 underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-foreground/50">
                  {name}
                </span>
                {data && data.stargazers_count > 0 && (
                  <span className="flex items-center gap-1 text-label-md">
                    <Star
                      className="size-3.5 fill-current"
                      aria-hidden="true"
                    />
                    <span aria-hidden="true">{data.stargazers_count}</span>
                    <span className="sr-only">
                      {t("stars", { count: data.stargazers_count })}
                    </span>
                  </span>
                )}
                <ArrowUpRight
                  className="ml-auto size-4 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
                  aria-hidden="true"
                />
              </span>
              <span className="text-body-sm text-muted-foreground text-pretty">
                {t(`items.${name}`)}
              </span>
              {data && (
                <span className="mt-auto flex flex-wrap gap-x-4 pt-1 text-label-sm text-muted-foreground">
                  {data.language && (
                    <span className="text-foreground">{data.language}</span>
                  )}
                  <time dateTime={data.pushed_at}>
                    {t("updated", {
                      date: format.dateTime(new Date(data.pushed_at), {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        timeZone: "America/Sao_Paulo",
                      }),
                    })}
                  </time>
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
