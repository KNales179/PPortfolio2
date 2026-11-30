# Plan 3: The new look, first slice (design system, side nav, homepage)

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** On localhost, every public page wears the new I-Bell frame (tokens, fonts, side nav), and the homepage is the approved design built on the real content.

**Architecture:**
- **Brand module.** `src/brand/` holds the tokens, the eye-bell, motion helpers, the side nav and the public shell.
- **Homepage.** `src/home/` holds its sections.
- **Routing.** A `SiteFrame` in `App.jsx` picks the frame:
  - The new shell for `/`, `/projects`, `/certificates`, `/about` and `/contact` when no Play style is applied.
  - The old frame (AnimatedBackground, ScrollProgress, Navbar) for everything else, as today.
- **Old pages.** Projects, Certificates, About and Contact keep their old bodies inside the new frame until Plan 4.

**Tech Stack:** React 19, GSAP, self-hosted fonts via `@fontsource-variable/unbounded`, `@fontsource-variable/onest` and `@fontsource/martian-mono`, plain CSS.

**Spec:** §5 brand, §6 layout and the homepage list, §7 side nav, §8 motion tiers, §9 trigger (the theme eye). The approved comp is `docs/superpowers/prototypes/homepage-example.html`: its CSS values and markup are the contract, ported verbatim.

**Why this plan is short (Ivhel, 2026-11-29):** Ivhel reviews visual work on localhost, not in documents. This plan is the recovery record; the review is the running page.

## Global Constraints

**Working rules**
- Work in place on the local branch `rework`. No commits, no pushes.
- Don't edit `src/sections/Journey.jsx`. The new Journey section carries its intent: the line rises left to right, with the years below it.

**Keeping the admin and old pages untouched**
- Every new CSS custom property is prefixed `--ib-`. `index.css` already defines `--bg`, `--accent`, `--muted` and `--shadow` for the admin and the old pages.
- Every new rule is scoped under `.ib`, the public shell's root. The admin's look must not change.

**Brand rules**
- The palette, type and mark geometry are exactly as in spec §5.
- Square everywhere, except brand circles (§6.3).

**Craft rules**
- No eyebrow or kicker above a heading. This drops the prototype's top-left cover labels and the old `about.label`.
- Martian Mono only for data: years and numbers.

**Motion**
- Through `getTier()`:
  - `none` under reduced motion.
  - `light` under Save-Data, ≤ 2 GB of memory or ≤ 2 cores.
  - `full` otherwise. The frame check and safety net come with the theme-switch plan.
- Content is visible at rest; intros only move it.

**Navigation**
- Nav links are real routes: Home, Projects, Certificates, About, Contact, Play.
- Each click calls `trackInteraction("NAV_CLICK", label)`.
- The theme eye toggles light and dark through `useTheme()`. For now the switch is instant; the animated switch comes in Plan 4.

## Tasks

- [ ] **Task 1 — Foundations.**
  - `npm install gsap @fontsource-variable/unbounded @fontsource-variable/onest @fontsource/martian-mono`.
  - `src/brand/motion.js` exports `pickTier({ reduced, saveData, memory, cores }) -> "none" | "light" | "full"`, `getTier()` (sessionStorage `ibell-tier`) and `ring(svg)`, the GSAP ring with spec §5.1's values.
  - Tests: `src/brand/motion.test.mjs` covers `pickTier`.
- [ ] **Task 2 — Brand CSS and the mark.**
  - `src/brand/brand.css` holds the tokens (light, dark and system), base styles, browser surfaces, buttons, covers, the wordmark and the cursor tag.
  - `src/brand/EyeBell.jsx` is the mark, with a per-instance clip id, a lid and dings.
- [ ] **Task 3 — Side nav and shell.**
  - `src/brand/SideNav.jsx` and `nav.css` follow spec §7 in full: the rail, hover and focus opening, pin, the bronze clapper dot, the progress line, rolling labels, and the phone top bar with its drawer. The theme eye is `src/brand/ThemeEye.jsx`.
  - `src/brand/PublicShell.jsx` wraps the public pages.
  - `App.jsx` gets `SiteFrame`.
- [ ] **Task 4 — Homepage.** `src/home/*` holds the hero, selected work, skills, journey, insights, the Play band, the contact band with the real form, and the footer, all from the content files.
  - The featured projects come from `content.json` `text.home.featured`, a list of slugs that Ivhel can edit.
  - Motion runs by tier: the intro, parallax, strips, the blueprint glow, the cursor tag and eye-follow.
- [ ] **Task 5 — Verify.**
  - `npm test`, `npm run build` and `npm run lint` show no new problems.
  - Headless screenshots: desktop at 1440 and phone at 390, light and dark, checked against the comp.
  - The admin pages look unchanged.
