> **Superseded on 2026-11-29** by [the portfolio rework design](2026-11-29-portfolio-rework-design.md), §12. The public site no longer uses the backend, so the snapshot and `npm run deploy` aren't needed.

# Local public content (and Vercel) — design

Date: 2026-11-27
Repos: `portfolio-Nales` (frontend, this repo), `portfolio-Nales-Backend` (unchanged except one env var)

## Why

Since the portfolio got a backend, the public site is slow and sometimes behaves badly. Every
public page reads its content from the Render backend (`/api/content`, `/api/projects`). Render's
free tier sleeps, so the first visitor after a quiet spell can wait 30s+; the in-memory cache in
`src/content/store.js` is empty on every new visit; and sections render hardcoded fallback text
first, then visibly swap to the real data.

The fix: **pages a visitor sees read content bundled into the site. Admin / private pages keep
using the backend.** Content changes rarely, and visitors should never wait on a server.

## Goals

- Public pages render real content on first paint: no network wait for content, no
  fallback-to-real swap, no skeletons for content.
- The admin keeps editing exactly as today (inline editor at `/admin/edit`, saves go live to the
  backend DB).
- Publishing edits to the public site is one command the owner runs from VS Code:
  `npm run deploy`.
- The site also deploys to Vercel, alongside GitHub Pages, from the same push.

## Non-goals

- No change to the admin editing UX, the backend content model, or the write endpoints.
- Not localising images: Cloudinary URLs stay as remote URLs (it is a CDN, not the slow part).
  Bundled images under `public/` stay as they are.
- Not moving visitor writes off the backend: the contact form, analytics tracking, and the public
  Insights numbers stay live.
- No automatic publish on save (no webhook / GitHub-token "publish" button). Possible later.
- No visual redesign. The broader rework comes after this.

## Anti-goals (would make this a failure even if it "works")

- A public page that still blocks or flashes while waiting for the backend.
- The admin editor accidentally showing the bundled snapshot instead of live data (the owner
  would edit stale content and overwrite newer edits).
- `npm run deploy` overwriting a good snapshot with an empty or partial one because the backend
  was asleep or errored.
- `npm run deploy` sweeping unrelated uncommitted work into a commit.
- Edit controls or write calls appearing on public routes (the CMS rule stands: editing lives only
  inside `/admin/edit`'s `EditModeProvider`).

## How it works today (relevant parts)

- `src/content/store.js`: in-memory SWR cache (dedupe, pub/sub, optimistic `mutate`).
- `src/content/useContent.js`: `useContent(key, fetcher)`, which returns `{ data, loading, error, refreshing }`.
- `src/content/usePortfolioContent.js`: key `portfolio-content`, fetcher `fetchAllContent`
  (`GET /api/content`): `{ skills, journey, awards, hobbies, certificates, contactLinks,
  strengths, text }` plus optimistic edit helpers.
- `src/content/useProjects.js`: key `projects`, fetcher `fetchProjects` (`GET /api/projects`),
  plus edit helpers.
- Consumers: `src/sections/{Hero,About,Skills,Journey,Projects,Awards,Contact}.jsx`,
  `src/pages/{Projects,About,Certificates,Contact}.jsx`, `src/play/content/usePlayContent.js`
  (feeds every Play preset and the applied-preset site), `components/edit/ResumeUploadControl.jsx`.
- `src/pages/admin/dashboard/EditPortfolio.jsx` (`/admin/edit`, protected) renders those same
  public components inside `<EditModeProvider>` (`src/context/EditModeContext.jsx`). Public
  routes have no provider.
- Several sections carry hardcoded fallbacks (for example `FALLBACK_SKILLS` in `sections/Skills.jsx`,
  `FALLBACK` in `play/content/usePlayContent.js`) shown until the DB data arrives.
- Image fields are stored as relative paths (`projects/TodaGo.jpg`), resolved against
  `import.meta.env.BASE_URL`, or as absolute Cloudinary URLs.
- Router is `HashRouter`. `vite.config.js` has `base: "/portfolio-Nales/"`.
- Deploy: pushing to `main` triggers `.github/workflows/deploy.yml` → GitHub Pages. The old
  `predeploy`/`deploy` npm scripts (`gh-pages -d dist`) and the `gh-pages` branch are unused
  leftovers (last updated Sep 18; `main` is ahead).
- Backend CORS allows only origins listed in Render env var `ALLOWED_ORIGINS`.

## Approaches considered

1. **Snapshot published on deploy (chosen).** Content is pulled from the live backend into a JSON
   file committed to the repo; public pages import it. Edits reach visitors when the owner runs
   `npm run deploy`. Fastest and most stable; visitors never touch the backend for content. Cost:
   saving in admin no longer makes the edit public immediately (this reverses the earlier CMS
   decision "save = immediately live"), and the owner has to remember to publish.
2. **Snapshot first, background refresh.** Render the bundled snapshot instantly, then fetch live
   data and swap in anything newer. Edits stay live immediately, but every visit still wakes
   Render and some visitors see text change under them. Rejected: keeps the problem being fixed.
3. **Fetch at build time in CI** (GitHub Actions / Vercel fetch the backend during `npm run build`).
   No committed file, but builds depend on Render being awake, two CI systems would each hit it,
   and there is no reviewable history of content changes. Rejected in favour of a committed file
   (also gives `git log`/diff of every content publish).

The owner picked approach 1 after a walkthrough of how editing and publishing work in each.

## Design

### 1. The snapshot file

- `src/content/snapshot.json`, committed. Shape:
  ```json
  {
    "content": { "skills": [], "journey": [], "awards": [], "hobbies": [],
                 "certificates": [], "contactLinks": [], "strengths": [], "text": {} },
    "projects": []
  }
  ```
  `content` is exactly the `data` of `GET /api/content`; `projects` is exactly
  `data.projects` of `GET /api/projects`. Same shapes the hooks already consume, so components
  don't change.
- No timestamp inside the file (so an unchanged pull produces no diff). Git history records when
  it was published.
- Written pretty-printed (2-space indent) with a trailing newline for readable diffs.
- Seeded initially by running the sync script against the live backend (not from the backend's
  older `*.seed.json` files, which predate later edits and uploads).

### 2. Sync script: `scripts/sync-content.mjs`

- Node (v24, built-in `fetch`), no new dependencies. Run via `npm run sync-content`.
- API base: `process.env.VITE_API_URL` or `https://portfolio-nales-backend.onrender.com`
  (same default as `src/services/contentApi.js`).
- Wakes Render: retries each request until success, up to ~2 minutes total, with short backoff,
  printing a "waiting for the backend to wake up…" line so the owner knows it's not hung.
- Validates before writing: both responses `success: true`, every expected `content` key present
  with the right type (arrays and `text` object), `projects` is an array and non-empty. Any failure
  means it exits non-zero, leaving the existing snapshot untouched.
- Writes atomically (write temp file, rename).
- Prints a short summary: counts per collection, and whether the file changed.

### 3. Publish command: `npm run deploy` → `scripts/deploy.mjs`

Replaces the old `predeploy`/`deploy` scripts. Remove the `gh-pages` devDependency.

1. Refuse unless the current branch is `main` (print how to switch).
2. Run the sync (step 2). On failure, stop.
3. If `snapshot.json` changed: `git commit -m "Publish content snapshot" -- src/content/snapshot.json`
   (path-limited, so other staged or unstaged work is never included).
   If unchanged, print "No content changes since last publish."
4. `git push` (pushes `main`; also pushes any other local commits already on `main`, the same
   as the owner's usual `git push`).
5. Print: "Pushed. GitHub Pages and Vercel will rebuild in a minute or two."

If `git push` fails (offline, rejected), print git's message and the fact that the snapshot commit
exists locally and a plain `git push` will finish the publish.

### 4. Hooks: local on public routes, live in the editor

- The source is decided by **whether an `EditModeProvider` is above the component**: present
  means live backend (today's behaviour, unchanged). Absent means the snapshot.
  Expose this from `EditModeContext.jsx` (for example `useIsLiveContent()` returning
  `useContext(EditModeContext) !== null`), so it does not depend on auth state.
- Snapshot path: `usePortfolioContent()` / `useProjects()` return the snapshot data synchronously
  with `loading: false, refreshing: false, error: null`, and **make no network request**. The
  mutator functions still exist (same return shape) but are never reachable on public routes,
  since no edit UI renders there.
- Live path: exactly the current `useContent` + `store.js` behaviour.
- `usePlayContent` needs no change of its own: it composes the two hooks, so Play preview
  (`/play`, public) and the applied-preset site read the snapshot automatically.
- The snapshot is imported statically (`import snapshot from "./snapshot.json"`) so it ships in
  the bundle with zero extra requests.

### 5. Remove the content fallbacks

With real content always present at first render, the hardcoded fallback arrays/objects that
stood in for DB data (`FALLBACK_SKILLS`, `usePlayContent`'s `FALLBACK`, and similar in the
other sections) are removed, along with "has DB data?" branches.

In the editor (live path), the fallback's old job (covering the cold start) goes to the snapshot:
**both** live cache keys (`portfolio-content` and `projects`) are seeded in `store.js` with the
snapshot before the first live fetch. The editor opens instantly on last-published content and
updates to live. (Builder's note, my call: this replaces the editor's Projects skeleton. A
seeded key never shows it.)

Guarding against editing stale values (an anti-goal):
- Track, per key, whether a **live** fetch has succeeded at least once (separate from "cache has
  data", because the seeded cache always has data and `useContent` hides errors when a cache
  exists).
- Until both keys have loaded live, edit controls in `/admin/edit` are disabled, and the toolbar
  shows "Loading latest…".
- If the first live fetch fails, controls stay disabled, and the toolbar shows "Couldn't load the
  latest content. Editing is off." with a Retry button. Never allow editing on top of the snapshot.

### 6. "Not published yet" reminder in admin

- In the `/admin/edit` toolbar (and as a small card on the admin Dashboard), once live data has
  loaded: compare live `content` + `projects` against the bundled snapshot. If different, show:
  "You have edits that aren't on the public site yet. Run `npm run deploy` to publish."
- **Normalise before comparing** (my call, from review): PATCH and create responses cached during
  an editing session carry fields the public GETs strip (`archivedAt`, `updatedAt`, `createdAt`,
  `updatedBy`, `__v`, `_id`). Run both sides through one `toPublicShape()` helper that applies the
  same stripping as the backend's `getAllPublicContent` / `getPublicProjects` (and drops archived
  items), then deep-compare. Otherwise the banner sticks after an edit is undone.
- **The Dashboard has no `EditModeProvider`**, so the hooks there return the snapshot. The
  Dashboard card makes its own explicit live fetch (`fetchAllContent` + `fetchProjects` from
  `services/contentApi.js`) and compares that. The editor reuses its live cache.
- No backend change.
- The bundled snapshot an admin compares against is whatever build they're viewing, so after a
  publish the banner clears once the new build is live and the page is reloaded.

### 7. Vercel

- `vite.config.js`: `base: process.env.VERCEL ? "/" : "/portfolio-Nales/"` (Vercel sets
  `VERCEL=1` during its builds). Everything already resolves assets via `import.meta.env.BASE_URL`.
- `HashRouter` means no SPA rewrites are needed.
- Owner's manual steps (documented in README, not automated):
  1. In Vercel, import the GitHub repo `portfolio-Nales`. Framework: Vite, build `npm run build`,
     output `dist`, production branch `main`.
  2. On Render, add the Vercel production URL to `ALLOWED_ORIGINS` (comma-separated), so admin
     login, the contact form, analytics and Insights work there.
  3. If `VITE_API_URL` is set anywhere for GitHub builds, set the same in Vercel's env vars
     (today the code falls back to the Render URL, so nothing is required).
- Both sites build from the same commit, so one push updates both.

### 8. Docs

Update `README.md` (currently the Vite template): what the project is, the edit-then-
`npm run deploy` workflow, what `snapshot.json` is (and "don't hand-edit it; edit in admin and
publish"), and the Vercel setup steps.

## What stays on the backend from public pages

- `POST /api/contact` (contact form): unchanged.
- Analytics tracker (`src/analytics/tracker.js`): unchanged, fire-and-forget.
- `sections/Insights.jsx` → `GET /api/analytics/public`: unchanged (live numbers). It already
  loads independently and doesn't block the page.

## Verification

- With the network blocked to the Render host, every public route (`/`, `/projects`, `/about`,
  `/certificates`, `/contact`, `/play`, and the site with a preset applied) renders full content.
  Devtools shows no `/api/content` or `/api/projects` request on public routes.
- `/admin/edit` still loads live data, edits save, and the "not published" banner appears after an
  edit and is gone after `npm run deploy` plus a reload of the new build.
- `npm run sync-content` against an unreachable or erroring backend exits non-zero and leaves
  `snapshot.json` byte-identical.
- `npm run deploy` with an unrelated modified file leaves that file uncommitted.
- `npm run build` with `VERCEL=1` produces asset URLs rooted at `/`. Without it, at `/portfolio-Nales/`.
- `npm run lint` passes.

## Working-tree note

`src/sections/Journey.jsx` has the owner's uncommitted design changes. The fallback removal
touches that file: keep those changes intact, and don't commit anything as part of this work
unless the owner asks. (`scripts/deploy.mjs` path-limits its own commit to `snapshot.json`.)

## Left to the builder

- Exact retry/backoff numbers in the sync script (within the ~2 min budget).
- Where precisely the Dashboard reminder card sits.
- Whether the shared "compare live vs snapshot" helper lives in `src/content/` (suggested).
- Naming of the context helper (`useIsLiveContent` is a suggestion).
