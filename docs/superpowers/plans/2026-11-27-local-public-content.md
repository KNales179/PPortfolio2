> **Superseded on 2026-11-29** by [the portfolio rework design](../specs/2026-11-29-portfolio-rework-design.md), §12. The public site no longer uses the backend, so the snapshot and `npm run deploy` aren't needed.

# Local Public Content (and Vercel) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Public portfolio pages render from a bundled `snapshot.json` with no backend reads. The admin editor stays live. `npm run deploy` publishes. The site builds for both GitHub Pages and Vercel.

**Architecture:** A pure `publicShape.js` module defines the public content shape and the comparison logic. It is shared by a Node sync script (writes `src/content/snapshot.json`), a Node deploy script (sync, path-limited commit, push), and the browser. The two content hooks pick their source from context: inside `EditModeProvider` they use the live SWR cache (seeded with the snapshot, editing gated on the first live success), and everywhere else they return the snapshot synchronously.

**Tech Stack:** React 19, Vite 8, Tailwind v4, Node 24 (built-in `fetch`, `node:test`). No new dependencies. `gh-pages` is removed.

**Spec:** `docs/superpowers/specs/2026-11-27-local-public-content-design.md` (read it first; this plan argues from it).

## Global Constraints

- No new npm dependencies. Tests use Node's built-in `node:test` + `node:assert/strict`, run by `npm test` (`node --test`).
- No network reads of `/api/content` or `/api/projects` on public routes (anything not under `EditModeProvider`, or the admin Dashboard card).
- API base everywhere: `process.env.VITE_API_URL || "https://portfolio-nales-backend.onrender.com"` (Node) / `import.meta.env.VITE_API_URL || "https://portfolio-nales-backend.onrender.com"` (browser).
- Snapshot file: `src/content/snapshot.json`, shape `{ "content": {skills, journey, awards, hobbies, certificates, contactLinks, strengths, text}, "projects": [...] }`, `JSON.stringify(value, null, 2) + "\n"`, no timestamp.
- Exact user-facing copy:
  - Unpublished: `You have edits that aren't on the public site yet. Run npm run deploy to publish.`
  - Loading: `Loading latest…`
  - Load failure: `Couldn't load the latest content. Editing is off.` plus a `Retry` button
  - Sync waiting line: `Waiting for the backend to wake up…`
  - No change: `No content changes since last publish.`
  - After push: `Pushed. GitHub Pages and Vercel will rebuild in a minute or two.`
  - Commit message: `Publish content snapshot`
- Styling (owner's standing preferences): admin UI uses the existing `work-panel` / `--border` / `--card` / `--muted` tokens. Square corners, hairline borders, restrained purple. Don't edit existing tokens or global rules in `src/index.css`.
- `src/sections/Journey.jsx` has the owner's **uncommitted** changes. Edit around them, and never stage or commit that file.
- Commits: only if the owner approves at handoff. Then commit on branch `local-public-content` (never `main`, never push, since pushing `main` deploys). Skip `Journey.jsx` in every `git add`.
- Lint: `npm run lint` already reports 18 pre-existing problems. The bar is **no new problems in files this plan touches**.

## Review Focus

1. **Render asleep or slow during `npm run deploy`:** the script should print the waiting line, keep retrying for up to 2 minutes, then fail with a clear message and leave `snapshot.json` byte-identical (Task 2 test `gives up after the deadline and leaves the file untouched`).
2. **Backend answers 200 but with a partial or empty payload** (a DB hiccup returns `projects: []`, or a missing collection): reject it and don't overwrite (Task 2 tests `rejects empty projects`, `rejects missing collection`).
3. **The owner has other staged or unstaged work, or a never-committed snapshot, when running deploy:** only `snapshot.json` is committed, and an untracked snapshot still gets added (Task 3 tests `commits only the snapshot path`, `adds an untracked snapshot`).
4. **Editor opened while the backend is down:** edit controls stay off, with the failure line and Retry. The owner never edits on top of the snapshot (Task 4 manual check with an unreachable `VITE_API_URL`).
5. **PATCH responses in the editor's cache carry admin-only fields** (`archivedAt`, `updatedAt`, `createdAt`, `updatedBy`, `__v`, `_id`), or an item was archived: no false "unpublished" banner when live content matches the snapshot (Task 1 tests `ignores admin-only fields`, `drops archived items`).

---

### Task 1: Public shape and comparison module

**Files:**
- Create: `src/content/publicShape.js`
- Test: `src/content/publicShape.test.js`
- Modify: `package.json` (add `"test": "node --test"`)

**Interfaces:**
- Produces (pure ESM, no React/Vite imports, so Node scripts can import it):
  - `CONTENT_COLLECTIONS: string[]` = `["skills","journey","awards","hobbies","certificates","contactLinks","strengths"]`
  - `PROJECT_FIELDS: string[]` = `["id","slug","name","type","description","layout","status","github","liveLink","demoLink","image","technologies","notes","descriptions","order"]` (mirrors backend `publicProject` in `portfolio-Nales-Backend/backend/src/controllers/projectController.js`)
  - `toPublicSnapshot({ content, projects }) -> { content, projects }`: for each collection, drop items with a truthy `archivedAt`. Each item gets `id = String(item.id ?? item._id)`, and `_id, __v, archivedAt, updatedBy, updatedAt, createdAt` are removed. Projects: same archived filter, then pick only `PROJECT_FIELDS` (with `id` normalised the same way, absent fields omitted). `text` is passed through as `{ ...text }`. Missing collections become `[]`, missing `text` becomes `{}`.
  - `stableStringify(value) -> string`: JSON with object keys sorted recursively. Array order is preserved.
  - `isSameAsSnapshot(live, snapshot) -> boolean`: `stableStringify(toPublicSnapshot(live)) === stableStringify(toPublicSnapshot(snapshot))`.

- [ ] **Step 1: Write failing tests** in `src/content/publicShape.test.js` (`import { test } from "node:test"; import assert from "node:assert/strict";`):
  - `ignores admin-only fields`: a live project `{ _id: "a1", name: "X", order: 1, archivedAt: null, updatedAt: "2026-01-01", createdAt: "2026-01-01" }` and a skill `{ id: "s1", name: "React", __v: 0, updatedBy: "u" }` vs a snapshot with project `{ id: "a1", name: "X", order: 1 }` and skill `{ id: "s1", name: "React" }`. Then `isSameAsSnapshot` returns `true`.
  - `drops archived items`: live awards `[{ id: "w1", title: "A" }, { id: "w2", title: "B", archivedAt: "2026-02-02" }]` vs snapshot awards `[{ id: "w1", title: "A" }]`. Expect `true`.
  - `detects a real edit`: same as the first test, but the live project has `name: "Y"`. Expect `false`.
  - `key order does not matter, array order does`: `{a:1,b:2}` vs `{b:2,a:1}` gives `true`. Swapping two skills gives `false`.
  - `fills missing collections`: `toPublicSnapshot({ content: { text: { hero: { name: "I" } } }, projects: [] }).content.skills` deep-equals `[]`, and `.text.hero.name === "I"`.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `src/content/publicShape.js` per the Interfaces block. Add `"test": "node --test"` to `package.json` scripts.
- [ ] **Step 4: Run** `npm test`. Expected: 5 passing.
- [ ] **Step 5: Commit** (if approved): `git add src/content/publicShape.js src/content/publicShape.test.js package.json` then `git commit -m "Add public content shape and snapshot comparison"`.

---

### Task 2: Sync script and the initial snapshot

**Files:**
- Create: `scripts/sync-content.mjs`
- Test: `scripts/sync-content.test.mjs`
- Create (generated): `src/content/snapshot.json`
- Modify: `package.json` (add `"sync-content": "node scripts/sync-content.mjs"`)

**Interfaces:**
- Consumes: `toPublicSnapshot`, `CONTENT_COLLECTIONS` from `../src/content/publicShape.js`.
- Produces: `export async function syncContent({ apiBase, outFile, fetchImpl = fetch, sleep = (ms) => new Promise(r => setTimeout(r, ms)), deadlineMs = 120000, now = Date.now, log = console.log }) -> Promise<{ changed: boolean, counts: Record<string, number> }>`. It throws an `Error` on failure (file untouched). The CLI (when run directly, detected with `import.meta.url === pathToFileURL(process.argv[1]).href`) uses `apiBase` from the Global Constraints and `outFile = src/content/snapshot.json` resolved from the repo root, prints counts and `changed`, and calls `process.exit(1)` with the error message on failure.
- Behaviour:
  - GET `${apiBase}/api/content` and `${apiBase}/api/projects`, each with `signal: AbortSignal.timeout(30000)`.
  - Retry on network error, timeout or HTTP ≥ 500, with backoff of 2s, 4s, 8s, then 10s, until `deadlineMs` from start. Log `Waiting for the backend to wake up…` once, on the first retry. HTTP 4xx fails immediately.
  - Validate: both bodies have `success === true`. `data` of content has every `CONTENT_COLLECTIONS` key as an array, and `text` as a non-null, non-array object. `data.projects` is a non-empty array.
  - Build `toPublicSnapshot({ content: data, projects })` and serialise per Global Constraints. `changed` is whether the text differs from the existing file (a missing file counts as changed).
  - Write `outFile + ".tmp"`, then `fs.rename` it over `outFile`. Skip writing when unchanged.
  - `counts`: length of each collection plus `projects`.

- [ ] **Step 1: Write failing tests** in `scripts/sync-content.test.mjs`, using a temp dir (`fs.mkdtemp(os.tmpdir())`), a fake `fetchImpl` returning `new Response(JSON.stringify(body), { status })`, `sleep = async () => {}`, and a fake `now` that advances 10s per call:
  - `writes a valid snapshot`: valid bodies (one item per collection, 2 projects) give `changed === true`, and the file parses to `{ content, projects }` with `projects.length === 2`.
  - `unchanged on second run`: run twice with the same bodies. The second returns `changed === false`.
  - `rejects empty projects`: projects body `{ success: true, data: { projects: [] } }` makes it throw, and a pre-existing file's bytes stay identical.
  - `rejects missing collection`: content without `strengths` makes it throw, file identical.
  - `retries 503 then succeeds`: first content call returns 503, then 200. It resolves, and `log` was called with `Waiting for the backend to wake up…`.
  - `gives up after the deadline and leaves the file untouched`: always 503 makes it throw, file identical.
  - `fails fast on 404`: the content call returns 404 once. It throws, and the fake fetch was called exactly once for content.
- [ ] **Step 2: Run** `npm test`. Expected: the new tests fail (module not found).
- [ ] **Step 3: Implement** `scripts/sync-content.mjs` per the Interfaces block, and add the `sync-content` script.
- [ ] **Step 4: Run** `npm test`. Expected: all pass.
- [ ] **Step 5: Generate the real snapshot:** run `npm run sync-content`. Expected: counts printed, all seven collections non-empty and `projects: 9` (the reviewer observed 9 on 2026-11-27; any non-zero count is fine), `src/content/snapshot.json` created. Open it and confirm image fields look like `projects/TodaGo.jpg` or Cloudinary URLs.
- [ ] **Step 6: Commit** (if approved): `git add scripts/sync-content.mjs scripts/sync-content.test.mjs src/content/snapshot.json package.json` then `git commit -m "Add content sync script and initial snapshot"`.

---

### Task 3: Deploy command

**Files:**
- Create: `scripts/deploy.mjs`
- Test: `scripts/deploy.test.mjs`
- Modify: `package.json`: replace `"predeploy"` and `"deploy"` with `"deploy": "node scripts/deploy.mjs"`. Run `npm uninstall gh-pages`.

**Interfaces:**
- Consumes: `syncContent` from `./sync-content.mjs`.
- Produces: `export async function deploy({ git, sync, log = console.log }) -> Promise<void>`, where `git(args: string[]) -> { status: number, stdout: string, stderr: string }` and `sync() -> Promise<{changed, counts}>`. The CLI wires `git` to `spawnSync("git", args, { encoding: "utf8" })` and `sync` to `syncContent` with CLI defaults. It exits 1 on throw.
- Behaviour, in order:
  1. `git(["rev-parse","--abbrev-ref","HEAD"])`. If the trimmed stdout isn't `main`, throw `Run npm run deploy from main (you are on <branch>). Switch with: git checkout main`, without calling sync.
  2. `await sync()`. Errors propagate.
  3. `git(["status","--porcelain","--","src/content/snapshot.json"])`. If stdout is non-empty, run `git(["add","--","src/content/snapshot.json"])` then `git(["commit","-m","Publish content snapshot","--","src/content/snapshot.json"])`. Otherwise log `No content changes since last publish.`
  4. `git(["push"])`. If status ≠ 0, throw an error containing git's stderr and `The snapshot commit is saved locally — run git push to finish publishing.` On success, log `Pushed. GitHub Pages and Vercel will rebuild in a minute or two.`

- [ ] **Step 1: Write failing tests** in `scripts/deploy.test.mjs` with a fake `git` that records calls and returns scripted results:
  - `refuses off main`: HEAD is `feature`, so it rejects with a message containing `git checkout main`, and `sync` is never called.
  - `commits only the snapshot path`: status stdout ` M src/content/snapshot.json` means the recorded calls include exactly `["commit","-m","Publish content snapshot","--","src/content/snapshot.json"]`, and no call contains `-a`, `.` or `Journey.jsx`.
  - `adds an untracked snapshot`: status stdout `?? src/content/snapshot.json` means `["add","--","src/content/snapshot.json"]` is recorded before the commit.
  - `no changes still pushes`: empty status means no commit call, `log` got `No content changes since last publish.`, and the last call is `["push"]`.
  - `push failure explains how to finish`: push returns `{ status: 1, stderr: "rejected" }`, so it rejects with a message containing `rejected` and `run git push to finish publishing`.
- [ ] **Step 2: Run** `npm test`. Expected: the new tests fail.
- [ ] **Step 3: Implement** `scripts/deploy.mjs`, update the scripts, and uninstall `gh-pages`.
- [ ] **Step 4: Run** `npm test`. Expected: all pass. Run `grep -n gh-pages package.json`. Expected: no output.
- [ ] **Step 5: Commit** (if approved): `git add scripts/deploy.mjs scripts/deploy.test.mjs package.json package-lock.json` then `git commit -m "Replace gh-pages deploy with snapshot publish command"`.

---

### Task 4: Hooks read the snapshot on public routes, live in the editor

**Files:**
- Create: `src/content/keys.js`
- Modify: `src/content/store.js`, `src/content/useContent.js`, `src/content/usePortfolioContent.js`, `src/content/useProjects.js`, `src/context/EditModeContext.jsx`

**Interfaces:**
- `src/content/keys.js`: `export const CONTENT_KEY = "portfolio-content"; export const PROJECTS_KEY = "projects";` (both hooks switch to these constants).
- `src/content/store.js` adds:
  - `getLiveStatus(key) -> "idle" | "loading" | "ready" | "error"` (default `"idle"`)
  - `subscribeStatus(key, fn) -> unsubscribe`
  - `primeLive(key, fetcher, initial) -> Promise<void>`: if there's no cache for `key`, `setCache(key, initial)`. It remembers `fetcher` for the key. If the status isn't `"ready"`, it sets `"loading"`. Then `fetchOnce(key, fetcher)`: on success the status becomes `"ready"`, and on failure it becomes `"error"` unless already `"ready"` (a failed background refresh after success keeps `"ready"`). It never throws.
  - `retryLive(key) -> Promise<void>`: re-runs `primeLive` with the remembered fetcher.
- `src/content/useContent.js`: the signature becomes `useContent(key, fetcher, { live, initial })` and the return shape is unchanged: `{ data, loading, error, refreshing }`.
  - `live === false`: returns `{ data: initial, loading: false, error: null, refreshing: false }`. No effect does any work (keep the hook calls unconditional, and guard inside the effect).
  - `live === true`: state starts at `getCached(key)?.data ?? initial` with `loading: false`, subscribes, and calls `primeLive(key, fetcher, initial)` in the effect. `refreshing` is true while the status is `"loading"`, and `error` is set when the status is `"error"`.
  - Also export `useLiveStatus(key) -> status`, subscribed via `subscribeStatus`.
- `src/context/EditModeContext.jsx`:
  - `export const useIsLiveContent = () => useContext(EditModeContext) !== null` (with the same `eslint-disable-next-line react-refresh/only-export-components` the file already uses).
  - In `EditModeProvider`, a mount effect calls `primeLive(CONTENT_KEY, fetchAllContent, bundled.content)` and `primeLive(PROJECTS_KEY, fetchProjects, bundled.projects)` (`bundled` = `import bundled from "../content/snapshot.json"`). This is so both keys go live whichever section tab is open.
  - Context value: `{ canEdit, editing: canEdit && contentStatus === "ready" && projectsStatus === "ready", liveStatus: <"loading"|"ready"|"error" combined: "error" if either is error, "ready" if both ready, else "loading">, retry: () => { retryLive(CONTENT_KEY); retryLive(PROJECTS_KEY); } }`. Every edit control already gates on `useEditMode().editing`, so this alone disables editing until the data is live.
- `usePortfolioContent()` / `useProjects()`: call `useIsLiveContent()` and pass `{ live, initial: bundled.content }` / `{ live, initial: bundled.projects }` to `useContent`. Mutators stay unchanged. In the projects hook, `mutate` callbacks keep `(list || [])`.

- [ ] **Step 1: Implement** the Interfaces above. `npm test` must still pass (no test imports these React files).
- [ ] **Step 2: Build check:** run `npm run build`. Expected: success.
- [ ] **Step 3: Offline public check:** run (Bash) `VITE_API_URL=http://127.0.0.1:9 npm run build` then `npm run preview`, and open the printed URL. Visit `#/`, `#/projects`, `#/about`, `#/certificates`, `#/contact`, `#/play`, then apply a preset on `/play` and revisit `#/`. Expected: every page shows the real content from `snapshot.json` immediately. Devtools Network shows no request to `/api/content` or `/api/projects` (analytics/insights calls to 127.0.0.1:9 failing is expected).
- [ ] **Step 4: Offline editor check** (same preview, sign-in needs the real backend, so instead temporarily log `useEditMode()` or inspect React state): with an unreachable API, `/admin/edit` would render the snapshot with `editing === false` and `liveStatus === "error"`. Confirm by reading the code path. The visible toolbar copy for this state arrives in Task 6, and the end-to-end check is in Task 6 Step 4.
- [ ] **Step 5: Lint:** `npx eslint src/content src/context/EditModeContext.jsx`. Expected: no problems.
- [ ] **Step 6: Commit** (if approved): `git add src/content/keys.js src/content/store.js src/content/useContent.js src/content/usePortfolioContent.js src/content/useProjects.js src/context/EditModeContext.jsx` then `git commit -m "Read bundled snapshot on public routes; editor stays live"`.

---

### Task 5: Remove the content fallbacks

**Files:**
- Modify: `src/sections/About.jsx` (`FALLBACK_STRENGTHS`, `hasStrengths`), `src/sections/Awards.jsx` (`FALLBACK_AWARDS`, `hasAwards`), `src/sections/Contact.jsx` (`FALLBACK_CONTACTS`, `hasContacts`), `src/sections/Journey.jsx` (`FALLBACK_MILESTONES`, `hasMilestones`; **owner's uncommitted edits, don't stage**), `src/sections/Skills.jsx` (`FALLBACK_SKILLS`, `hasSkills`), `src/pages/Contact.jsx` (`FALLBACK_CONTACTS`, `hasContacts`), `src/play/content/usePlayContent.js` (`FALLBACK`), `src/pages/Projects.jsx` (the `loading && projects.length === 0` skeleton branch)

**Interfaces:**
- Consumes: Task 4's hooks (data is always present at first render).
- Each section reads its collection directly (`content.skills`, and so on). Where a `hasX` flag also gated edit affordances (Skills lines ~302, 321, 330: `hasSkills ? saveIcon(...) : undefined`, `{hasSkills && (...)}`), drop the condition so the affordance shows whenever `editing` is on. The edit components already hide themselves on public routes.
- `usePlayContent`: build `hero`/`about` from `content.text.hero` / `content.text.about` without the default object. Keep its returned shape, and its `loading` becomes `false` naturally.
- Leave inline per-field string defaults (for example `text.hero?.role || "…"`) alone. They're harmless and out of scope.

- [ ] **Step 1: Before editing `Journey.jsx`:** run (Bash) `git diff src/sections/Journey.jsx > "$TEMP/journey-owner.diff"` (save the owner's changes for reference) and keep them intact while removing only the fallback.
- [ ] **Step 2: Implement** the removals.
- [ ] **Step 3: Verify:** run `grep -rn "FALLBACK" src/sections src/pages/Contact.jsx src/play/content`. Expected: no output. Run `npm run build`. Expected: success. Run `git diff src/sections/Journey.jsx` and confirm the owner's earlier changes are still present.
- [ ] **Step 4: Visual check:** repeat Task 4 Step 3 (offline preview). Expected: identical content, no flash, Skills/Awards/Journey/About/Contact all populated.
- [ ] **Step 5: Lint** the touched files. Expected: no new problems.
- [ ] **Step 6: Commit** (if approved): stage the touched files **except** `src/sections/Journey.jsx`, then `git commit -m "Remove hardcoded content fallbacks"`. Tell the owner Journey.jsx holds both their edits and the fallback removal, uncommitted.

---

### Task 6: Publish status in the editor and on the Dashboard

**Files:**
- Create: `src/components/admin/PublishStatus.jsx`
- Modify: `src/pages/admin/dashboard/EditPortfolio.jsx` (toolbar), `src/pages/admin/dashboard/Dashboard.jsx` (add the card)

**Interfaces:**
- Consumes: `isSameAsSnapshot` (Task 1), `useEditMode()` with `liveStatus`/`retry` (Task 4), `usePortfolioContent`/`useProjects` (live inside the provider), `fetchAllContent`/`fetchProjects` from `src/services/contentApi.js`, and `bundled` from `src/content/snapshot.json`.
- Produces from `PublishStatus.jsx`:
  - `PublishNotice({ status, unpublished, onRetry })`, presentational. `status: "loading"|"ready"|"error"`. Renders `Loading latest…` for loading, `Couldn't load the latest content. Editing is off.` plus a `Retry` button (calls `onRetry`) for error, the unpublished copy when `status === "ready" && unpublished`, and nothing otherwise. Use a compact inline style for the toolbar.
  - `PublishStatusCard()`, for the Dashboard. On mount it fetches `fetchAllContent()` + `fetchProjects()` directly (not through the store), computes `unpublished = !isSameAsSnapshot({ content, projects }, bundled)`, and renders a `work-panel` card titled `Public site`. The body is `PublishNotice` (with retry re-running the fetch), or `Public site is up to date.` when ready and not unpublished.
- `EditPortfolio.jsx`: the toolbar element must sit **inside** `EditModeProvider`, so extract the toolbar into an inner `EditToolbar` component that calls the hooks. Replace the hint text `Double-click any text to edit — changes save live` with `Double-click any text to edit — saves go to the database; npm run deploy publishes`. Add `PublishNotice` with `status = liveStatus`, `unpublished = !isSameAsSnapshot({ content, projects }, bundled)` (memoised on `content`/`projects`), and `onRetry = retry`.

- [ ] **Step 1: Implement** `PublishStatus.jsx`, the toolbar changes, and the Dashboard card (place it near the top of the Dashboard's main content; exact position is the builder's call).
- [ ] **Step 2: Build:** `npm run build`. Expected: success.
- [ ] **Step 3: Live check** (`npm run dev`, real backend): sign in and open `/admin/edit`. Expected: briefly `Loading latest…`, then nothing (if the snapshot is current) and editing enabled. Edit a field, and the unpublished line appears. Undo the edit back to the original text, and the line disappears (proves normalisation). Open `/admin/dashboard`: the card shows the matching state.
- [ ] **Step 4: Failure check:** while signed in on dev, block `portfolio-nales-backend.onrender.com` in devtools (Network → Block request URL) and reload `/admin/edit`. Expected: snapshot content visible, no edit affordances on hover or double-click, the toolbar shows the failure line with `Retry`, and after unblocking, Retry enables editing.
- [ ] **Step 5: Lint** touched files. Expected: no new problems.
- [ ] **Step 6: Commit** (if approved): `git add src/components/admin/PublishStatus.jsx src/pages/admin/dashboard/EditPortfolio.jsx src/pages/admin/dashboard/Dashboard.jsx` then `git commit -m "Show publish status in editor and dashboard"`.

---

### Task 7: Vercel build base and README

**Files:**
- Modify: `vite.config.js`, `README.md`

**Interfaces:**
- `vite.config.js`: `base: process.env.VERCEL ? "/" : "/portfolio-Nales/"`.
- `README.md` replaces the Vite template text with: what the project is (portfolio + admin, backend in `portfolio-Nales-Backend`); **Publishing content**: edit in `/admin/edit`, then `npm run deploy` (what it does, in the spec's 5 steps). Pushing `main` deploys code changes to GitHub Pages and Vercel; **`src/content/snapshot.json`**: generated, don't hand-edit, refresh with `npm run sync-content`; **Vercel setup** (the spec's 3 manual steps, verbatim intent: import repo with Vite / `npm run build` / `dist` / branch `main`; add the Vercel production URL to Render's `ALLOWED_ORIGINS`; mirror `VITE_API_URL` only if one is set); **Tests**: `npm test`.

- [ ] **Step 1: Implement** both.
- [ ] **Step 2: Verify the base:** run `npm run build`, then `grep -o 'src="[^"]*assets' dist/index.html`. Expected: `src="/portfolio-Nales/assets`. Then (Bash) `VERCEL=1 npm run build` and the same grep. Expected: `src="/assets`. Rebuild once more without `VERCEL` so `dist/` matches GitHub Pages.
- [ ] **Step 3: Commit** (if approved): `git add vite.config.js README.md` then `git commit -m "Support Vercel builds; document publish workflow"`.

---

### Final verification

- [ ] `npm test`: all pass.
- [ ] `npm run build`: success.
- [ ] Task 4 Step 3 offline preview re-run on the final build: every public route shows full content, no content API calls.
- [ ] `npm run lint`: no problems beyond the 18 pre-existing ones.
- [ ] `git status`: `Journey.jsx` still modified and uncommitted, and nothing else unexpected.
- [ ] Do **not** run `npm run deploy` (it pushes `main` and publishes). Leave that to the owner.
