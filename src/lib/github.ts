import "server-only";
import { z } from "zod";

const repoSchema = z.object({
  name: z.string(),
  html_url: z.url(),
  stargazers_count: z.number(),
  pushed_at: z.string(),
  language: z.string().nullable(),
  private: z.boolean(),
});

export type GithubRepo = z.infer<typeof repoSchema>;

// Só entra o que vale mostrar. Antes de somar um repositório, confira se não há senha ou dado de cliente nele
export const SHOWCASE_REPOS = [
  "DinizGourmet",
  "AmbarCommerce",
  "doutor-agenda",
  "rastreador-vagas",
  "Portfolio",
  "EdTech-Frontend",
  "LedgixAI",
  "CenterCafe-Discord",
] as const;

export type ShowcaseRepo = (typeof SHOWCASE_REPOS)[number];

// Estrelas e datas vêm do GitHub, renovadas uma vez por dia. Se a API falhar, a página segue sem elas
export async function getShowcaseRepos(): Promise<Map<string, GithubRepo>> {
  try {
    const res = await fetch(
      "https://api.github.com/users/SoulHiro/repos?per_page=100&type=owner",
      {
        headers: { Accept: "application/vnd.github+json" },
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!res.ok) throw new Error(`GitHub respondeu ${res.status}`);

    const repos = z.array(repoSchema).parse(await res.json());
    return new Map(
      repos.filter((repo) => !repo.private).map((repo) => [repo.name, repo]),
    );
  } catch (error) {
    console.error("Falha ao buscar repositórios do GitHub", error);
    return new Map();
  }
}
