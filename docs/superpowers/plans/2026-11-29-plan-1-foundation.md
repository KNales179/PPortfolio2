# Plan 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Public pages read their content from files in the repository instead of the Render backend. The admin content editor is retired, and one push deploys to both GitHub Pages and Vercel.

**Architecture:**
- **One-time export.** A script copies `/api/content` and `/api/projects` into `src/content/data/*.json`.
- **Same hooks, new source.** The two content hooks keep their names and return keys but serve those files, so no page or section changes. Their editing functions now reject with a "retired" message.
- **Build check.** A `prebuild` step validates the files before every build, so a bad hand edit fails the build instead of breaking a page.
- **Base path.** Vite picks its base path from the host.

**Tech Stack:** React 19.2, Vite 8, Node 24 (`node --test`, global `fetch`), GitHub Actions to GitHub Pages, Vercel.

**Spec:** [`docs/superpowers/specs/2026-11-29-portfolio-rework-design.md`](../specs/2026-11-29-portfolio-rework-design.md): §3 (constraints, deploy) and §12 (content and admin).

## Global Constraints

**Where the work happens** (Ivhel, 2026-11-29)
- Work in place in `portfolio-Nales`, on the local branch `rework`. The old version is safe on GitHub, and the new version goes into a new repo that Ivhel creates later.
- No commits for now. Skip every "Commit" step below; Ivhel commits later, into the new repo.
- Never push. Pushing `main` from this folder deploys the old live site.
- Delete files with `git rm`, so each deletion is visible in `git status` and can be restored from the last commit.
- Don't edit `src/sections/Journey.jsx`. It carries Ivhel's unfinished edits, and Plan 4 redesigns it.
- Vercel waits until the new repo exists (Task 6).

**Must keep working**
- The public routes `/`, `/projects`, `/certificates`, `/about`, `/contact` and `/play` keep working and look exactly as they do today. This plan changes where content comes from, not how it looks.
- The admin keeps login, two-factor sign-in, the analytics dashboard, the Messages inbox, audit logs, settings, admin management and the Work System (`/admin/worklist`).

**Hosting and assets**
- The GitHub Pages base stays `/portfolio-Nales/`. Vercel builds with base `/`.
- Images on Cloudinary stay as plain URLs.
- Images in `public/` are written without a leading slash (`projects/TodaGo.jpg`). HashRouter keeps the page at the base path, so that form resolves on both hosts.

**Interfaces that must not change**
- `src/sections/Journey.jsx` (untouchable) destructures `content, updateItem, archiveItem, restoreItem, reorderItems, createItem` from `usePortfolioContent()`. The hook's return keys stay exactly as they are.

**Tests and lint**
- Tests run with `node --test` only. Add no test framework.
- `npm run lint` reports 18 problems today (15 errors, 3 warnings). Finish with no new ones.

## Review Focus

1. **Exporting while Render is asleep or half-awake.** The script waits and retries. It never writes a partial, empty or error-shaped file (Task 2: `fetchData` retry tests; `validateContent` rejects "every list is empty").
2. **A hand edit that breaks a file**: a deleted key, a list turned into an object, a missing or duplicate `id`. The build stops with a readable message, and the page still renders whatever is valid (Task 1: `toContent` tests; Task 2: `check-content` exits 1 on a broken file).
3. **A public page still asking Render for content.** It must never happen (Task 3: browser network check; the hooks no longer import `contentApi`).
4. **A wrong base path on one host,** which shows a blank page or asset 404s (Task 6, once the new repo exists: both builds' `index.html` checked for the right asset prefix).
5. **The résumé link pointing at an old admin upload on Cloudinary** instead of the PDF Ivhel edits in `public/` (Task 2: committed-files test asserts there is no `text.site.resumeUrl`; Task 3: `resumeHref` always returns the bundled file).

---

## File map

| File | Change | Job |
|---|---|---|
| `src/content/localContent.js` | create | Pure helpers: validate and normalise content and projects; the "retired" rejection |
| `src/content/localContent.test.mjs` | create | Tests for the helpers and for the committed data files |
| `scripts/export-content.mjs` | create | One-time copy from the Render API into the data files |
| `scripts/check-content.mjs` | create | Validates the data files; run by `prebuild` |
| `scripts/content-scripts.test.mjs` | create | Tests for both scripts |
| `src/content/data/content.json`, `projects.json` | create (generated) | The content, from now on |
| `src/content/data/README.md` | create | How Ivhel edits the files |
| `src/content/usePortfolioContent.js`, `useProjects.js` | rewrite | Serve the files; same return keys |
| `src/content/siteAssets.js` | modify | Résumé link is always the bundled PDF |
| `src/content/useContent.js`, `store.js` | delete | Only the old hooks used them |
| `src/App.jsx`, `src/components/admin/AdminSidebar.jsx`, `src/context/EditModeContext.jsx` | modify | Retire `/admin/edit` |
| `src/pages/admin/dashboard/EditPortfolio.jsx` | delete | The retired editor |
| `src/analytics/tracker.js`, `src/analytics/tracker.test.mjs` | modify, create | Record nothing from localhost |
| `vite.config.js` | modify (Task 6, later) | Base path per host |
| `package.json` | modify | `test`, `export-content` and `prebuild` scripts |

`src/services/contentApi.js` stays for now. Three edit-mode files still import it (`pages/Projects.jsx`, `components/edit/CollectionControls.jsx`, `components/edit/useImageUpload.js`). Their calls only run in edit mode, which nothing can turn on after Task 4. Plan 4 deletes them along with the `Editable*` code.

---

### Task 1: Content helpers

**Files:**
- Create: `src/content/localContent.js`
- Test: `src/content/localContent.test.mjs`
- Modify: `package.json` (scripts)

**Interfaces:**
- Consumes: nothing.
- Produces, all named exports of `src/content/localContent.js`:
  - `CONTENT_KEYS`: `["skills", "journey", "awards", "hobbies", "certificates", "contactLinks", "strengths"]` (the list keys; `text` is separate).
  - `EMPTY_CONTENT`: `{ skills: [], journey: [], awards: [], hobbies: [], certificates: [], contactLinks: [], strengths: [], text: {} }`.
  - `validateContent(data: unknown) -> string[]`: one readable problem per entry, `[]` when valid.
  - `validateProjects(list: unknown) -> string[]`: same.
  - `toContent(raw: unknown) -> Content`: always has every key of `EMPTY_CONTENT` and nothing else.
  - `toProjects(raw: unknown) -> object[]`.
  - `RETIRED_MESSAGE`: `"Editing content in the admin is retired. Edit src/content/data/*.json instead."`
  - `retired() -> Promise<never>`: rejects with `new Error(RETIRED_MESSAGE)`.

- [ ] **Step 1: Check the working branch**

Run: `git branch --show-current && git status --short`
Expected: `rework`, then ` M src/sections/Journey.jsx` and `?? docs/`, plus this plan's own changes as they land.

- [ ] **Step 2: Write the failing tests** in `src/content/localContent.test.mjs`

```js
import test from "node:test";
import assert from "node:assert/strict";
import {
    EMPTY_CONTENT, validateContent, validateProjects,
    toContent, toProjects, retired, RETIRED_MESSAGE,
} from "./localContent.js";

const sample = () => ({
    skills: [{ id: "s1" }], journey: [{ id: "j1" }], awards: [{ id: "a1" }],
    hobbies: [{ id: "h1" }], certificates: [{ id: "c1" }],
    contactLinks: [{ id: "l1" }], strengths: [{ id: "t1" }],
    text: { hero: {} },
});

test("validateContent accepts a complete payload", () => {
    assert.deepEqual(validateContent(sample()), []);
});

test("validateContent names a missing list", () => {
    const data = sample();
    delete data.journey;
    assert.deepEqual(validateContent(data), ["journey: missing"]);
});

test("validateContent rejects a list that is not an array", () => {
    assert.deepEqual(validateContent({ ...sample(), skills: {} }), ["skills: must be an array"]);
});

test("validateContent rejects items without an id and repeated ids", () => {
    const data = { ...sample(), awards: [{ title: "A" }, { id: "x" }, { id: "x" }] };
    assert.deepEqual(validateContent(data), [
        "awards[0]: needs a text id",
        'awards: id "x" is used twice',
    ]);
});

test("validateContent rejects text that is not an object", () => {
    assert.deepEqual(validateContent({ ...sample(), text: [] }), ["text: must be an object"]);
});

test("validateContent rejects an export where every list is empty", () => {
    assert.deepEqual(validateContent(structuredClone(EMPTY_CONTENT)), ["every list is empty"]);
});

test("validateContent rejects something that is not an object", () => {
    assert.deepEqual(validateContent(null), ["content: must be an object"]);
});

test("validateProjects needs at least one project with an id and a name", () => {
    assert.deepEqual(validateProjects("x"), ["projects: must be an array"]);
    assert.deepEqual(validateProjects([]), ["projects: none found"]);
    assert.deepEqual(validateProjects([{ id: "p1" }]), ["projects[0]: needs a name"]);
    assert.deepEqual(validateProjects([{ id: "p", name: "A" }, { id: "p", name: "B" }]), [
        'projects: id "p" is used twice',
    ]);
    assert.deepEqual(validateProjects([{ id: "p1", name: "FiCo" }]), []);
});

test("toContent fills every missing or broken key", () => {
    assert.deepEqual(toContent(undefined), EMPTY_CONTENT);
    assert.deepEqual(toContent({ skills: "oops" }).skills, []);
    assert.deepEqual(toContent({ text: [] }).text, {});
    assert.deepEqual(Object.keys(toContent({ extra: 1 })).sort(), Object.keys(EMPTY_CONTENT).sort());
    assert.deepEqual(toContent(sample()).journey, [{ id: "j1" }]);
});

test("toProjects always returns an array of objects", () => {
    assert.deepEqual(toProjects(null), []);
    assert.deepEqual(toProjects([{ id: "a" }, 3, null]), [{ id: "a" }]);
});

test("retired() rejects with the retirement message", async () => {
    await assert.rejects(retired(), { message: RETIRED_MESSAGE });
});
```

- [ ] **Step 3: Add the test script and watch the tests fail**

Set `"test": "node --test \"scripts/**/*.test.mjs\" \"src/**/*.test.mjs\""` in `package.json` `scripts`.

Run: `npm test`
Expected: FAIL with `Cannot find module …/src/content/localContent.js`.

- [ ] **Step 4: Implement `src/content/localContent.js`**

Rules the tests don't spell out:
- **Problem order:** a list's own problems come in item order, and the "used twice" line comes after the per-item lines.
- **Which keys get checked:** `validateContent` checks the `CONTENT_KEYS` in that order, then `text`.
- **What counts as an object:** "plain object" means non-null, `typeof "object"`, and not an array.
- **Valid ids:** an `id` is valid when it's a non-empty string. The exported ids are 24-character Mongo ObjectId strings, and new hand-written ids can be any unique string.
- **Copies:** `toContent` copies arrays shallowly. It doesn't deep-clone the items.

- [ ] **Step 5: Run the tests**

Run: `npm test`
Expected: PASS, 11 tests.

- [ ] **Step 6: Commit**

```bash
git add package.json src/content/localContent.js src/content/localContent.test.mjs
git commit -m "feat(content): add local content validators and normalisers"
```

---

### Task 2: Export the content once, and check it on every build

**Files:**
- Create:
  - `scripts/export-content.mjs`
  - `scripts/check-content.mjs`
  - `scripts/content-scripts.test.mjs`
  - `src/content/data/README.md`
- Create (generated): `src/content/data/content.json`, `src/content/data/projects.json`
- Modify:
  - `package.json` (scripts)
  - `src/content/localContent.test.mjs` (adds the committed-files test)

**Interfaces:**
- Consumes `validateContent` and `validateProjects` from Task 1.
- Produces, as named exports of `scripts/export-content.mjs`:
  - `fetchData(url, { attempts = 12, delayMs = 10000, fetchImpl = fetch } = {}) -> Promise<unknown>`.
    - GETs `url` and resolves with the response body's `data` field.
    - Retries when `fetchImpl` throws or the status isn't 2xx, because Render answers 502/503 or drops the connection while waking. That's 12 × 10 s, about 2 minutes.
    - Logs `waiting for the backend (attempt n/12)…` before each retry.
    - Finally rejects with `Error("Gave up on <url> after <attempts> attempts: <last reason>")`.
  - `prepareContent(data) -> { content, notes: string[] }`.
    - Returns a deep copy without `text.site.resumeUrl`.
    - When that URL was set, `notes` holds `Résumé was replaced in the admin: <url>. Download it over public/Nales_Ivhel_Resume.pdf if it is newer.`
  - `stableJson(value) -> string`: `JSON.stringify(value, null, 2) + "\n"`.
- `scripts/check-content.mjs [contentPath] [projectsPath]` is a CLI.
  - The paths default to `src/content/data/content.json` and `src/content/data/projects.json`.
  - It prints `content OK` / `projects OK`, or each problem prefixed with the file name.
  - It exits 1 on any problem, including unreadable or invalid JSON.

- [ ] **Step 1: Write the failing tests** in `scripts/content-scripts.test.mjs`

```js
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fetchData, prepareContent, stableJson } from "./export-content.mjs";

const ok = (data) => ({ ok: true, status: 200, json: async () => ({ success: true, data }) });

test("fetchData retries until the backend wakes", async () => {
    let calls = 0;
    const fetchImpl = async () => {
        calls += 1;
        if (calls < 3) throw new Error("ECONNRESET");
        return ok({ a: 1 });
    };
    assert.deepEqual(await fetchData("https://x/api/content", { fetchImpl, delayMs: 0 }), { a: 1 });
    assert.equal(calls, 3);
});

test("fetchData treats a 5xx as not awake yet", async () => {
    const replies = [{ ok: false, status: 503, json: async () => ({}) }, ok({ projects: [] })];
    const fetchImpl = async () => replies.shift();
    assert.deepEqual(await fetchData("https://x/api/projects", { fetchImpl, delayMs: 0 }), { projects: [] });
});

test("fetchData gives up after the last attempt", async () => {
    const fetchImpl = async () => ({ ok: false, status: 502, json: async () => ({}) });
    await assert.rejects(
        fetchData("https://x/api/projects", { fetchImpl, attempts: 2, delayMs: 0 }),
        /Gave up on https:\/\/x\/api\/projects after 2 attempts/,
    );
});

test("prepareContent drops the uploaded résumé URL and reports it", () => {
    const input = { text: { site: { resumeUrl: "https://res.cloudinary.com/r.pdf", other: 1 } } };
    const { content, notes } = prepareContent(input);
    assert.deepEqual(content.text.site, { other: 1 });
    assert.equal(input.text.site.resumeUrl, "https://res.cloudinary.com/r.pdf"); // input untouched
    assert.equal(notes.length, 1);
    assert.match(notes[0], /https:\/\/res\.cloudinary\.com\/r\.pdf/);
});

test("prepareContent leaves content without a résumé URL alone", () => {
    assert.deepEqual(prepareContent({ text: { hero: { role: "Dev" } } }).notes, []);
});

test("stableJson uses two spaces and ends with a newline", () => {
    assert.equal(stableJson({ a: [1] }), '{\n  "a": [\n    1\n  ]\n}\n');
});

test("check-content fails on a broken file and names the problem", () => {
    const dir = mkdtempSync(join(tmpdir(), "content-"));
    const content = join(dir, "content.json");
    const projects = join(dir, "projects.json");
    writeFileSync(content, "{}");
    writeFileSync(projects, '[{"id":"p1","name":"FiCo"}]');
    const run = spawnSync(process.execPath, ["scripts/check-content.mjs", content, projects], { encoding: "utf8" });
    assert.equal(run.status, 1);
    assert.match(run.stdout + run.stderr, /skills: missing/);
});
```

- [ ] **Step 2: Run them to watch them fail**

Run: `npm test`
Expected: FAIL with `Cannot find module …/scripts/export-content.mjs`.

- [ ] **Step 3: Implement `scripts/export-content.mjs` and `scripts/check-content.mjs`**

How `export-content.mjs` works:
- **Main only when run directly.** It runs `main()` only when executed directly: `import.meta.url === pathToFileURL(process.argv[1]).href`.
- **Where it reads.** `main()` reads `API_URL` from the environment, defaulting to `https://portfolio-nales-backend.onrender.com`. It awaits `fetchData(\`${API_URL}/api/content\`)` and `fetchData(\`${API_URL}/api/projects\`)`; the projects list is the `.projects` field of the second result.
- **Validation.** It runs `prepareContent`, `validateContent` and `validateProjects`. On any problem it prints each one and sets exit code 1, having written nothing.
- **Writing.** Otherwise it writes both files with `stableJson`. Each write goes to `<file>.tmp` first and is then renamed over the target, so an interrupted run never leaves half a file.
- **Report.** It prints one count line per list, the project count, and any notes.

`check-content.mjs` reuses the validators. It never imports anything from `src/` that touches `import.meta.env`.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS, 18 tests.

- [ ] **Step 5: Run the export**

Run: `node scripts/export-content.mjs`
Expected:
- A few `waiting for the backend…` lines if Render is asleep.
- Then counts such as `skills: 6` … `projects: 7`.
- Exit code 0.
- Both files now exist under `src/content/data/`.

- [ ] **Step 6: Settle the résumé, if a note was printed**
1. Download the URL from the note into the scratchpad.
2. Compare it with `public/Nales_Ivhel_Resume.pdf` using `sha256sum` and the file sizes.
3. If they differ, show Ivhel both sizes and ask which one is current. It's their résumé, so replace `public/Nales_Ivhel_Resume.pdf` only on a yes.

- [ ] **Step 7: Spot-check the export against the live site**

Open https://knales179.github.io/portfolio-Nales/ and confirm:
- The number of projects on `#/projects` equals the length of `projects.json`.
- The first certificate title and the hero role in `content.json` match what the live pages show.

- [ ] **Step 8: Add the committed-files test** to `src/content/localContent.test.mjs`

```js
import { readFileSync } from "node:fs";
import { CONTENT_KEYS } from "./localContent.js";

const readData = (name) => JSON.parse(readFileSync(new URL(`./data/${name}`, import.meta.url), "utf8"));

test("the committed content files are valid", () => {
    const content = readData("content.json");
    assert.deepEqual(validateContent(content), []);
    assert.deepEqual(validateProjects(readData("projects.json")), []);
    assert.equal(content.text.site?.resumeUrl, undefined);
    for (const key of CONTENT_KEYS) assert.ok(Array.isArray(content[key]), key);
});
```

Run: `npm test`
Expected: PASS, 19 tests.

- [ ] **Step 9: Run the check before every build**

Add these to `package.json` `scripts`:
- `"export-content": "node scripts/export-content.mjs"`
- `"prebuild": "node scripts/check-content.mjs"`

npm runs `prebuild` before `build`, and both GitHub Actions and Vercel run `npm run build`.

Run: `npm run build`
Expected: `content OK`, `projects OK`, then a normal Vite build with exit code 0.

- [ ] **Step 10: Write `src/content/data/README.md`**

Keep it to about 25 lines, written for Ivhel. It should say:
- **Which file holds what.** `content.json` has skills, journey, awards, hobbies, certificates, contact links, strengths and `text` (hero, about, site texts). `projects.json` has the projects.
- **Order.** Items show in file order.
- **New items.** A new item needs an `id` that no other item in that list uses; any short text works.
- **Images.** Use a full Cloudinary URL, or a file in `public/` written without a leading slash, such as `projects/FiCo.jpg`.
- **The résumé.** It's `public/Nales_Ivhel_Resume.pdf`; replace the file to update it.
- **Checking.** `npm run build` checks both files and stops with a message if something is wrong, before anything deploys.
- **Pushing.** Pushing `main` publishes to both sites.

- [ ] **Step 11: Commit**

```bash
git add package.json scripts/export-content.mjs scripts/check-content.mjs scripts/content-scripts.test.mjs \
  src/content/localContent.test.mjs src/content/data/content.json src/content/data/projects.json \
  src/content/data/README.md
git commit -m "feat(content): export site content into project files"
```

Add `public/Nales_Ivhel_Resume.pdf` to this commit only if Step 6 replaced it.

---

### Task 3: Serve the files from the content hooks

**Files:**
- Rewrite: `src/content/usePortfolioContent.js`, `src/content/useProjects.js`
- Modify: `src/content/siteAssets.js`
- Delete: `src/content/useContent.js`, `src/content/store.js`

**Interfaces:**
- Consumes:
  - `toContent`, `toProjects` and `retired` from Task 1.
  - `src/content/data/*.json` from Task 2, imported as JSON modules. Vite supports this natively; no import attribute is needed.
- Produces the hooks with their return keys unchanged:
  - `usePortfolioContent() -> { content, loading: false, error: null, refreshing: false, updateItem, updateText, replaceResume, archiveItem, restoreItem, reorderItems, createItem }`
  - `useProjects() -> { projects, loading: false, error: null, refreshing: false, updateField, updateFields, reorder, create, archive, restore }`
  - Every function in both is `retired`.
  - Each hook returns one module-level object, built once at import. `content`, `projects` and the result object therefore keep the same identity on every render, which is safe in `useMemo` and effect dependencies (`play/content/usePlayContent.js` memoises on them).
- `resumeHref(content?) -> string` always returns `` `${import.meta.env.BASE_URL}Nales_Ivhel_Resume.pdf` ``. Its four callers keep passing `content`, which is now ignored.

- [ ] **Step 1: Rewrite both hooks**

Neither file imports `contentApi`, `useContent` or `store` any more. Keep each file's header comment short: it says where the data lives and points to `src/content/data/README.md`.

- [ ] **Step 2: Update `src/content/siteAssets.js`**

`resumeHref` ignores its argument. The header comment says the résumé is the bundled file, which Ivhel replaces in `public/`.

- [ ] **Step 3: Delete the old store**

```bash
git rm src/content/useContent.js src/content/store.js
```

Then run: `grep -rnE "content/store|useContent\.js|from \"\./useContent\"|from \"\./store" src`
Expected: no output.

- [ ] **Step 4: Run the automated checks**

Run: `npm test && npm run build && npm run lint`
Expected:
- Tests pass, 19 of them.
- The build succeeds.
- Lint reports no more than 18 problems, none in `src/content/`.

- [ ] **Step 5: Compare in the browser**

Run `npm run dev` and open `/#/`, `/#/projects`, `/#/certificates`, `/#/about`, `/#/contact` and `/#/play`. Each must show the same content as the live site at https://knales179.github.io/portfolio-Nales/.
- The project list and grouping match.
- Opening a project shows its full deep-dive (`ProjectManuscript`), with its screenshots and sections.
- Certificate images load.
- Skills, journey, awards, the about text, strengths, hobbies and contact links match.
- The résumé button downloads `/portfolio-Nales/Nales_Ivhel_Resume.pdf`.

In DevTools, open Network, filter by `onrender`, and reload each page.
- Expected: no `/api/content` or `/api/projects` requests.
- Only `/api/analytics/collect`, and `/api/analytics/public` on the homepage, remain. Plan 2 moves those.

- [ ] **Step 6: Commit**

```bash
git add src/content/usePortfolioContent.js src/content/useProjects.js src/content/siteAssets.js
git commit -m "feat(content): serve public content from project files, never the backend"
```

The deletions are already staged by `git rm`.

---

### Task 4: Retire the admin content editor

**Files:**
- Modify:
  - `src/App.jsx`: the import at line 36, the route block at lines 153–165, and the `react-router-dom` import at line 2.
  - `src/components/admin/AdminSidebar.jsx`: the "Edit Portfolio" `NavItem` at lines 363–368.
  - `src/context/EditModeContext.jsx`: the header comment only.
- Delete: `src/pages/admin/dashboard/EditPortfolio.jsx`

**Interfaces:**
- Consumes: nothing.
- Produces `#/admin/edit`, which now redirects with `<Navigate to="/admin/dashboard" replace />` so old bookmarks land on the dashboard.

- [ ] **Step 1: Edit `src/App.jsx`**
- Remove `import EditPortfolio …`.
- Replace the "PORTFOLIO CONTENT EDITOR" comment and route with `<Route path="/admin/edit" element={<Navigate to="/admin/dashboard" replace />} />`.
- Add `Navigate` to the `react-router-dom` import.

- [ ] **Step 2: Edit `src/components/admin/AdminSidebar.jsx`**

Remove the `NavItem` whose `to` is `/admin/edit`. Messages stays under the "Portfolio" title. If `SquarePen` is now unused in the file, remove it from the `lucide-react` import.

- [ ] **Step 3: Delete the editor and update the comment**

Run: `git rm src/pages/admin/dashboard/EditPortfolio.jsx`

Then rewrite the header comment of `src/context/EditModeContext.jsx`. It should say:
- The admin editor is retired.
- Nothing mounts `EditModeProvider` any more, so `useEditMode()` always reports `editing: false` and every `Editable*` wrapper renders read-only.
- Plan 4 deletes this code.

- [ ] **Step 4: Run the automated checks**

Run: `grep -rn "EditPortfolio" src && echo FOUND || echo none`
Expected: `none`

Run: `npm run build && npm run lint`
Expected: the build succeeds, and lint reports no more than 18 problems.

- [ ] **Step 5: Check the admin by hand**

In `npm run dev`, log in at `/#/login`:
- The sidebar has no "Edit Portfolio".
- Opening `/#/admin/edit` lands on `/#/admin/dashboard`.
- The dashboard and Messages load. They may take a while if Render is asleep.

- [ ] **Step 6: Commit**

```bash
git add src/App.jsx src/components/admin/AdminSidebar.jsx src/context/EditModeContext.jsx
git commit -m "feat(admin): retire the content editor; admin is monitoring only"
```

---

### Task 5: Record nothing from localhost

Ivhel will test the new version on localhost a lot. Today every local page view lands in the live analytics, unless an admin token happens to be in that browser.

**Files:**
- Modify: `src/analytics/tracker.js`:
  - the config at lines 23–27;
  - `track` at lines 135–164.
- Test: `src/analytics/tracker.test.mjs`

**Interfaces:**
- Consumes: nothing.
- Produces `canRecord({ dev, adminSession } = {}) -> boolean`, exported from `tracker.js`:
  - It returns `!dev && !adminSession`.
  - The defaults are `dev = Boolean(env.DEV)` and `adminSession = isAdminSession()`.
  - `track` returns early unless `canRecord()` is true, so production builds behave exactly as before. Plan 2 replaces the tracker and keeps this rule.
- `tracker.js` reads `const env = import.meta.env || {}`, so the module also loads under node.

- [ ] **Step 1: Write the failing tests** in `src/analytics/tracker.test.mjs`

```js
import test from "node:test";
import assert from "node:assert/strict";
import { canRecord } from "./tracker.js";

test("nothing is recorded under npm run dev", () => {
    assert.equal(canRecord({ dev: true, adminSession: false }), false);
});

test("a visitor on the built site is recorded", () => {
    assert.equal(canRecord({ dev: false, adminSession: false }), true);
});

test("an admin's own browsing is still skipped", () => {
    assert.equal(canRecord({ dev: false, adminSession: true }), false);
});
```

- [ ] **Step 2: Run them to watch them fail**

Run: `npm test`
Expected: FAIL. Either `import.meta.env` is undefined under node, or `canRecord` isn't exported.

- [ ] **Step 3: Implement**

- Add `canRecord`.
- Make `track` use it in place of the bare `isAdminSession()` check.
- Read the env through `const env = import.meta.env || {}`.

- [ ] **Step 4: Run the checks**

Run: `npm test && npm run build && npm run lint`
Expected:
- The tests pass.
- The build succeeds.
- Lint shows no new problems.

Then, in `npm run dev`, browse a few pages. Network shows no `analytics/collect` request.

---

### Task 6 (waits for the new repo): Build for Vercel as well as GitHub Pages

Do this task when Ivhel creates the new repo and the Vercel project. The new repo's name may change the GitHub Pages base path, so check the name first and use it in place of `/portfolio-Nales/` below.

**Files:**
- Modify: `vite.config.js`

**Interfaces:**
- Consumes: nothing.
- Produces two build outputs:
  - With `VERCEL` set (Vercel sets `VERCEL=1` during its builds), assets are served from `/`.
  - Otherwise, from `/portfolio-Nales/`.
  - Plan 2 relies on `import.meta.env.BASE_URL === "/"` meaning "built for Vercel".

- [ ] **Step 1: Make the base depend on the host**

In `vite.config.js`: `base: process.env.VERCEL ? "/" : "/portfolio-Nales/"`

- [ ] **Step 2: Check both builds**

```bash
npm run build && grep -o 'src="[^"]*"' dist/index.html
VERCEL=1 npx vite build --outDir dist-vercel && grep -o 'src="[^"]*"' dist-vercel/index.html
rm -rf dist-vercel
```

Expected:
- The first build prints `src="/portfolio-Nales/assets/index-….js"`.
- The second prints `src="/assets/index-….js"`.

- [ ] **Step 3: Commit**

```bash
git add vite.config.js
git commit -m "build: serve from / on Vercel and /portfolio-Nales/ on GitHub Pages"
```

- [ ] **Step 4: Ivhel sets up Vercel**

Claude can't do these steps. Give Ivhel this list, then wait.
1. On vercel.com: Add New, then Project, then import `KNales179/portfolio-Nales`.
   - The framework preset should detect Vite. Build command `npm run build`, output `dist`; both are the defaults. Deploy.
   - The first production build comes from `main`, which doesn't have Task 5 yet, so it'll look broken until this branch is merged. That's expected.
2. Send Claude the production domain, for example `portfolio-nales.vercel.app`. Plan 2 needs it.
3. In Render, open the backend service, then Environment, and append the Vercel production origin to `ALLOWED_ORIGINS`.
   - The list is comma-separated, starts with `https://`, and has no trailing slash.
   - Save; Render redeploys. This lets the admin work from the Vercel address.
4. Optional: let Claude push `rework/1-foundation`. Vercel then builds a preview of it, and GitHub Pages ignores non-`main` pushes.

- [ ] **Step 5: Check the preview, if Ivhel allowed the push in Step 4**

Open the preview URL and visit `/#/`, `/#/projects` and `/#/play`. Expected:
- Pages render the same as in Task 3.
- DevTools Console shows no 404s for scripts, styles or images.

Admin login from a preview URL is expected to fail CORS, because previews aren't in `ALLOWED_ORIGINS`. Check the admin on the production domain once Ivhel merges.

**Done when** (Tasks 1–5, now):
- `npm test` passes.
- `npm run build` passes, with the content check.
- Lint shows no new problems.
- Public pages make no content requests to Render.
- The admin has no editor.
- Localhost records no visits.
- Ivhel has checked the result on localhost.

Task 6 is done later, together with Plan 2.
