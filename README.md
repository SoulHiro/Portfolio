<div align="center">

# victormts.dev

Personal portfolio and technical showcase built with Next.js 16 App Router and full i18n support.

[![Live Site](https://img.shields.io/badge/victormts.dev-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://victormts.dev)
[![Last Commit](https://img.shields.io/github/last-commit/SoulHiro/portfolio?style=for-the-badge&color=111111&labelColor=111111&logo=github&logoColor=white)](https://github.com/SoulHiro/portfolio/commits/main)

[![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com)

<br />

<img src="public/og.webp" alt="victormts.dev preview" width="100%" />

</div>

---

## About

This is the source code for [victormts.dev](https://victormts.dev), the personal portfolio of Victor M. Santos. It serves a dual purpose: presenting selected projects and contact information to clients and recruiters, while demonstrating Next.js App Router patterns in a real production context — i18n with `next-intl`, React Server Components, and a design system built on Tailwind v4 OKLCH tokens.

The site is fully bilingual (English and Brazilian Portuguese), statically generated, and deployed on Vercel. Projects are curated directly in code (`src/components/home-projects.tsx`), with no CMS.

---

## Features

- 🌍 **Internationalisation** — `next-intl` v4 with `en` and `pt-BR` locales, `hreflang` on all pages
- ⚡ **Performance** — Static generation, React Compiler enabled, Vercel Analytics
- 🎨 **Design system** — Monochromatic OKLCH palette, fluid `clamp()` type scale, Instrument Serif + Outfit + JetBrains Mono, dark/light mode via `next-themes`
- 🔍 **SEO** — JSON-LD structured data, OG/Twitter cards, dynamic sitemap, `/llms.txt` for AI crawlers
- 📬 **Contact form** — Resend notifications, Zod v4 validation, Vercel BotID, honeypot field and best-effort rate limiting (3 req/hour per IP)
- 🥚 **Easter eggs** — Konami code, `/void` interactive terminal, console art, logo click sequence

---

## Tech Stack

| Technology | Version | Role |
|---|---|---|
| [Next.js](https://nextjs.org) | 16 | Framework — App Router, SSG, API routes |
| [React](https://react.dev) | 19 | UI library, React Compiler enabled |
| [TypeScript](https://www.typescriptlang.org) | 5 | Type safety across client and server |
| [Tailwind CSS](https://tailwindcss.com) | v4 | Utility-first CSS with OKLCH design tokens |
| [next-intl](https://next-intl.dev) | v4 | i18n — routing, translations, locale detection |
| [motion](https://motion.dev) | v12 | Animations (Framer Motion v12) |
| [Resend](https://resend.com) | — | Transactional email delivery |
| [React Email](https://react.email) | — | Email templates as React components |
| [Zod](https://zod.dev) | v4 | Schema validation for forms and API routes |
| [Radix UI](https://radix-ui.com) | — | Accessible UI primitives |
| [nuqs](https://nuqs.47ng.com) | — | Type-safe URL state management |
| [Biome](https://biomejs.dev) | v2 | Linting and formatting (replaces ESLint + Prettier) |
| [pnpm](https://pnpm.io) | — | Package manager |
| [Vercel](https://vercel.com) | — | Hosting, edge network, analytics |

---

## Project Structure

```
src/
├── app/
│   ├── [locale]/               # All user-facing routes (en / pt-br)
│   │   ├── page.tsx            # Home
│   │   └── void/               # Easter egg — interactive terminal
│   ├── api/
│   │   └── contact/route.ts    # Contact form — Resend integration + rate limiting
│   └── llms.txt/route.ts       # Plain-text description served to AI crawlers
│
├── components/
│   ├── home-projects.tsx       # Curated project showcase (edited in code)
│   ├── easter-eggs/            # Console, Konami, logo click, glitch-404
│   └── ui/                     # shadcn/ui primitives
│
├── emails/                     # React Email templates (notification + confirmation)
├── i18n/                       # next-intl routing, request config, typed navigation
├── lib/
│   └── schemas/                # Zod schemas (contact form)
└── proxy.ts                    # next-intl middleware — handles i18n routing
```

---


## Environment Variables

| Variable | Scope | Description |
|---|---|---|
| `RESEND_API_KEY` | Server only | API key for contact form email delivery |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical base URL, e.g. `https://victormts.dev` |

---

<div align="center">
<sub>© 2026 Victor M. Santos — All rights reserved. This repository is public for viewing purposes only. Cloning, forking, or reusing the code without explicit permission is not allowed.</sub>
</div>
