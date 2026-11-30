# Portfolio rework: design

Date: 2026-11-29 · Status: approved by Ivhel on 2026-11-29 · Project: `portfolio-Nales` · Build plans: [`../plans/2026-11-29-rework-roadmap.md`](../plans/2026-11-29-rework-roadmap.md)

This records the design for the portfolio rework, settled over one long session with working prototypes. A builder should be able to plan the whole rework from it without asking. Every decision is tagged with whose call it was: **(Ivhel)** for the owner's decisions, **(Claude)** for mine, which Ivhel can overrule.

## 1. Why

Ivhel (pronounced "eye-bell", short brand "I-Bell") wants the portfolio to feel like a brand, not a template:

- a proper identity, replacing the current PNG logo (an "I" next to a bell that reads as "L + bell")
- motion that is part of that identity, built with GSAP
- a side navigation instead of the default top bar
- Play pages people want to share

Two problems sit underneath. The Play styles look obviously AI-made, and public pages are slow because they wait on a Render backend that sleeps. The fix is to take the backend off the public pages entirely, which is the first build step (§12).

## 2. Goals, non-goals, anti-goals

**Goals**
- One identity across every public page: the eye-bell mark, the Bell Metal palette, the Constructed type (§5).
- Layout that groups by space and alignment, with frames only for things you can open (§6).
- An expandable side navigation (§7).
- A motion system where every kind of movement has a job (§8).
- A signature theme switch in three levels, Full, Light and None (§9).
- Play: all 15 styles rebuilt so each one is a specific, above-average idea (§10).
- Public pages that never touch the backend. Content lives in the project's files, and only activity is sent, quietly, through a fast Vercel function (§12).

**Non-goals**
- Redesigning the admin area. It shrinks to monitoring (§12) but keeps its current look.
- New backend features. The backend only loses work: the public site stops using it entirely. Two small Vercel functions take over activity and the contact form (§12).
- Sound, server rendering, and per-style social preview images.

**Anti-goals** (failure even if everything technically works)
- "Lunch box" layouts, where every piece of content sits in its own card. (Ivhel's words.)
- The default AI look: soft gradient blobs, glass panels, pill buttons everywhere, centred hero, gradient text.
- Anything resembling Ivhel's friend's brand (Seiyann / KA): no hard offset shadows, barcode or tape-label motifs.
- Reusing the circular theme reveal from FiCo and Resolve.
- Any visible pause in the theme switch, where the area you're looking at stands still.
- Turning the multi-page site into one long page. Projects, Certificates, About and Contact stay real routes.
- Play styles that are the generic version of a trend.

## 3. Constraints

**Stack today:**
- React 19.2, Vite 8, Tailwind 4.3, react-router 7 with HashRouter.
- framer-motion 12.40.
- three 0.186, used by the Cosmos Play style in a lazy-loaded chunk.
- lucide-react and react-icons.
- GSAP is not installed yet.
- Backend: `portfolio-Nales-Backend`, Express and MongoDB on Render. It sleeps when idle, so first requests are slow.

**Must keep working:**
- **Public routes:** `/`, `/projects`, `/certificates`, `/about`, `/contact`, `/play`. Unknown routes need a 404 in the new look.
- **The admin's monitoring:** login, two-factor sign-in, the analytics dashboard, the Messages inbox, audit logs, settings and admin management. Its content tools are retired (§12).
- **The project deep-dive** (`ProjectManuscript`).
- **Analytics events:** `trackInteraction(...)` from the nav and from applying a Play style. They now go through the outbox and the Vercel function (§12).
- **Play's applied mode:** the chosen style persists in localStorage (`play_preset`, `play_mode`, `play_applied`, `play_overrides`) and can be reset. Stored ids must keep working.
- **The contact form.** It still stores the message in the admin inbox and emails Ivhel through Brevo. It now goes through the outbox to a Vercel function instead of Render (§12).
- **Deploy:**
  - Pushing `main` deploys to GitHub Pages (Vite `base: "/portfolio-Nales/"`).
  - Vercel builds the same repository on every push (base `/`) and also hosts the activity function (§12).

**House rules from earlier sessions:**
- **`src/index.css` is shared with the admin area.** Ivhel prefers additive, scoped changes there. The new token set must not change how the admin looks. Scope it to the public site, for example under a root attribute on the public layout; the mechanism is the builder's choice.
- **Equal-height card grids.** Where a card grid legitimately remains (admin, some Play styles), cards in a row match the tallest one.
- **Never commit `src/sections/Journey.jsx`.** Ivhel has uncommitted changes in it.
- **Skeletons, not spinners,** for full-page loading states.
- **Commits.** Only commit or push when Ivhel asks. Pushing `main` deploys the live site.

## 4. Approaches considered

**Brand (Ivhel)**
- Three marks were drawn:
  - A, the bell dot: a lowercase i whose dot is a bell.
  - B, the bell I: a capital I that is a hanging bell.
  - C, the eye-bell: a bell whose mouth is an eye.
- Three palettes: One Violet, Bell Metal and Ring Signal.
- Three type pairings: Constructed, Stretch, and Grotesk with grit.
- Chosen: C, Bell Metal and Constructed. Ivhel took every one of Claude's picks.

**Layout and feel (Ivhel)**
- A layout board showed seven decisions, each with three or four options, plus three ready-made bundles: Drafted, Smooth studio and Poster.
- Ivhel didn't take a bundle, and combined options into a custom mix instead (§6).

**Theme switch**
- Options considered:
  - a selection repaint, where marquee boxes reveal the new theme
  - typing only
  - a full rebuild by a crew of cursors
- The crew rebuild went through eleven prototype versions. Three approaches were rejected along the way:
  - **Browser View Transitions,** which take a still picture of the old page. The old half is frozen, so scrolling mid-switch tears the page apart. (Ivhel found it; Claude rejected the technique.)
  - **Global phases:** cover the whole screen, flip, then build. The area you're looking at sits still while the far corner catches up, which reads as a pause. (Ivhel)
  - **Waiting for the wave off-screen.** Everything outside the starting screen waited for the wave to reach it, so scrolling showed the old theme. (Ivhel)
- Final design: a hidden flip, then one wave anchored to the page that carries both the colour change and the rebuild. Anything off-screen switches immediately (§9). Ivhel approved the result.

**Play (Ivhel)**
- Claude proposed cutting the 15 styles to about six. Ivhel: keep all 15, for flexibility.
- Claude proposed an options board per style. Ivhel: no options. Claude designs each style and shows finished work.

## 5. Brand

### 5.1 Mark: the eye-bell (Ivhel)

A bell whose open mouth is an eye, with the clapper as the pupil. "Eye" plus "bell" says Ivhel. It is built only from circles, arcs and one curve, so it can be drawn and animated. Geometry, in `viewBox="0 0 240 240"`:

- **Knob:** circle at (120, 47), r 9.
- **Body** (`fill-rule: evenodd`): `M80 96 A40 40 0 0 1 160 96 Q160 152 188 172 A85 85 0 0 1 52 172 Q80 152 80 96 Z M62 172 A98.03 98.03 0 0 1 178 172 A98.03 98.03 0 0 1 62 172 Z`. The second subpath is the eye, cut out of the body: the overlap of two r 98.03 circles centred at (120, 92.97) and (120, 251.03).
- **Pupil / clapper:** circle at (120, 174), r 13.
- **Lid,** hidden at rest and used for the blink: `M62 172 A98.03 98.03 0 0 1 178 172 A98.03 98.03 0 0 1 62 172 Z`.
- **Colours:**
  - Normal: body and knob in accent (violet), pupil in bronze.
  - Reversed, on a violet band: body in accent-ink, pupil in bronze.
- **Checked:** at 32 px and 16 px, in a single colour, on dark, and reversed.

**Mark motion.** Ivhel approved these; the values come from the prototypes.

- **Ring:**
  - The bell swings around the knob (pivot 120 47) to 11°, −8°, 5°, −2.5° and 0°, over 0.13, 0.22, 0.20, 0.18 and 0.24 s, each step `sine.inOut`.
  - The pupil counter-swings at −0.45× the bell's angle, starting 0.07 s later.
  - The lid blinks: scaleY 0→1 over 0.08 s, then back to 0 over 0.14 s.
  - Two pairs of bronze "ding" arcs flash outward on both sides.
- **Eye-follow** (mouse only, Full motion tier only):
  - The pupil is clipped to the eye shape and slides toward the cursor, up to 24 units sideways and 6 vertically, easing over 0.45 s.
  - Near the edge it tucks under the lid, as a real eye would.
- **Build** (from nothing to something): construction guides draw in, the knob pops, the body fades in, the pupil drops and bounces, then the bell rings.

**Wordmark, icons and intro** (Claude; shown in the [brand kit](https://claude.ai/artifact/FWZ5a2S4gkvrmSbY8nFDoe)):
- **Wordmark.** "Ivhel Nales" in Unbounded 700, tracking −0.03em, ending in a bronze clapper dot as its full stop.
  - The short form is "I·Bell": the dot replaces the hyphen, at mid height.
  - Three lockups:
    - Horizontal, for the nav panel, footer and contact band.
    - Stacked, with "say it: eye-bell" in Martian Mono, for the intro and the share image.
    - Short (I·Bell).
  - It's live text, not an image.
  - Keep clear space of half the bell's width around it. The horizontal lockup is at least 120 px wide.
- **Icons.** Small sizes use a heavier cut of the bell: `viewBox="32 34 176 176"`, knob r 11, pupil r 15.
  - `favicon.svg` swaps violet for lilac with the visitor's light or dark setting.
  - Also made: `favicon.ico` (16, 32, 48), `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png` and `icon-maskable-512.png` (a lilac bell on #14121A), and `og-image.png` (1200×630).
  - All files are in `docs/superpowers/prototypes/brand-assets/`.
- **Intro.**
  - Full version, about 2.6 s:
    1. Construction lines draw in.
    2. The knob pops and the bell fills downward.
    3. The eye opens and the clapper drops in.
    4. The bell rings while the name rises letter by letter, and the bronze dot lands last.
    5. The handoff: the screen lifts away column by column along the 12-column grid, while the bell flies into the nav and rings there.
  - It plays once per visit, and a click, key press, tap or scroll speeds it to the end.
  - The Light tier gets a version of about 1 s. The None tier gets no intro.

### 5.2 Palette: Bell Metal (Ivhel)

Violet with bronze, a split-complementary pair. Bronze is literally bell metal, about 78% copper and 22% tin.

| Token | Light | Dark | Use and contrast on bg (light / dark) |
|---|---|---|---|
| `bg` | #EEEDF1 | #14121A | page |
| `sheet` | #F8F7FB | #1C1924 | raised surfaces, panels |
| `ink` | #1B1722 | #EDEBF2 | text: 15.1 / 15.7 |
| `muted` | #615C6B | #A29DAD | secondary text: 5.5 / 7.0 |
| `line` | #D9D6E0 | #2F2B38 | hairlines |
| `line-strong` | #B4AFBF | #4C4757 | inputs, stronger rules |
| `accent` | #4F2BD1 | #A08CFF | violet: links, primary buttons, mark: 6.9 / 6.8 |
| `accent-ink` | #FFFFFF | #14121A | text on accent |
| `bronze` | #A4692B | #D69A55 | brand details, active dot, stickers. Graphics only in light (3.9) |
| `bronze-text` | #8C5A22 | #D69A55 | bronze used as text: 5.0 / 7.6 |
| `bronze-ink` | #FFFFFF | #14121A | text on bronze |

**Derived values:**
- Tinted cover colours:
  - `wash-v`: accent mixed 16% into sheet.
  - `wash-b`: bronze mixed 18% into sheet.
  - `wash-i`: ink mixed 9% into sheet.
- Guide lines and shadows: as in the homepage prototype.

**Rules:**
- Violet is one exact shade, always flat, never a gradient.
- Proportions are roughly 60/30/10: background, then ink, then violet and bronze.

### 5.3 Type: Constructed (Ivhel)

- **Display: Unbounded,** variable, weights 500–800. Used for headings, the name, and the giant words in loud moments.
  - Display text maxes out at 6 rem.
  - Exception: decorative giant words like the outlined "IVHEL", which aren't headings.
  - Tracking from −0.02em to −0.04em, never tighter.
- **Text: Onest,** weights 400–700. Body copy and interface.
- **Data: Martian Mono,** weights 400–500. Only for real data: sizes, codes, timings, key labels. Never as decoration.
- All three are self-hosted, as in FiCo and Resolve, with system-font fallbacks.

## 6. Layout and feel: Ivhel's combination

| # | Decision | Ivhel's choice | In practice |
|---|---|---|---|
| 1 | What holds the content | Open page, framed objects | Text sits on the page. Only things you can open get an edge: project covers, certificates, filled buttons. Group by space, alignment and hairline rules. |
| 2 | Grid | Swiss asymmetric, plus collage | A 12-column grid with labels hanging in the narrow left columns. Collage appears only in the hero: its pieces are anchored to grid lines, and text never rotates. |
| 3 | Shape | Square page, round brand | No rounded corners anywhere, except brand circles: the eye-bell, the bronze clapper dot, the cursor tag, ripples and round stickers. |
| 4 | Motion | Fluid, snappy, and strike-and-ring, each with its own job | See §8. |
| 5 | Density | Quiet pages and loud moments, plus a touch of maximal | Reading stays calm. Loud moments are the hero, the Play band and the contact band. Maximal touches appear only inside loud moments: the giant outlined "IVHEL" (Ivhel's favourite), tilted marquee strips and round stickers. |
| 6 | Style | Swiss plus blueprint | Swiss at rest. Blueprint lines appear on interaction: a grid glow around the cursor in the hero, corner guides when hovering a project. |
| 7 | Navigation | Icon rail plus profile column | See §7. |

**Homepage.** Ivhel approved the prototype. Sections in order:

1. **Hero (loud).**
   - "Ivhel / Nales" in Unbounded, then the role line and a one-sentence intro.
   - A filled "See the work" button and a text link, "Say hi".
   - To the right, a collage:
     - three project covers, rotated a few degrees and anchored to grid columns
     - a round bronze "Play" sticker
   - Behind: the giant outlined "IVHEL", plus faint 12-column stripes that glow stronger around the cursor.
   - Below: a slightly tilted ink strip of project names that moves with scroll.
2. **Selected work (quiet).**
   - Heading and side note.
   - A featured project cover across 8 columns, with a side cover offset lower.
   - A row of three covers.
   - An "Also built" ruled list for the rest.
   - Covers are framed objects; their captions sit on the page.
   - Hovering a cover shows blueprint corner guides and a round violet cursor tag reading "Open".
3. **Skills (quiet).** Your current skills content, shown as ruled rows, not chips.
4. **Journey (quiet).** A ruled timeline.
5. **Insights (quiet).** The live public numbers, set in Martian Mono since they're data. It renders nothing without data, as it does today.
6. **Play band (loud, ink background).**
   - A giant "Play" and a round bronze "15 presets" sticker.
   - One line of copy and an "Enter Play" button.
   - A tilted violet strip of the 15 style names that moves with scroll.
7. **Contact band (loud, violet background).**
   - A giant "Say hi.", one line of copy, and a "Ring the bell" button that rings a large reversed eye-bell (a brand moment).
   - Then the real message form.
8. **Footer (quiet).**

Sections 3–5 are not in the prototype. The order and treatment are Claude's call, keeping the current home content. Placeholder copy is listed in §15.

## 7. Side navigation: icon rail plus profile column (Ivhel)

**Desktop (900 px and wider)**
- **The rail:** fixed on the left, 72 px wide.
  - At the top: the eye-bell mark. It rings on hover and its eye follows the cursor.
  - Then the page icons.
  - At the bottom: the theme eye toggle and a pin button.
- **Opening:** hovering (after about 70 ms) or keyboard focus opens it to 292 px, as an overlay with a soft shadow.
  - It shows the name, the role, a one-line bio, and labels beside the icons.
  - It closes about 240 ms after the pointer leaves, unless pinned, or on Escape.
- **Pinning:** "Keep open" pins it.
  - The page shifts right by the panel's width.
  - The pin state persists in localStorage.
  - Pinning rings the bell.
- **Current page:** a bronze clapper dot beside the active item. A thin violet line along the rail's edge fills with scroll progress.
- **Labels:** on hover, the letters roll up one after another (about 13 ms apart) and are replaced by violet copies.
- **Pages:** Home, Projects, Certificates, About, Contact, Play.
  - The prototype left out Certificates; the real nav includes it.
  - Labels make icons like "award" unambiguous.

**Phone (under 900 px)**
- **Top bar:** the mark, the name, the theme eye toggle and a "Menu" button.
- **Menu:** opens the full profile panel from the left over a dimmed backdrop.
  - Tapping a link, the backdrop, or pressing Escape closes it.
  - Focus moves into the panel, then back to "Menu" when it closes.

**Rules**
- The nav is the grid's first column; when pinned, it never covers content.
- Nav links always go to real pages, never just scroll. (This was a regression flagged twice before.)
- Keep the analytics call `trackInteraction("NAV_CLICK", …)`.

## 8. Motion system

**Library (Claude):**
- GSAP for all new motion. It's free, including its plugins.
- framer-motion stays only inside Play code until each style is rebuilt.
- Never animate the same element with both.
- No smooth-scroll library: the page scrolls natively.

**Roles (Ivhel: all three, each with a job)**
- **Snappy:** the default for interface movement.
  - 150–300 ms with a fast ease-out (`power3` or `power4.out`).
  - Used for the nav opening, hovers, menus, the cursor tag, focus and panels.
- **Fluid:** movement tied to scroll position.
  - Hero collage parallax, marquee strips that move with scroll, page transitions.
- **Strike and ring:** only for brand moments.
  - The logo's ring, the intro, the "Ring the bell" button, pinning the nav, and the end of a theme switch.
  - Something lands fast, then settles with a small elastic wobble.

**One intro on first load:**
- The name and copy rise (0.9 s, `power3.out`, staggered).
- The collage cards strike in (`elastic.out(1, 0.45)`).
- Then the nav bell rings.
- Content is always visible at rest; intros only move it into place and never start it hidden. (Hidden-at-start content showed up blank in testing.)
- **How often it plays:**
  - The hero intro plays on each home page load, in the Full tier only.
  - Once designed, the brand intro plays at most once per visit. (Claude)

**Existing components:** the new system replaces the site's current decorative motion components (Claude):
- `AnimatedBackground` and `Reveal` are retired.
- `ScrollProgress` becomes the nav's progress line.

**Motion tiers** (shared by everything, Play included):
- **None,** when the visitor's device asks for reduced motion:
  - No ambient or decorative motion.
  - The theme switches instantly.
  - Content simply appears.
- **Light,** in any of these cases:
  - Data Saver is on.
  - The browser reports 2 GB of memory or less, or 2 processor cores or fewer.
  - A roughly 600 ms frame check after load measures under 50 frames a second.
  - The Full safety net tripped earlier in this visit.

  It keeps:
  - snappy hovers
  - the 1-second tile-wave theme switch

  It drops:
  - parallax
  - scroll strips
  - eye-follow
  - the cursor tag
  - the crew
- **Full:** everything.

**Tier details:**
- The chosen tier is remembered for the visit (sessionStorage).
- Safety net: during a Full sequence, three frames over 50 ms make it jump to the finished state and drop to Light for the rest of the visit.
- Only transform, opacity, clip-path and colour are animated.
- On touch screens: no hover-only effects, and cursor-driven effects stay mouse-only.

## 9. Theme switch

**Trigger:** the theme eye in the nav (Ivhel). The eye is open in light mode and closed in dark mode, and it blinks when pressed.
- The site follows the device setting until the visitor chooses. After that, the choice persists.
- A polite screen-reader announcement says "Dark theme on." or "Light theme on."
- The motion tier (§8) decides which version plays.
- It works the same way on every public page. The builder chooses the storage key. (Claude)
- When a Play style is applied, the eye switches that style's own light and dark modes, using the same tiers. (Claude)
- The admin area keeps following the device setting and ignores the public toggle. (Claude)

### 9.1 Light: locked at 1.0 s (Ivhel)

1. Squares in the new background colour grow over the screen from the top-left, in 8 columns on desktop and 4 on phones.
2. Once the screen is covered, the theme flips.
3. The squares clear in the same direction.
4. The bell rings.

The squares are pinned to the screen, so scrolling during the switch is harmless.

### 9.2 Full: approved by Ivhel

1. **The crew.**
   - Labelled cursors pop out of the toggle: "Ivhel · design", "Ivhel · front end" and "Ivhel · back end". There are two on touch screens.
   - Each takes its own area: the left column, the right column, and anything full-width.
2. **Select once.**
   - Each cursor drags one selection box over its area.
   - Dashed outlines with sizes (for example "685 × 177") appear as the selection passes.
3. **Cut, together.** Only once every area is selected:
   - A "Ctrl X" key appears beside each cursor ("⌘X" on a Mac), and everything selected goes:
     - text backspaces letter by letter with a caret
     - boxes fold to their centre
     - round pieces shrink as circles
   - A faint blueprint grid shows behind it all.
4. **Hidden flip.** The theme switches.
   - What was on screen keeps its old colours, held in place with an old-colour sheet behind it.
   - Everything off-screen switches immediately, unseen.
5. **One wave.**
   - Squares of the new background grow behind the content, starting from the top-left of the screen the visitor started on: 12 columns on desktop, 6 on phones.
   - As the wave reaches each element, that element switches colours right there:
     - Text types back letter by letter. The cursors become I-beams, and every line gets its own caret, like multi-cursor editing.
     - Cards render top to bottom behind a bronze scan line.
     - Round pieces grow back as circles with an elastic settle.
     - The nav, the coloured bands, the outlined name and the stripes fade to the new colours.
6. **Finish.** The cursors fly back into the visitor's pointer, the bell rings, and the outlines and grid fade away.

**Timing (Ivhel tuned these):**
- The cut phase runs at 0.88× the base pace.
- The colour wave takes 1.0 s to cross the starting screen. The prototype has a slider for this; ship 1.0 s.
- Placing runs at 1.25×.
- The whole switch takes about 3 s, and nothing on screen stands still for longer than a blink.

**Rules (Ivhel):**
- Box animations (fold and scan) apply only to elements with a visible, non-transparent background: filled buttons, cards, bands, stickers.
  - Text on the page, including links like "Say hi" and the captions under covers, always backspaces and retypes.
  - Text inside a solid card may fold with its card.
- Nothing is cut until every cursor has finished selecting.
- Scrolling never cancels the switch.
  - The wave and outlines are anchored to the page.
  - Scrolling away mid-switch shows a page that has already switched.
  - Scrolling during the cut makes wherever you land fade over in 0.5 s.
- **Clicking again:**
  - After the bell, a new click starts a new switch.
  - Before the bell, a click finishes the current switch instantly.
- At most 24 pieces animate per screen.
- Pieces inside a coloured band take the band's colours.

**Implementation notes,** from the prototype (Claude):
- **Marking pieces.** Mark animatable pieces in the markup: `data-build="text" | "img" | "box" | "round"`.
  - Text pieces are split into letter spans for the switch and restored afterwards.
  - Letters are shown and hidden with visibility, so they keep their layout and nothing reflows.
- **Scoped themes.** Theme tokens must be able to apply to any single element, so on-screen elements can hold the old theme while the root flips.
  - Do this with a low-specificity rule set for `[data-th="light" | "dark"]` that mirrors the root tokens.
  - That rule set must include `color: var(--ink)`, because inherited text colour does not update on its own.
- **Fades.** Colour fades on the non-piece surfaces use a temporary transition class.
- **No View Transitions.**

**Not verified live (Claude).** Headless test browsers can't play CSS transitions or real scrolling. Check the colour fades on the nav and bands, and real mid-switch scrolling, on actual devices during the build.

## 10. Play

**The concept stays the same.** The same live content is shown through a style. Each style is a complete design system, layout system and interaction style. Visitors preview it on `/play` and can apply it to the whole public site; the choice persists and can be reset.

**Decisions**
- All 15 styles stay. (Ivhel)
- Each one becomes a specific real object or place, never the generic version of its trend. (Ivhel)
- Claude designs each style. There's no options round; Ivhel reviews finished work. (Ivhel)
- **Full layouts in every style:** every page gets its own layout, not just the nav, hero and project list. (Claude)
- **Applying a style uses the theme-switch tiers:** the crew rebuilds the site in the chosen style in Full, the tile wave plays in Light, and it switches instantly in None. (Claude)
- **The customise panel stays:** colours, fonts and density. (Claude)
- **A share link** encodes the style plus the visitor's tweaks, so people can send their version to someone. That's the "viral" mechanism. The URL format is the builder's choice. (Claude)
- **Names change, ids don't.** Display names change; the internal ids stay, so choices visitors already stored keep working.
- **Rebuilt after the main site,** one style at a time, each held to the same quality bar.

**The 15 directions (Claude):**

| id | New name | Real reference | Signature interaction |
|---|---|---|---|
| `minimal` | Gallery | A white-walled exhibition with museum wall labels (title, year, "medium: React Native") | Hovering one work dims the room around it |
| `editorial` | The Interview | A magazine Q&A: About is the interview, projects are photo spreads with captions | Pull quotes in a second typeface; jump between questions |
| `terminal` | Man Page | A Unix manual page for `ivhel`, black on paper-white, not green on black | A working prompt: `ls projects`, `open fico`, with tab completion |
| `brutalist` | Concrete | Brutalist architecture rather than web brutalism: board-marked concrete, deep recesses, huge type | Sections are floors; the nav is a lift indicator |
| `cyberpunk` | Intercept | A pirate radio signal | The nav is a tuning dial; static between stations; text decodes as it tunes in |
| `synthwave` | Rental Shelf | Projects as VHS tapes with handwritten labels and rental stickers | Pulling a tape out plays it, with on-screen-display type and tracking lines |
| `glassmorphism` | Vitrine | Museum display cases with real glass: edge highlights and reflections. Projects are the specimens inside | The cursor is the gallery light |
| `holographic` | Trading Cards | Each project is a foil card with stats and a rarity mark | The foil shifts with the pointer or phone tilt; cards flip for details |
| `claymorphism` | Stop-Motion | A plasticine set with fingerprints in the clay | Everything moves at 12 frames a second |
| `bento` | Type Case | A printer's drawer of wooden compartments in different sizes | Pick up pieces and move them between compartments |
| `maximalism` | Fly-Posting | A wall of pasted-up posters | Scrolling pastes the next poster over the last, wet and slightly crooked |
| `spatial` | Star Chart | A planisphere (rotating star wheel); keeps the 3D galaxy | Related projects join into constellations on hover |
| `aurora` | Thermal | A heat camera, so the gradients have a reason | The cursor gives off heat; cards warm up as you hover |
| `blueprint` | Cyanotype | The blue photographic sun print: Prussian blue with white silhouettes | Sections develop from white to blue as they come into view |
| `vintage` | Card Catalogue | A library drawer of typed index cards with date stamps | Flick through to browse; click to stamp a card "checked out" |

**Constraints that still apply to Play:**
- The nav links in each style route to real pages.
- Cosmos stays lazy-loaded with three.js.
- The phone bottom bar and reduced-motion handling stay.
- Keep the analytics call when a style is applied.

## 11. Other pages

Claude designs Projects, the project deep-dive, About, Certificates, Contact and a 404 page during the build. They follow §5–§8 and are shown to Ivhel as finished work. (Claude, in line with Ivhel's "decide on your own")

**Requirements**
- Content comes from the project's content files (§12). The inline editor's `Editable*` wrappers are no longer needed and can go.
- **Projects:** framed covers with captions on the page; ruled lists for secondary items.
  - Covers use real screenshots when they exist, and tinted typographic covers until then.
- **Certificates:** each certificate is an openable object, so it gets a frame.
- **About:** a quiet reading page, with your current About content and Awards.
- **Contact:** the contact band, then the form. The form uses the same `sendContactMessage(formData)` call as today, which now goes through the outbox (§12).

## 12. Content, activity and the backend: first build step

Ivhel's decision: the public site stops depending on the backend. (Ivhel)

**Content lives in the project.**
- The current content is copied out of the database once, into content files in the frontend repository: projects, certificates, skills, journey, awards and text. From then on, those files are the content.
- Ivhel edits them in VS Code (text, images, the résumé file), then pushes. One push deploys both GitHub Pages and Vercel.
- Images already on Cloudinary keep working as plain links. New images can live in `public/`.
- This replaces the earlier snapshot plan and `npm run deploy` (the 2026-11-27 spec and plan, now marked superseded).

**The admin is for monitoring only.**
- **Kept:** login, two-factor sign-in, the analytics dashboard, the Messages inbox, audit logs, settings and admin management.
- **Retired:** the inline editor (`/admin/edit`) and the project, certificate and résumé editing tools. The public site no longer reads that data. (Claude)
- The admin still runs against the Render backend. Waiting for Render to wake when Ivhel opens the admin is fine.

**Activity goes through Vercel and never waits.** (Ivhel picked this option.)
- **An outbox on the visitor's device.** Every event is saved there first with its own id, and is removed only after the server confirms it arrived.
- **Sending:**
  - in batches while the page is open
  - one last send as the page closes (`sendBeacon`)
  - in Chrome and Edge, a background retry after the tab closes (Background Sync)
  - anything still unsent goes out on the next visit
- **A small Vercel function (`/api/collect`)** receives the batches and writes them straight into the same MongoDB the backend uses, in the same shape as the backend's `AnalyticsEvent` records, so the admin dashboard keeps working unchanged.
  - It makes the same checks as the backend's collect endpoint: event types, field lengths, batch size.
  - It takes location from Vercel's own location headers instead of the MaxMind lookup.
  - It computes the visitor hash exactly the way the backend does.
- **Duplicates.** The function ignores any event id it has already stored, using a unique index on a new `eventId` field.
- **The GitHub Pages copy** sends to the Vercel function's address. The function allows requests from both site addresses.
- **Never in the way.** Nothing about activity can slow, block or show an error on a public page.

**The contact form.** (Claude, revised while planning)
- Messages go into the same outbox and are delivered to a second Vercel function, `/api/contact`.
- That function stores the same Message record the backend stores and sends the same Brevo email notification. It applies the same checks: required fields, the honeypot, and 5 messages an hour per address.
- The visitor sees "Sent" straight away.
- **Why not Render's endpoint?** The first version of this design sent messages there. But Render needs about 50 s to wake, and Background Sync only exists in Chrome and Edge. A Safari or Firefox visitor who closed the tab in that window would leave the message stuck on their device. Render's `/api/contact` stays deployed but unused.

**Portfolio in numbers.** (Ivhel still deciding)
- If kept, a second Vercel function (`/api/stats`) serves the counts from the database with a short cache. The section then loads fast without waking Render.
- It still renders nothing when no data comes back.

## 13. Accessibility and performance

- WCAG AA contrast using the palette values in §5.2. Bronze used as text uses `bronze-text`.
- A visible 2 px violet focus ring.
- Keyboard paths for the nav (focus opens it, Escape closes it), the theme toggle, Play, and the phone menu.
- Reduced motion means the None tier.
- While letters are split for an animation, screen readers still get the real text.
- Bundle:
  - GSAP core, plus ScrollTrigger only if needed.
  - three.js stays lazy (Star Chart).
  - Each Play style's heavy effects are lazy-loaded.
  - Fonts are self-hosted and subset.

## 14. References

**Prototypes,** each a private claude.ai page:
- [Brand board](https://claude.ai/artifact/WTYFF52Uwskn4aBJ1MNGMB)
- [Layout board](https://claude.ai/artifact/5zk1CVnwdLWt7NBd2uUqpx)
- [Homepage example](https://claude.ai/artifact/Gx5ChCrZ9xCMaXSgcNnUpc)
- [Theme switch lab](https://claude.ai/artifact/KvADkMuN3Lsqxgk3zWrJR7)
- [Brand kit](https://claude.ai/artifact/FWZ5a2S4gkvrmSbY8nFDoe): the wordmark, icons and intro

**Local copies** of all four are saved in [`docs/superpowers/prototypes/`](../prototypes/), so the exact values survive. The theme switch lab contains the complete working code for §9.

## 15. Open items

**For Ivhel**
- Real wording for the hero intro line and the About statement. The prototype text is a placeholder: "I build apps end to end, from tricycle rides in TODA-GO to personal finance in FiCo." and "I'm Ivhel, a mobile and full-stack developer. I like owning the whole thing…".
- Project screenshots for the covers. This is optional, because typographic covers work in the meantime.
- Whether to keep "Portfolio in numbers". The Vercel function makes it cheap to keep (§12).

**For Claude, during the build**
- The full design of each of the 15 Play styles.
- The designs for the other pages (§11).
- Testing the theme switch's fades and mid-switch scrolling on real devices.
- Before building the Vercel function:
  - Confirm the database accepts connections from Vercel. For MongoDB Atlas, that's its network access list.
  - Copy the backend's visitor-hash method, so visitor counts stay comparable.
