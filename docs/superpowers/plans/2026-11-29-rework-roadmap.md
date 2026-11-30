# Portfolio rework: build roadmap

Spec: [`../specs/2026-11-29-portfolio-rework-design.md`](../specs/2026-11-29-portfolio-rework-design.md) (approved by Ivhel on 2026-11-29).

The rework is five plans, run in order. Each one ships working software on its own and leaves the live site intact.
- Plans 1 and 2 are written in full now.
- Plans 3–5 are written just before they start, because they depend on designs Claude produces during the build: the other pages and the 15 Play styles.

| # | Plan | Delivers | Spec | Status |
|---|---|---|---|---|
| 1 | [Foundation](2026-11-29-plan-1-foundation.md) | Content in project files; public pages never call the backend; the admin content editor retired; Vercel deploys beside GitHub Pages | §12 content, §3 deploy | written |
| 2 | [Activity and contact](2026-11-29-plan-2-activity.md) | An on-device outbox; the Vercel `/api/collect` function; contact messages through the outbox; optional `/api/stats` | §12 activity, contact, numbers | written |
| 3 | [New look, first slice](2026-11-29-plan-3-new-look-first-slice.md) | Tokens, self-hosted fonts, GSAP, motion tiers (no frame check yet), the eye-bell, the side nav with the theme eye (instant switch), and the new homepage | §5, §6, §7, §8 | built on localhost |
| 4 | Other pages, then theme switch and intro | Done on localhost: Projects, the project deep-dive, Certificates, About (with the portrait), Contact, 404, the footer on every page. Still to come: the animated theme switch (Full and Light), the frame check and safety net, favicons and share image, the brand intro, removal of the old page files and `Editable*` code | §5.1, §8, §9, §11 | pages built; the rest to come |
| 5 | [Play](2026-11-30-plan-5-play.md) | Done on localhost (2026-11-30): the new engine (lazy styles, tokens, motion tiers, phone bar); all 15 styles as real objects or places with five pages and a signature each; gallery thumbnails; the Customise panel on installed fonts without framer-motion; share links; wearing a style plays the theme-switch tiers (crew, tile wave, instant). Old engine files are listed in the ledger for removal in the new repo | §10 | built on localhost |

## How we're working (Ivhel, 2026-11-29)

**Where it's built**
- The new version is built in place in `portfolio-Nales`, on the local branch `rework`. The old version stays safe on GitHub.
- There are no commits for now. Ivhel creates a new repo for the new version later, and the commits go there.
- Until then, Ivhel reviews each step on localhost (`npm run dev`).

**Order**
1. Plan 1, Tasks 1–5.
2. Plan 3.
3. Plan 4.
4. Plan 5.
5. Plan 1 Task 6 (Vercel) and Plan 2 (activity and contact through Vercel). These wait for the new repo and the Vercel project.

**Meanwhile**
- Activity and the contact form keep going to Render exactly as they do today.
- Localhost records no visits (Plan 1 Task 5).

**Never push from this folder.** Pushing `main` here deploys the old live site.
