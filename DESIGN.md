---
name: Victor M. Santos — Portfolio
description: Monochrome editorial portfolio, near-black by default, carried by serif italics and chalk-on-brown hand drawings.
colors:
  ink-black: "oklch(0.1 0 0)"
  chalk-white: "oklch(0.97 0 0)"
  ash-grey: "oklch(0.708 0 0)"
  slate-raise: "oklch(0.269 0 0)"
  coal-card: "oklch(0.205 0 0)"
  hairline-dark: "oklch(1 0 0 / 10%)"
  field-line-dark: "oklch(1 0 0 / 15%)"
  ring-dark: "oklch(0.556 0 0)"
  ember-error-dark: "oklch(0.704 0.191 22.216)"
  paper-white: "oklch(0.975 0 0)"
  print-black: "oklch(0.12 0 0)"
  pencil-grey: "oklch(0.556 0 0)"
  mist-raise: "oklch(0.97 0 0)"
  hairline-light: "oklch(0.922 0 0)"
  ring-light: "oklch(0.708 0 0)"
  ember-error-light: "oklch(0.577 0.245 27.325)"
  sketch-brown: "#231C1B"
  chalk-cream: "#EADDDD"
typography:
  display-hero:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(4.5rem, 2.25rem + 6.75vw, 10rem)"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "-0.025em"
  display:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(2.5rem, 1.25rem + 3.75vw, 5rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(2.25rem, 1.13rem + 3.38vw, 4.5rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(1.5rem, 1.13rem + 1.13vw, 2.25rem)"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title-sm:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(1.125rem, 1rem + 0.38vw, 1.375rem)"
    fontWeight: 400
    lineHeight: 1.3
  body-lg:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "clamp(1.125rem, 1.06rem + 0.19vw, 1.25rem)"
    fontWeight: 300
    lineHeight: 1.6
  body:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "clamp(1rem, 0.97rem + 0.09vw, 1.0625rem)"
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "clamp(0.875rem, 0.84rem + 0.09vw, 0.9375rem)"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "clamp(0.8125rem, 0.78rem + 0.09vw, 0.875rem)"
    fontWeight: 500
    lineHeight: 1.3
  label-mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "clamp(0.6875rem, 0.66rem + 0.09vw, 0.75rem)"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "0.1em"
rounded:
  sm: "0.375rem"
  base: "0.625rem"
  full: "9999px"
spacing:
  gutter-sm: "1.5rem"
  gutter-md: "3rem"
  gutter-lg: "6rem"
  section-y: "6rem"
  section-y-md: "8rem"
  container: "80rem"
components:
  button-primary:
    backgroundColor: "{colors.chalk-white}"
    textColor: "{colors.ink-black}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "12px 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "oklch(0.97 0 0 / 85%)"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ash-grey}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "12px 20px"
    height: "44px"
  button-secondary-hover:
    textColor: "{colors.chalk-white}"
  input-underline:
    backgroundColor: "transparent"
    textColor: "{colors.chalk-white}"
    typography: "{typography.body}"
    rounded: "0"
    padding: "12px 0"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.ash-grey}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.chalk-white}"
    textColor: "{colors.ink-black}"
  panel:
    backgroundColor: "oklch(0.97 0 0 / 2%)"
    rounded: "{rounded.sm}"
    padding: "28px"
---

# Design System: Victor M. Santos — Portfolio

## Overview

**Creative North Star: "The Tailor's Chalkboard"**

A near-black page with a fine film grain, where almost everything is typography. Big Instrument Serif headlines split in two: a plain first half and an italic, greyed second half that lands like a spoken aside. Around them, small hand-drawn objects (hat, monocle, moustache, tie, pawn, palette, and on /servicos a shopfront, pocket watch and wind-up key) are sketched in creamy chalk over dark brown fills, the only warmth in an otherwise colourless system.

Density is low. Sections claim a full screen and are separated by space and 1px hairlines, not by boxes or shadows. Mono numerals (`/01`, `01`, CEP lines, coordinates) act as the measuring marks of the page. Dark is the default theme; light exists and is fully tokenized, but the system is composed for dark.

**Key Characteristics:**
- Achromatic OKLCH palette (chroma 0); the only chromatic token is the error red.
- Instrument Serif for every heading and every big number; Outfit for reading; JetBrains Mono for indices and facts.
- Split headline: roman first half, italic `muted-foreground` second half.
- 1px hairlines at partial opacity instead of cards with shadows.
- Chalk-on-brown hand drawings as the illustration voice, never icons-as-decoration.
- A global 6% fractal-noise grain over everything.

## Colors

A strictly monochrome ramp with one functional red, inverted between themes; the default theme is dark (`defaultTheme="dark"`).

### Primary
- **Chalk White** (chalk-white): foreground text in dark mode, the fill of the primary button, the selected chip, the step-progress fill, and the `::selection` background. It is the only "accent" the site has.

### Neutral
- **Ink Black** (ink-black): dark-mode page background, sitting under the grain overlay.
- **Ash Grey** (ash-grey): `muted-foreground` in dark mode. Carries the italic half of every headline, secondary copy, labels and outline-button text; further dimmed with `/70`, `/50`, `/40` alpha for mono indices and meta lines.
- **Slate Raise** (slate-raise) and **Coal Card** (coal-card): `muted` / `secondary` / `card` surfaces; rare on the built pages, which prefer the page background plus a 2% foreground wash (`foreground/[0.02]`).
- **Hairline Dark** (hairline-dark) and **Field Line Dark** (field-line-dark): `border` and `input`. Borders are usually drawn at `/50`–`/60` on top of this.
- **Light theme set**: Paper White background, Print Black foreground, Pencil Grey muted text, Mist Raise surfaces, Hairline Light borders. Same roles, inverted.

### Tertiary (illustration only)
- **Sketch Brown** (sketch-brown) and **Chalk Cream** (chalk-cream): the drawing palette. Fills in dark browns (`#231C1B`, `#2A2221`, `#342927`, and on the hat/tie/moustache an oxblood family `#3A1D1C`, `#482320`, `#652C27`), strokes and hatching in pinkish creams (`#EADDDD`, `#DEC2C1`, `#E7E1E1`). These never become UI colors.

### Named Rules
**The No-Hue Rule.** UI tokens have zero chroma. Color enters only through photographs, the chalk drawings, and the destructive red for errors.

**The Muted Second Half Rule.** In a two-part headline, the second half is italic and `muted-foreground`; emphasis comes from the change of voice, not from color or weight.

## Typography

**Display Font:** Instrument Serif (400, roman and italic)
**Body Font:** Outfit (300–700)
**Label/Mono Font:** JetBrains Mono (400)
**Korean:** Noto Sans KR (400/500/700), loaded for localized easter eggs.

**Character:** A single-weight editorial serif against a geometric sans: the serif speaks, the sans explains, the mono measures.

### Hierarchy
All sizes are fluid `clamp()` tokens defined in `@theme` (`--text-*`), each with its own line-height.
- **Display Hero** (`display-xl`, up to 10rem, 0.95): the hero name lockup only.
- **Display** (`display-md`, 2.5–5rem, 1): page-level titles (/servicos H1, "work" section title).
- **Headline** (`display-sm`, 2.25–4.5rem, 1): the default `H2` for every section, always in the split pattern.
- **Title** (`h3`, 1.5–2.25rem; `h4`; `h5`): panel names, step names, address line, FAQ questions, card asides. Mostly italic.
- **Big figures**: prices and `stat` values in Instrument Serif italic with `tabular-nums`.
- **Body** (`body-lg` 300 weight for leads; `body-md` 1.6 line-height; `body-sm` for panel copy). Leads cap at 36–38ch, panel copy at ~28ch, prose at `max-w-prose`.
- **Label** (`label-md` 500 for buttons/chips, `label-sm` for form labels).
- **Mono label** (`label-xs`, `tracking-widest`, often uppercase, `muted-foreground/70`): indices `/01`, step numbers, "a partir de", factual lines, nav links.

### Named Rules
**The Serif Speaks Rule.** Every heading and every large number is Instrument Serif at weight 400; weight never substitutes for size or italics.

**The Mono Measures Rule.** JetBrains Mono is reserved for numbers, indices and short facts, never for sentences of body copy.

## Layout

Content lives in a centered container (`max-w-7xl`, 80rem) with gutters of 1.5rem / 3rem / 6rem at mobile / md / lg. Sections take a full viewport (`min-h-svh`) with `py-24 md:py-32` and `scroll-mt-24` for the fixed nav; the home uses `py-16 md:py-24/32`. Two-column sections use a 12-column grid split 5/7 or 6/6, with the left column sticky at `top-32` on desktop. Panels sit in a 3-column grid with 1–1.25rem gaps; project cards in a 1/2/3 grid with 0.75rem gaps. Below `md` everything stacks to one column; decorative drawings hide below `lg`.

## Elevation & Depth

Flat. No `box-shadow` is used on the built surfaces. Depth comes from three things: the fixed grain overlay (`body::after`, opacity 0.06, z-index 9998), tonal alpha washes (`foreground/[0.02]` behind panels), and hairlines. Photographs get a bottom-up black gradient scrim for legible white type.

### Named Rules
**The Hairline-Not-Shadow Rule.** Separation is a 1px `border` at `/50`–`/60` opacity, or a `border-t`/`border-b` rule between list rows. Hover raises a panel by 2px and strengthens its border to `foreground/25`; it never adds a shadow.

## Shapes

Barely rounded. The working radius is `rounded-sm` (0.375rem, i.e. `--radius` × 0.6) on buttons, chips, panels, asides and the case photo. The shadcn base `--radius` (0.625rem) exists but the built pages do not reach for it. Full circles appear only as the 15px step markers on the process line. Form fields have no box at all: only a bottom rule.

## Components

### Buttons
Two buttons, always paired: one solid, one outline, each with an arrow or brand icon.
- **Shape:** gently squared (`rounded-sm`), min height 44px, `px-5 py-3`, `gap-2.5`, `label-md` weight 500.
- **Primary:** solid `foreground` fill with `background` text and a trailing `MoveRight` arrow. Hover drops the fill to 85%.
- **Secondary:** transparent, 1px `border`, `muted-foreground` text; hover turns border and text to `foreground`.
- **Press:** the `.press` utility scales to 0.97 on `:active` (160ms `--ease-out`) and transitions colors over 200ms.
- **Text link:** underlined `label-md` with `underline-offset-4`, decoration from `border` to `foreground` on hover, arrow nudging 2px right.

### Chips
- **Style:** pill-like choice labels (actually `rounded-sm`), 1px `border`, `muted-foreground` text, min height 44px, `px-4`; the native radio/checkbox is visually hidden but keyboard reachable.
- **State:** hover `border-foreground/50`; checked inverts to a `foreground` fill with `background` text; keyboard focus shows a 2px `ring`.

### Cards / Containers
- **Service panel:** `rounded-sm`, `border-border/60`, `foreground/[0.02]` wash, `p-6 md:p-7`. Mono index on top, chalk drawing centered, italic serif name, body-sm copy, hairline-ruled list, price row pinned to the bottom with a `border-t`.
- **Aside card:** same border and radius, `p-6`, italic `h5` title, body-sm copy, secondary button.
- **Project card:** full-bleed photo, square corners, black gradient scrim, white serif title, mono status tags in `border-white/10–15` boxes with backdrop blur.

### Inputs / Fields
- **Style:** underline only: no background, no radius, `border-b border-border`, `py-3`, `body-md`, placeholder at `muted-foreground/50`.
- **Focus:** the underline turns `foreground` over 300ms; caret is `foreground`.
- **Error:** underline turns `destructive` via `aria-invalid`; message in `body-xs` destructive below. Hints in `body-xs muted-foreground/70`.
- **Label:** `label-sm` in `muted-foreground` above the field.

### Navigation
Fixed top bar, `max-w-7xl`, transparent at the top; once scrolled it gains `background/50`, `backdrop-blur-md` and a `border-border/50` bottom hairline. Wordmark in mono `label-xs` uppercase with 4px tracking; links in mono `label-xs` uppercase, 3px tracking, `muted-foreground/80` to `foreground` on hover over 200ms.

### Chalk Drawings (signature)
Hand-drawn objects in creamy chalk strokes and hatching over flat dark-brown fills, transparent background. Home uses traced SVGs (hat, monocle, moustache, tie, pawn, palette, cat); /servicos uses matching WebP rasters (shopfront, pocket watch, wind-up key) and a chalk underline stroke (`traco-giz.webp`). As corner props they sit at small scale, slight rotation (±6–12°) and ~35% opacity; inside panels they render at full opacity. On hover (fine pointers only) a panel's drawing re-draws left to right (`chalk-wipe`, `clip-path` inset, 560ms).

### Process Line (signature)
A 1px rail (horizontal on desktop, vertical on mobile) whose `foreground` fill scales with scroll inside its own section; step dots fill as progress passes them.

### Motion
- **Easing tokens:** `--ease-out` `cubic-bezier(0.23, 1, 0.32, 1)` for entrances and hovers; `--ease-in-out` `cubic-bezier(0.77, 0, 0.175, 1)` for the chalk underline reveal.
- **Entrance:** `.enter > *` rises 14px from blur(6px) over 900ms, staggered by `--i` × 70ms + 80ms. Runs once.
- **Chalk reveal:** `chalk-underline` unmasks left to right over 900ms after 650ms.
- **Hover:** `.press` grows to 1.035 and its arrow nudges toward the destination; `.lift` cards rise 5px while `.lift-media` images zoom to 1.02. All on `--ease-spring` (no overshoot), pointer devices only.
- **Scroll reveal:** `.reveal` fades in and rises 28px over its first 220px in view, in CSS only (`animation-timeline: view()`); without support, content is simply there.
- **Reduced motion:** `.enter`, `.chalk-underline` and the hover redraw stop; `.press` stops scaling; the process line renders full and all steps lit.

## Do's and Don'ts

### Do:
- **Do** write section titles as a split headline: Instrument Serif `display-sm`, second half italic in `muted-foreground`.
- **Do** pair one solid primary button with one outline secondary, both `rounded-sm`, 44px tall, with `.press`.
- **Do** separate content with 1px hairlines at `/50`–`/60` and a 2% foreground wash, not shadows.
- **Do** use JetBrains Mono `label-xs` with wide tracking for indices (`/01`), step numbers and factual lines.
- **Do** draw new illustrations as chalk strokes over dark-brown fills on transparent backgrounds, matching the existing set.
- **Do** use `--ease-out` / `--ease-in-out` and give every new animation a `prefers-reduced-motion` fallback that leaves content visible.

### Don't:
- **Don't** introduce a hue into UI tokens; color belongs to photos, drawings and the error state.
- **Don't** add `box-shadow` elevation to page surfaces; backdrop blur stays limited to the scrolled nav and tags over photos.
- **Don't** box form fields; inputs are underline-only.
- **Don't** set headings in Outfit or in a bold serif weight; Instrument Serif has one weight.
- **Don't** use icons as decoration where a chalk drawing or plain type would do.
