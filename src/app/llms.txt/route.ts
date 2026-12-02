const BASE_URL = "https://www.victormts.dev";

const content = `# Victor M. Santos

> Software developer and product designer based in Brazil, building in public.

Victor M. Santos is a full-stack developer and product designer with experience in JavaScript/TypeScript, Python, and Go.

## About

Victor's work sits at the intersection of engineering and product thinking — with the goal of building software that fits its problem space exactly.

## Pages

- [Portfolio](${BASE_URL}): Overview, selected works, and contact form.

## Contact

Contact form at ${BASE_URL} (scroll to contact section) or via contato@victormts.dev.

## Tech Stack

Frontend: Next.js (App Router), TypeScript, React, Tailwind CSS
Backend: Node.js, Go, PostgreSQL
Tooling: Docker, Vercel, Git
Learning: Rust
`;

export async function GET() {
  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
