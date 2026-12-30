const BASE_URL = "https://www.victormts.dev";

const content = `# Victor M. Santos

> Full-stack developer based in Brazil, working remotely.

Victor M. Santos is a full-stack developer who has built web products for clients since 2022, working mainly with Python (FastAPI), TypeScript, Next.js and PostgreSQL.

## About

He integrates LLMs into products with tool use and MCP servers, and also writes Rust.

## Pages

- [Portfolio](${BASE_URL}): Overview, featured projects and experience.
- [Projects](${BASE_URL}/en/projects): All projects and case studies.
- [Center Café](${BASE_URL}/en/projects/center-cafe): Programming community on Discord he founded, with a custom bot.
- [Services](${BASE_URL}/en/services): Websites from US$ 400, custom systems from US$ 1,200 and n8n/AI automations from US$ 250 (in Brazil: /pt-br/servicos, from R$ 1,200 / R$ 4,000 / R$ 800). Written contract, domain in the client's name, quote request form.

## Contact

Contact form at ${BASE_URL}/en/contact or via contato@victormts.dev.

## Tech Stack

Frontend: Next.js (App Router), TypeScript, React, Tailwind CSS
Backend: Python (FastAPI), Node.js, PostgreSQL, Rust
Tooling: Docker, Linux, Vercel, Git
Learning: AWS, Kubernetes, Terraform
`;

export async function GET() {
  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
