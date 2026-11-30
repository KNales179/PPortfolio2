# Plan 2: Activity and Contact Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **This plan is waiting** (Ivhel, 2026-11-29). It starts once Ivhel has created the new repo for the new version and its Vercel project. At that point, redo the repo, branch and origin details below against the new repo: the GitHub Pages origin and base path may change with the new repo's name. Until then the site keeps sending activity and contact to Render as it does today.

**Goal:** Visitor activity and contact messages are saved on the visitor's device first, then delivered by small Vercel functions that write straight into the existing MongoDB. No public page ever waits on the Render backend or is slowed by it.

**Architecture:**
- **Browser.** An IndexedDB outbox, with a memory fallback, holds every event and contact message until a server confirms it.
- **Sender.** It batches while the page is open and backs off when sends fail. It beacons once as the page closes. In Chrome and Edge, a tiny service worker retries after the tab is gone (Background Sync).
- **Server.** Two Vercel functions in the frontend repo do the writing:
  - `/api/collect` copies the backend's collect checks, visitor hash and device parsing, and takes location from Vercel's headers.
  - `/api/contact` copies the backend's contact checks and its Brevo email.
  - Both write the same documents the backend writes, so the admin dashboard and Messages inbox work unchanged.
  - Unique indexes on the new `eventId` and `clientId` fields make every retry harmless.
- **Backend repo.** Only its two models learn the new fields, so mongoose knows them and keeps their indexes.

**Change from the spec (Claude's call, flagged for Ivhel):**
- **What §12 says.** Contact messages go to Render's `/api/contact`.
- **The problem.** "Sent" shows at once, but Render needs about 50 s to wake. A Safari or Firefox visitor who closes the tab in that window leaves the message stuck on their device until their next visit, which may never come. Background Sync only covers Chrome and Edge.
- **The change.** Contact goes to a Vercel function, `/api/contact`, which stores the same Message record and sends the same Brevo email in about a second. Render's `/api/contact` stays deployed and untouched; the new site just doesn't call it.
- Spec §12 is updated to match.

**Tech Stack:**
- Vercel Node.js functions (`api/*.js`, ESM), using the `mongodb` driver.
- In the browser: IndexedDB, `navigator.sendBeacon`, and a service worker with Background Sync.
- Brevo's REST API: `POST https://api.brevo.com/v3/smtp/email`.
- Tests: `node --test`, plus `fake-indexeddb` as a dev dependency.

**Spec:** [`docs/superpowers/specs/2026-11-29-portfolio-rework-design.md`](../specs/2026-11-29-portfolio-rework-design.md) §12 (activity, contact, Portfolio in numbers) and §3 (analytics events and the contact form must keep working).

## Global Constraints

**Repos and branches**
- Two repos are involved:
  - The frontend `portfolio-Nales`. Branch `rework/2-activity`, cut from `rework/1-foundation`, or from `main` once Plan 1 is merged.
  - The backend `portfolio-Nales-Backend/backend`, which is its own git repo. Branch `rework/2-activity` from `main`.
- Plan 1 must be finished first: the Vercel project exists, and Ivhel has given its production domain.

**Commits and pushes**
- Never commit `src/sections/Journey.jsx`. Stage files by name.
- Never push or merge to `main` in either repo unless Ivhel asks. Backend `main` deploys Render; frontend `main` deploys both sites.

**Secrets**
- Never print, log or commit them.
- Ivhel types the secret values into the Vercel dashboard.
- Never open `portfolio-Nales-Backend/backend/.env`.

**Never in the way** (spec §12)
- Nothing about activity or contact may slow, block or show an error on a public page.
- All sending is fire-and-forget, and the only visible failure is a `console.warn` in development.

**Same documents as the backend**
- `analyticsevents` documents match what `collectEvents` writes through mongoose (backend `src/controllers/analyticsController.js:251-390`).
- `messages` documents match `sendContactMessage` (`src/controllers/contactController.js:41-97`).
- The only additions are `eventId` and `clientId`.

**Copy, don't reinvent**
- `parseDevice` and `buildVisitorHash` are verbatim copies of backend `src/utils/deviceInfo.js:17-161`.
- The email HTML, text and `escapeHtml` are verbatim copies of `src/services/emailService.js:18-373`.

**Origins**
- The GitHub Pages site is `https://knales179.github.io`.
- A Vercel deployment calls its own functions same-origin.

**Unchanged interfaces**
- `track(type, data)`, `flush(useBeacon)`, `startTracker()` and `stopTracker()` keep their names and arguments.
- So does `sendContactMessage(formData)`.
- The three contact forms (`pages/Contact.jsx`, `sections/Contact.jsx`, `play/sections/ContactForm.jsx`) and `AnalyticsProvider.jsx` don't change.

**Kept exclusions**
- No tracking while an admin `token` is in localStorage or sessionStorage.
- Nothing is recorded for `/login` or `/admin…` paths.

**Tests and lint**
- Tests run with `node --test`.
- Lint shows no new problems over the count Plan 1 finished with.

## Review Focus

1. **Render, MongoDB or Vercel down, slow or misconfigured** (a missing env var, a closed database network list). Pages behave exactly as before, items wait in the outbox, and they go out once things recover. (Task 7: 0/400/403/429/5xx keep items and back off 10 s, 30 s, 2 min, then 10 min.)
2. **One item delivered more than once:** a beacon, then the service worker, then the next visit; or two tabs flushing at once. It's stored once, and one email goes out. (Task 5: duplicate-key and race tests.)
3. **No storage:** Firefox private windows, Safari with storage blocked, quota full, or a database that never opens. Tracking and the contact form still work for the open page, and nothing throws. (Task 6: memory fallback tests, including an open that hangs.)
4. **Submitting the contact form and closing the tab at once.** The message still arrives. (Task 8: a keepalive `text/plain` request leaves before "Sent" shows, plus a service-worker drain; Task 9 checks it by hand.)
5. **Junk sent to the functions:** huge bodies, a foreign origin, invented event types, an `age` of years, a filled honeypot, a sixth message within an hour from one address. It's rejected or clamped, never stored as junk, and never emailed. (Tasks 3–5.)

---

## Before you start: Ivhel's setup

Claude can't do these steps. Ask Ivhel once, at the start, so everything is ready by Task 9.

1. **Environment variables.** In the Vercel project, open Settings, then Environment Variables. For both Production and Preview, add:
   - `MONGODB_URI`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `CONTACT_EMAIL`: the same values as on Render. Copy them from the Render service's Environment page.
   - `ALLOWED_ORIGINS` = `https://knales179.github.io`.
2. **Database access.** The database's network access list must allow Vercel. Vercel functions have no fixed IP addresses. On MongoDB Atlas that means Network Access lists `0.0.0.0/0`. If Render already connects without a fixed IP, the entry is probably there; Ivhel checks.
3. **Production domain.** Ivhel confirms it, from Plan 1 Task 5. Task 8 writes it into `src/analytics/config.js`.

## File map

| File | Change | Job |
|---|---|---|
| backend `src/models/AnalyticsEvent.js`, `src/models/Message.js` | modify | Learn `eventId` / `clientId` and their unique indexes |
| `server/device.js` | create | Verbatim copy of the backend's device parsing and visitor hash |
| `server/request.js` | create | Client IP, Vercel geo, origin check, CORS headers, body parsing |
| `server/events.js` | create | Event validation copied from the backend; builds `analyticsevents` documents |
| `shared/contact.js` | create | Contact field rules, shared by the browser and the function |
| `server/messages.js`, `server/contactEmail.js` | create | The `messages` document, the email copy, and the Brevo call |
| `server/db.js`, `server/handlers.js`, `server/vercel.js` | create | Database connection, the two request handlers, the Vercel adapter |
| `api/collect.js`, `api/contact.js` | create | The only two files in `api/`, so Vercel deploys exactly two functions |
| `src/analytics/outbox.js` | create | IndexedDB outbox with memory fallback |
| `src/analytics/sender.js` | create | Batching, backoff, beacon, the rules for when to forget an item |
| `src/analytics/config.js`, `src/analytics/delivery.js` | create | Where to send; the page's one sender; the service worker |
| `public/outbox-sw.js` | create | Background Sync drain; no fetch handler |
| `src/analytics/tracker.js`, `src/analytics/ids.js`, `src/services/contactApi.js` | modify | Route through the outbox, keeping the same exports |
| `eslint.config.js`, `package.json` | modify | Node and service-worker globals; `mongodb`, `fake-indexeddb`, test globs |

Tests sit next to their code as `*.test.mjs`.

---

### Task 1: The backend models learn `eventId` and `clientId`

**Files** (backend repo `portfolio-Nales-Backend/backend`):
- Modify `src/models/AnalyticsEvent.js`: the field list (lines 132–275) and the indexes after line 311.
- Modify `src/models/Message.js`: the field list (lines 15–73) and the indexes at lines 80–81.

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `AnalyticsEvent.eventId`: `{ type: String, default: null, immutable: true }`, plus index `{ eventId: 1 }, { unique: true, partialFilterExpression: { eventId: { $type: "string" } } }`.
  - `Message.clientId`: `{ type: String, default: null }`, plus index `{ clientId: 1 }, { unique: true, partialFilterExpression: { clientId: { $type: "string" } } }`.
  - The default index names are `eventId_1` and `clientId_1`.
  - Task 5's `ensureIndexes` creates identical indexes. Whichever runs first creates them, and the other is a no-op.

- [ ] **Step 1: Branch the backend**

Run: `git -C ../portfolio-Nales-Backend/backend switch -c rework/2-activity main`
Expected: `Switched to a new branch 'rework/2-activity'`

- [ ] **Step 2: Add the two fields and indexes**

Give each a one-line comment: "Client-generated id. Lets the Vercel function ignore a delivery it already stored."

- [ ] **Step 3: Check the schemas.** This doesn't need a database connection.

Run, in `../portfolio-Nales-Backend/backend`:
`node --input-type=module -e "import a from './src/models/AnalyticsEvent.js'; import m from './src/models/Message.js'; console.log(JSON.stringify(a.schema.indexes().at(-1)), JSON.stringify(m.schema.indexes().at(-1)))"`
Expected: `[{"eventId":1},{"unique":true,"partialFilterExpression":{"eventId":{"$type":"string"}}}] [{"clientId":1},{"unique":true,"partialFilterExpression":{"clientId":{"$type":"string"}}}]`

- [ ] **Step 4: Commit in the backend repo**

```bash
git -C ../portfolio-Nales-Backend/backend add src/models/AnalyticsEvent.js src/models/Message.js
git -C ../portfolio-Nales-Backend/backend commit -m "feat(models): add eventId and clientId for idempotent delivery"
```

This reaches Render whenever Ivhel merges the backend's `main`. The functions don't wait for it.

---

### Task 2: Request context

**Files:**
- Create:
  - `server/device.js`
  - `server/request.js`
  - `server/device.test.mjs`
  - `server/request.test.mjs`
- Modify:
  - `eslint.config.js`: add `{ files: ["api/**/*.js", "server/**/*.js"], languageOptions: { globals: globals.node } }`.
  - `package.json`: the `test` script globs become `"scripts/**/*.test.mjs" "src/**/*.test.mjs" "server/**/*.test.mjs" "shared/**/*.test.mjs"`.

**Interfaces:**
- Consumes: nothing.
- Produces from `server/device.js`:
  - `parseDevice(userAgent) -> { type, browser, os }` and `buildVisitorHash(ip, userAgent) -> string | null`.
  - Both are verbatim copies of backend `src/utils/deviceInfo.js:17-161`, under a header line naming the source file.
- Produces from `server/request.js` (`headers` is a plain object with lower-case keys, as Node gives them):
  - **`clientIp(headers) -> string`**
    - Uses the first entry of `x-forwarded-for`, else `x-real-ip`, else `""`.
    - The value is trimmed and loses a leading `::ffff:`, the same normalisation as the backend's `getClientIp`. Vercel overwrites `x-forwarded-for` with the real client address.
  - **`geoFromHeaders(headers) -> { country, countryCode, region, city }`**
    - `countryCode` is `x-vercel-ip-country` when it's 2 letters, else `null`.
    - `country` is `new Intl.DisplayNames(["en"], { type: "region" }).of(code)`, or `null` if that throws.
    - `region` is `x-vercel-ip-country-region` or `null`. It's a region code such as `00`, not the MaxMind name the backend stored. Nothing in the dashboard groups by region.
    - `city` is `decodeURIComponent(x-vercel-ip-city)`, or `null` when missing or badly encoded.
  - **`allowedOrigins(env) -> string[]`**
    - Splits `env.ALLOWED_ORIGINS` on commas, trims each entry and drops empties (backend `app.js:55-58`).
  - **`originAllowed(origin, host, list) -> boolean`**
    - True when there's no `Origin` header (curl and other non-browser callers, as the backend allows), when `origin === "https://" + host`, or when `origin` is in `list`.
    - An empty list allows nothing extra. The backend allows everything in that case; here a missing setting fails closed, and items just wait in the outbox.
  - **`corsHeaders(origin) -> object`**
    - For an allowed `origin`, returns `{ "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", "Vary": "Origin" }`.
    - Returns `{}` when `origin` is empty.
  - **`parseJsonText(text, maxBytes) -> { ok: true, value } | { ok: false, status }`**
    - Status 413 when the UTF-8 byte length exceeds `maxBytes`.
    - Status 400 when the text is empty, isn't JSON, or isn't a plain object.

- [ ] **Step 1: Branch the frontend**

Run: `git switch -c rework/2-activity rework/1-foundation`. If Plan 1 is already merged, cut from `main` instead.
Expected: `Switched to a new branch 'rework/2-activity'`

- [ ] **Step 2: Write the failing tests**

`server/device.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseDevice, buildVisitorHash } from "./device.js";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const EDGE = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0";
const IPAD = "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36";

test("parseDevice sorts common agents the way the backend does", () => {
    assert.deepEqual(parseDevice(IPHONE), { type: "mobile", browser: "Safari", os: "iOS" });
    assert.deepEqual(parseDevice(EDGE), { type: "desktop", browser: "Edge", os: "Windows" });
    assert.deepEqual(parseDevice(undefined), { type: "unknown", browser: null, os: null });
});

test("buildVisitorHash is sha256 of ip|ua, and null when both are empty", () => {
    assert.equal(buildVisitorHash("1.2.3.4", "UA"), createHash("sha256").update("1.2.3.4|UA").digest("hex"));
    assert.equal(buildVisitorHash("", ""), null);
});

const backendFile = new URL("../../portfolio-Nales-Backend/backend/src/utils/deviceInfo.js", import.meta.url);

test("the copy gives the same answers as the backend file", { skip: !existsSync(fileURLToPath(backendFile)) }, async () => {
    const backend = await import(backendFile.href);
    for (const ua of [IPHONE, EDGE, IPAD, ANDROID, "curl/8.4.0", "", undefined]) {
        assert.deepEqual(parseDevice(ua), backend.parseDevice(ua), String(ua));
        assert.equal(buildVisitorHash("203.0.113.9", ua), backend.buildVisitorHash("203.0.113.9", ua));
    }
});
```

`server/request.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { clientIp, geoFromHeaders, allowedOrigins, originAllowed, corsHeaders, parseJsonText } from "./request.js";

test("clientIp takes the first forwarded address and drops the IPv6 prefix", () => {
    assert.equal(clientIp({ "x-forwarded-for": "::ffff:203.0.113.9, 10.0.0.1" }), "203.0.113.9");
    assert.equal(clientIp({ "x-real-ip": "198.51.100.4" }), "198.51.100.4");
    assert.equal(clientIp({}), "");
});

test("geoFromHeaders reads Vercel's location headers", () => {
    assert.deepEqual(
        geoFromHeaders({ "x-vercel-ip-country": "PH", "x-vercel-ip-country-region": "00", "x-vercel-ip-city": "Quezon%20City" }),
        { country: "Philippines", countryCode: "PH", region: "00", city: "Quezon City" },
    );
    assert.deepEqual(geoFromHeaders({}), { country: null, countryCode: null, region: null, city: null });
    assert.equal(geoFromHeaders({ "x-vercel-ip-city": "%E0%A4%A" }).city, null);
});

test("allowedOrigins splits the list like the backend", () => {
    assert.deepEqual(allowedOrigins({ ALLOWED_ORIGINS: " https://a.io, ,https://b.io " }), ["https://a.io", "https://b.io"]);
    assert.deepEqual(allowedOrigins({}), []);
});

test("originAllowed accepts no origin, the site's own domain, and the list", () => {
    const list = ["https://knales179.github.io"];
    const host = "portfolio-nales.vercel.app";
    assert.equal(originAllowed(undefined, host, list), true);
    assert.equal(originAllowed("https://portfolio-nales.vercel.app", host, list), true);
    assert.equal(originAllowed("https://knales179.github.io", host, list), true);
    assert.equal(originAllowed("https://evil.example", host, list), false);
    assert.equal(originAllowed("https://knales179.github.io", host, []), false);
});

test("corsHeaders echoes an allowed origin", () => {
    assert.equal(corsHeaders("https://knales179.github.io")["Access-Control-Allow-Origin"], "https://knales179.github.io");
    assert.deepEqual(corsHeaders(undefined), {});
});

test("parseJsonText refuses bodies that are too big, empty, or not a JSON object", () => {
    assert.deepEqual(parseJsonText('{"a":1}', 100), { ok: true, value: { a: 1 } });
    assert.deepEqual(parseJsonText("é".repeat(51), 100), { ok: false, status: 413 });
    assert.deepEqual(parseJsonText("", 100), { ok: false, status: 400 });
    assert.deepEqual(parseJsonText("[1]", 100), { ok: false, status: 400 });
    assert.deepEqual(parseJsonText("{oops", 100), { ok: false, status: 400 });
});
```

- [ ] **Step 3: Run them to watch them fail**

Run: `npm test`
Expected: FAIL with `Cannot find module …/server/device.js`.

- [ ] **Step 4: Implement `server/device.js` (the copy) and `server/request.js`**

- [ ] **Step 5: Run the tests**

Run: `npm test`
Expected: PASS. The backend-parity test runs, and doesn't show as skipped, when the backend folder sits next to the frontend.

- [ ] **Step 6: Commit**

```bash
git add eslint.config.js package.json server/device.js server/request.js server/device.test.mjs server/request.test.mjs
git commit -m "feat(api): request context helpers copied from the backend"
```

---

### Task 3: Event documents

**Files:**
- Create: `server/events.js`, `server/events.test.mjs`

**Interfaces:**
- Consumes `parseDevice` and `buildVisitorHash` from Task 2.
- Produces constants:
  - `EVENT_TYPES` = `["PAGE_VIEW", "PAGE_EXIT", "INTERACTION"]`.
  - `INTERACTION_ACTIONS`: the ten values from backend `src/models/AnalyticsEvent.js:53-64`.
  - `MAX_EVENTS_PER_BATCH = 50`, `MAX_DURATION_MS = 30 * 60 * 1000`, `MAX_EVENT_AGE_MS = 30 * 24 * 60 * 60 * 1000`.
- Produces `buildEventDocuments(events: unknown[], { ip, userAgent, geo, now }) -> { documents: object[], settledIds: string[] }`.
  - **Copied rules.** It reads only the first 50 events and applies the backend's checks (`analyticsController.js:291-373`) in the same order and with the same limits:
    - The type must be on the allowlist.
    - `path` is a string starting with `/`, at most 300 characters, and not `/login`, `/admin` or `/admin/…`, compared lower-case.
    - `sessionId` is a non-empty string of at most 100 characters.
    - `referrer` is trimmed when non-empty and at most 500 characters, else `null`.
    - `durationMs` is set on `PAGE_EXIT` only: rounded, clamped to 0…30 min, and `null` when it isn't a number.
    - `INTERACTION` needs an allowlisted `action`. Its `target` is trimmed and cut to 300 characters.
    - `screen.w` and `screen.h` are each rounded and kept only within 1…20000, else `null`.
  - **New rules:**
    - `eventId` is kept when it's a string of 8–100 characters, else `null`.
    - `age` becomes 0 when it isn't a finite number ≥ 0. An event older than `MAX_EVENT_AGE_MS` is dropped.
    - `createdAt` is `new Date(now - age)`, so a late delivery keeps the time it happened. `updatedAt` is `new Date(now)`.
  - **Document keys.** Each document has exactly: `type`, `sessionId` (trimmed), `visitorHash`, `path` (trimmed), `referrer`, `durationMs`, `action`, `target`, `device`, `screen: { w, h }`, `geo: { country, countryCode, region, city }`, `ipAddress` (`ip || null`), `userAgent` (cut to 600, or `null`), `eventId`, `createdAt`, `updatedAt`, `__v: 0`.
    - `screen` and `geo` always carry every key, because mongoose filled the nulls and the native driver won't.
  - **`settledIds`.** It lists the valid `eventId` of each of the first 50 events, whether it became a document or was dropped. The browser can forget all of them.

- [ ] **Step 1: Write the failing tests** in `server/events.test.mjs`

```js
import test from "node:test";
import assert from "node:assert/strict";
import { buildEventDocuments } from "./events.js";
import { parseDevice, buildVisitorHash } from "./device.js";

const ctx = {
    ip: "203.0.113.9",
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Safari/604.1",
    geo: { country: "Philippines", countryCode: "PH", region: "00", city: "Manila" },
    now: Date.UTC(2026, 10, 29, 12),
};
const view = (over = {}) => ({ type: "PAGE_VIEW", sessionId: "s-1", path: "/projects", eventId: "e-00000001", age: 0, ...over });

test("a page view becomes the document the backend writes, plus eventId", () => {
    const { documents, settledIds } = buildEventDocuments(
        [view({ referrer: " https://google.com ", screen: { w: 390.4, h: 844 } })], ctx);
    assert.deepEqual(documents[0], {
        type: "PAGE_VIEW", sessionId: "s-1", visitorHash: buildVisitorHash(ctx.ip, ctx.userAgent),
        path: "/projects", referrer: "https://google.com", durationMs: null, action: null, target: null,
        device: parseDevice(ctx.userAgent), screen: { w: 390, h: 844 }, geo: ctx.geo,
        ipAddress: "203.0.113.9", userAgent: ctx.userAgent, eventId: "e-00000001",
        createdAt: new Date(ctx.now), updatedAt: new Date(ctx.now), __v: 0,
    });
    assert.deepEqual(settledIds, ["e-00000001"]);
});

test("events the backend would drop are dropped, and still settled", () => {
    const { documents, settledIds } = buildEventDocuments([
        view({ type: "CLICK", eventId: "e-00000002" }),
        view({ path: "/Admin/x", eventId: "e-00000003" }),
        view({ sessionId: "", eventId: "e-00000004" }),
        view({ type: "INTERACTION", action: "HACK", eventId: "e-00000005" }),
    ], ctx);
    assert.equal(documents.length, 0);
    assert.deepEqual(settledIds, ["e-00000002", "e-00000003", "e-00000004", "e-00000005"]);
});

test("durations are clamped to 30 minutes and kept only on page exits", () => {
    const [exit, plain] = buildEventDocuments([
        view({ type: "PAGE_EXIT", durationMs: 99_999_999 }),
        view({ durationMs: 5000, eventId: "e-00000006" }),
    ], ctx).documents;
    assert.equal(exit.durationMs, 30 * 60 * 1000);
    assert.equal(plain.durationMs, null);
});

test("interaction targets are trimmed and cut to 300 characters", () => {
    const [doc] = buildEventDocuments([view({ type: "INTERACTION", action: "PROJECT_OPENED", target: `  ${"x".repeat(400)}` })], ctx).documents;
    assert.equal(doc.action, "PROJECT_OPENED");
    assert.equal(doc.target.length, 300);
});

test("a late delivery keeps the time the event happened", () => {
    const [doc] = buildEventDocuments([view({ age: 3_600_000 })], ctx).documents;
    assert.deepEqual(doc.createdAt, new Date(ctx.now - 3_600_000));
    assert.deepEqual(doc.updatedAt, new Date(ctx.now));
});

test("an age over 30 days drops the event; a bad age counts as now", () => {
    const old = buildEventDocuments([view({ age: 31 * 86_400_000 })], ctx);
    assert.equal(old.documents.length, 0);
    assert.deepEqual(old.settledIds, ["e-00000001"]);
    assert.deepEqual(buildEventDocuments([view({ age: -5 })], ctx).documents[0].createdAt, new Date(ctx.now));
});

test("only the first 50 events are read", () => {
    const many = Array.from({ length: 60 }, (_, i) => view({ eventId: `e-${String(i).padStart(8, "0")}` }));
    const { documents, settledIds } = buildEventDocuments(many, ctx);
    assert.equal(documents.length, 50);
    assert.equal(settledIds.length, 50);
});

test("an odd eventId is stored as null and not settled", () => {
    const { documents, settledIds } = buildEventDocuments([view({ eventId: 42 })], ctx);
    assert.equal(documents[0].eventId, null);
    assert.deepEqual(settledIds, []);
});

test("missing screen and geo still carry every key", () => {
    const [doc] = buildEventDocuments([view()], { ...ctx, geo: {} }).documents;
    assert.deepEqual(doc.screen, { w: null, h: null });
    assert.deepEqual(doc.geo, { country: null, countryCode: null, region: null, city: null });
});
```

- [ ] **Step 2: Run them to watch them fail**

Run: `npm test`
Expected: FAIL with `Cannot find module …/server/events.js`.

- [ ] **Step 3: Implement `server/events.js`**

Compute `visitorHash` and `device` once per call, as the backend does once per request.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/events.js server/events.test.mjs
git commit -m "feat(api): build analytics documents with the backend's rules"
```

---

### Task 4: Contact message and email

**Files:**
- Create:
  - `shared/contact.js`
  - `shared/contact.test.mjs`
  - `server/messages.js`
  - `server/contactEmail.js`
  - `server/messages.test.mjs`

**Interfaces:**
- Consumes: nothing.
- Produces from `shared/contact.js`. This file is pure, and the browser imports it too, so it must use no Node APIs.
  - `CONTACT_LIMITS = { name: 200, email: 320, subject: 300, message: 8000, company: 100 }`.
  - `normalizeContact(input) -> { fields: { name, email, subject, message } } | { honeypot: true } | { error: "All fields are required." }`.
    - Each value is trimmed and cut to its limit; anything that isn't a string becomes `""`. This is the backend's `clampString` (`contactController.js:25-26`).
    - Missing fields are checked before the honeypot, in the backend's order (lines 48–62).
- Produces from `server/messages.js`:
  - `cleanClientId(value) -> string | null`: returns a string of 8–100 characters, else `null`.
  - `buildMessageDocument(fields, { ip, userAgent, clientId, now }) -> object`. It returns exactly `{ name, email, subject, message, status: "unread", emailDelivered: false, archivedAt: null, ipAddress: ip || null, userAgent: userAgent || null, clientId, createdAt: new Date(now), updatedAt: new Date(now), __v: 0 }`.
- Produces from `server/contactEmail.js`:
  - **`buildContactEmail({ name, email, subject, message }) -> { subject, htmlContent, textContent }`**
    - The subject is `` `Portfolio Contact: ${subject}` ``.
    - The HTML, text and `escapeHtml` are verbatim from backend `emailService.js:18-373`.
  - **`sendContactEmail(fields, env = process.env, fetchImpl = fetch) -> Promise<void>`**
    - POSTs to `https://api.brevo.com/v3/smtp/email`.
    - Headers: `api-key: env.BREVO_API_KEY`, `content-type: application/json`, `accept: application/json`.
    - JSON body: `{ sender: { email: env.BREVO_SENDER_EMAIL, name: env.BREVO_SENDER_NAME }, to: [{ email: env.CONTACT_EMAIL }], replyTo: { email, name }, subject, htmlContent, textContent }`. These are the same fields the backend passes to the Brevo SDK.
    - Throws `Error("Brevo answered <status>")` on a non-2xx status.

- [ ] **Step 1: Write the failing tests**

`shared/contact.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { normalizeContact } from "./contact.js";

test("normalizeContact trims and cuts like the backend", () => {
    const { fields } = normalizeContact({ name: "  Ana ", email: "a@b.co", subject: "Hi", message: "x".repeat(9000) });
    assert.equal(fields.name, "Ana");
    assert.equal(fields.message.length, 8000);
});

test("normalizeContact needs every field", () => {
    assert.deepEqual(normalizeContact({ name: "Ana", email: " ", subject: "Hi", message: "Yo" }), { error: "All fields are required." });
    assert.deepEqual(normalizeContact({ name: 5, email: "a@b.co", subject: "Hi", message: "Yo" }), { error: "All fields are required." });
});

test("a filled honeypot is caught after the required check", () => {
    assert.deepEqual(
        normalizeContact({ name: "Bot", email: "b@b.co", subject: "Buy", message: "now", company: "Acme" }),
        { honeypot: true },
    );
});
```

`server/messages.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { buildMessageDocument, cleanClientId } from "./messages.js";
import { buildContactEmail, sendContactEmail } from "./contactEmail.js";

const fields = { name: "Ana", email: "a@b.co", subject: "Hi", message: "Yo" };

test("buildMessageDocument matches the backend's Message record", () => {
    const now = Date.UTC(2026, 10, 29);
    assert.deepEqual(buildMessageDocument(fields, { ip: "203.0.113.9", userAgent: "UA", clientId: "c-00000001", now }), {
        ...fields, status: "unread", emailDelivered: false, archivedAt: null,
        ipAddress: "203.0.113.9", userAgent: "UA", clientId: "c-00000001",
        createdAt: new Date(now), updatedAt: new Date(now), __v: 0,
    });
});

test("cleanClientId keeps only sensible ids", () => {
    assert.equal(cleanClientId("c-00000001"), "c-00000001");
    assert.equal(cleanClientId("short"), null);
    assert.equal(cleanClientId(7), null);
});

test("buildContactEmail escapes the visitor's text in the HTML", () => {
    const mail = buildContactEmail({ name: "<b>Ana</b>", email: "a@b.co", subject: "Hi & bye", message: "line1\nline2" });
    assert.equal(mail.subject, "Portfolio Contact: Hi & bye");
    assert.match(mail.htmlContent, /&lt;b&gt;Ana&lt;\/b&gt;/);
    assert.doesNotMatch(mail.htmlContent, /<b>Ana<\/b>/);
    assert.match(mail.htmlContent, /line1<br>line2/);
    assert.match(mail.textContent, /line1\nline2/);
});

test("sendContactEmail posts to Brevo with the backend's sender, recipient and reply-to", async () => {
    let call;
    const fetchImpl = async (url, init) => { call = { url, init }; return { ok: true, status: 201 }; };
    const env = { BREVO_API_KEY: "k", BREVO_SENDER_EMAIL: "from@x.io", BREVO_SENDER_NAME: "I-Bell", CONTACT_EMAIL: "to@x.io" };
    await sendContactEmail(fields, env, fetchImpl);
    assert.equal(call.url, "https://api.brevo.com/v3/smtp/email");
    assert.equal(call.init.headers["api-key"], "k");
    const body = JSON.parse(call.init.body);
    assert.deepEqual(body.sender, { email: "from@x.io", name: "I-Bell" });
    assert.deepEqual(body.to, [{ email: "to@x.io" }]);
    assert.deepEqual(body.replyTo, { email: "a@b.co", name: "Ana" });
    assert.equal(body.subject, "Portfolio Contact: Hi");
});

test("sendContactEmail throws when Brevo refuses", async () => {
    await assert.rejects(sendContactEmail(fields, {}, async () => ({ ok: false, status: 401 })), /Brevo answered 401/);
});
```

- [ ] **Step 2: Run them to watch them fail**

Run: `npm test`
Expected: FAIL with `Cannot find module …/shared/contact.js`.

- [ ] **Step 3: Implement the three files**

The template copy keeps the backend's markup byte for byte, apart from the surrounding function.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add shared/contact.js shared/contact.test.mjs server/messages.js server/contactEmail.js server/messages.test.mjs
git commit -m "feat(api): contact message and email copied from the backend"
```

---

### Task 5: The two functions

**Files:**
- Create:
  - `server/db.js`
  - `server/handlers.js`
  - `server/handlers.test.mjs`
  - `server/vercel.js`
  - `api/collect.js`
  - `api/contact.js`
- Modify: `package.json`. Run `npm install mongodb`; the package goes into `dependencies`.

**Interfaces:**
- Consumes Tasks 2–4.
- Produces from `server/db.js`:
  - **`getDb() -> Promise<Db>`**
    - Keeps one `MongoClient` per warm function instance: `MongoClient.connect(process.env.MONGODB_URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 5000 })`.
    - `client.db()` picks the database named in the URI, as mongoose does.
    - A failed connect clears the cached promise, so the next request tries again.
    - The first successful connect also runs `ensureIndexes(db)` once. It creates Task 1's two indexes with identical keys and options, logs errors with `console.error`, and never throws.
- Produces from `server/handlers.js`:
  - **Signatures:** `handleCollect(request, deps)` and `handleContact(request, deps)`, each returning `Promise<{ status, headers, body }>`.
  - **Arguments:**
    - `request = { method, headers, bodyText }`.
    - `deps = { getDb, now = Date.now, env = process.env, sendEmail = sendContactEmail }`.
  - **Collections:** `analyticsevents` and `messages`, mongoose's names for the `AnalyticsEvent` and `Message` models.
  - **Limits:** `MAX_COLLECT_BYTES = 131072`. `MAX_CONTACT_BYTES = 65536`, because 8000 characters of emoji alone is 32 KB.
  - **Origin is the same for both handlers:**
    - `OPTIONS` from an allowed origin gets 204 with `corsHeaders`.
    - Any method other than POST or OPTIONS gets 405.
    - A disallowed origin gets 403 `{ success: false }` with no CORS headers.
    - Every other response carries `corsHeaders(origin)`.
  - **`handleCollect` after the origin check:**
    1. `parseJsonText` failures answer 413 or 400 with `{ success: false }`. A body whose `events` isn't a non-empty array gets 400 `{ success: false, message: "No analytics events provided." }`.
    2. `buildEventDocuments` runs with `clientIp`, the `user-agent` header (or `null`), `geoFromHeaders` and `now()`.
    3. With no documents, it answers 202 `{ success: true, accepted: 0, ids: settledIds }`.
    4. Otherwise it runs `insertMany(documents, { ordered: false })`.
       - Duplicates are fine: if every write error has code 11000, those events are already stored.
       - Normalise the errors with `[].concat(err.writeErrors ?? [])` first. The driver gives a single object rather than an array when there's only one.
       - `accepted` is the number of documents minus the number of duplicates.
       - Any other database error, or `getDb` throwing, answers 503 `{ success: false }`.
    5. It answers 202 `{ success: true, accepted: <documents stored now>, ids: settledIds }`.
  - **`handleContact` after the origin check:**
    1. `parseJsonText` failures answer 413 or 400.
    2. `normalizeContact`:
       - An error answers 400 `{ success: false, message: "All fields are required." }`.
       - A honeypot answers 200 `{ success: true, message: "Message sent successfully." }` and stores nothing, as the backend does.
    3. With a `cleanClientId(body.clientId)` whose message already exists (`findOne({ clientId })`), it answers 200 with the success body. There's no second message and no second email.
    4. It applies the backend's limit of 5 messages per hour per address (`contactRateLimiter`).
       - The check is `countDocuments({ ipAddress, createdAt: { $gte: new Date(now() - 3_600_000) } }) >= 5`.
       - Hitting it answers 429 `{ success: false, message: "You've sent several messages recently. Please try again later." }`.
       - The check is skipped when the IP is `""`.
    5. It runs `insertOne(buildMessageDocument(...))`. A duplicate key (11000) means two deliveries raced, so it answers 200 and sends no email.
    6. It awaits `sendEmail(fields)`.
       - On success it sets `{ emailDelivered: true, updatedAt }` with `updateOne`.
       - On failure it logs `Contact email error:` with the message and carries on; the message is safe in the inbox (backend lines 73–83).
       - The email is awaited before answering, because Vercel may freeze the function once the response is sent.
    7. It answers 200 `{ success: true, message: "Message sent successfully." }`. Any database error before the insert completes answers 503 `{ success: false }`.
- Produces from `server/vercel.js`:
  - **`readBodyText(req) -> Promise<string>`**
    - Reads the raw request stream.
    - If the stream yields nothing and `req.body` was already filled by Vercel's helpers, it uses that instead: a string as is, a Buffer as UTF-8, an object through `JSON.stringify`.
  - **`toVercelHandler(handle) -> (req, res) => Promise<void>`**
    - Calls `handle({ method, headers, bodyText })`.
    - Writes the status and headers, then `JSON.stringify(body)`, or nothing for a 204.
    - Every response also carries `Content-Type: application/json` and `Cache-Control: no-store`.
- `api/collect.js` is `export default toVercelHandler(handleCollect)`, and `api/contact.js` is the same with `handleContact`.

- [ ] **Step 1: Write the failing tests** in `server/handlers.test.mjs`

```js
import test from "node:test";
import assert from "node:assert/strict";
import { handleCollect, handleContact } from "./handlers.js";

const fakeDb = ({ insertManyError, existing = [], raceDuplicate = false, recent = 0 } = {}) => {
    const calls = { insertMany: [], insertOne: [], updateOne: [] };
    const collections = {
        analyticsevents: {
            insertMany: async (docs) => {
                calls.insertMany.push(docs);
                if (insertManyError) throw insertManyError;
                return { insertedCount: docs.length };
            },
        },
        messages: {
            findOne: async (q) => existing.find((m) => m.clientId === q.clientId) ?? null,
            countDocuments: async () => recent,
            insertOne: async (doc) => {
                calls.insertOne.push(doc);
                if (raceDuplicate) throw Object.assign(new Error("E11000"), { code: 11000 });
                return { insertedId: "m1" };
            },
            updateOne: async (...args) => { calls.updateOne.push(args); },
        },
    };
    return { db: { collection: (name) => collections[name] }, calls };
};

const env = { ALLOWED_ORIGINS: "https://knales179.github.io" };
const post = (body, headers = {}) => ({
    method: "POST",
    headers: {
        origin: "https://knales179.github.io", host: "portfolio-nales.vercel.app",
        "x-forwarded-for": "203.0.113.9", "user-agent": "UA", ...headers,
    },
    bodyText: typeof body === "string" ? body : JSON.stringify(body),
});
const deps = (db, extra = {}) => ({ getDb: async () => db, now: () => Date.UTC(2026, 10, 29, 12), env, sendEmail: async () => {}, ...extra });
const event = (eventId) => ({ type: "PAGE_VIEW", sessionId: "s-1", path: "/", eventId, age: 0 });

test("collect stores a batch and returns the settled ids", async () => {
    const { db, calls } = fakeDb();
    const res = await handleCollect(post({ events: [event("e-00000001")] }), deps(db));
    assert.equal(res.status, 202);
    assert.deepEqual(res.body, { success: true, accepted: 1, ids: ["e-00000001"] });
    assert.equal(res.headers["Access-Control-Allow-Origin"], "https://knales179.github.io");
    assert.equal(calls.insertMany[0][0].eventId, "e-00000001");
});

test("collect counts already-stored events as delivered", async () => {
    const dup = Object.assign(new Error("E11000"), { code: 11000, writeErrors: [{ code: 11000 }] });
    const res = await handleCollect(post({ events: [event("e-00000001")] }), deps(fakeDb({ insertManyError: dup }).db));
    assert.equal(res.status, 202);
    assert.deepEqual(res.body, { success: true, accepted: 0, ids: ["e-00000001"] });
});

test("collect answers 503 when the database fails, so the browser retries", async () => {
    const broken = fakeDb({ insertManyError: new Error("connection reset") }).db;
    assert.equal((await handleCollect(post({ events: [event("e-00000001")] }), deps(broken))).status, 503);
    const down = deps(null, { getDb: async () => { throw new Error("down"); } });
    assert.equal((await handleCollect(post({ events: [event("e-00000001")] }), down)).status, 503);
});

test("collect refuses foreign origins, big bodies and junk without writing", async () => {
    const { db, calls } = fakeDb();
    assert.equal((await handleCollect(post({ events: [event("e-00000001")] }, { origin: "https://evil.example" }), deps(db))).status, 403);
    assert.equal((await handleCollect(post("x".repeat(131_073)), deps(db))).status, 413);
    assert.equal((await handleCollect(post("{oops"), deps(db))).status, 400);
    assert.equal((await handleCollect(post({ events: [] }), deps(db))).status, 400);
    assert.equal(calls.insertMany.length, 0);
});

test("collect answers the preflight and refuses other methods", async () => {
    const { db } = fakeDb();
    const pre = await handleCollect({ ...post(""), method: "OPTIONS" }, deps(db));
    assert.equal(pre.status, 204);
    assert.equal(pre.headers["Access-Control-Allow-Methods"], "POST, OPTIONS");
    assert.equal((await handleCollect({ ...post(""), method: "GET" }, deps(db))).status, 405);
});

const message = (extra = {}) => ({ name: "Ana", email: "a@b.co", subject: "Hi", message: "Yo", clientId: "c-00000001", ...extra });
const counting = () => { const box = { count: 0, send: async () => { box.count += 1; } }; return box; };

test("contact stores the message, emails Ivhel and marks it delivered", async () => {
    const { db, calls } = fakeDb();
    const mail = counting();
    const res = await handleContact(post(message()), deps(db, { sendEmail: mail.send }));
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { success: true, message: "Message sent successfully." });
    assert.equal(calls.insertOne[0].clientId, "c-00000001");
    assert.equal(mail.count, 1);
    assert.equal(calls.updateOne[0][1].$set.emailDelivered, true);
});

test("a repeated delivery is acknowledged without a second message or email", async () => {
    const { db, calls } = fakeDb({ existing: [{ clientId: "c-00000001" }] });
    const mail = counting();
    assert.equal((await handleContact(post(message()), deps(db, { sendEmail: mail.send }))).status, 200);
    assert.equal(calls.insertOne.length, 0);
    assert.equal(mail.count, 0);
});

test("two deliveries racing store one message and send one email", async () => {
    const mail = counting();
    const res = await handleContact(post(message()), deps(fakeDb({ raceDuplicate: true }).db, { sendEmail: mail.send }));
    assert.equal(res.status, 200);
    assert.equal(mail.count, 0);
});

test("a failed email still keeps the message", async () => {
    const { db, calls } = fakeDb();
    const res = await handleContact(post(message()), deps(db, { sendEmail: async () => { throw new Error("brevo down"); } }));
    assert.equal(res.status, 200);
    assert.equal(calls.insertOne.length, 1);
    assert.equal(calls.updateOne.length, 0);
});

test("contact keeps the backend's rules: required fields, honeypot, 5 an hour", async () => {
    const { db, calls } = fakeDb({ recent: 5 });
    assert.equal((await handleContact(post(message({ email: "" })), deps(db))).status, 400);
    const bot = await handleContact(post(message({ company: "Acme" })), deps(db));
    assert.equal(bot.status, 200);
    assert.equal((await handleContact(post(message()), deps(db))).status, 429);
    assert.equal(calls.insertOne.length, 0);
});
```

- [ ] **Step 2: Run them to watch them fail**

Run: `npm test`
Expected: FAIL with `Cannot find module …/server/handlers.js`.

- [ ] **Step 3: Implement**

Write `server/db.js`, `server/handlers.js`, `server/vercel.js`, `api/collect.js` and `api/contact.js`, and run `npm install mongodb`.

- [ ] **Step 4: Run all the checks**

Run: `npm test && npm run build && npm run lint`
Expected:
- Tests pass.
- The build is unaffected, because Vite never imports `api/` or `server/`.
- Lint shows no new problems.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json server/db.js server/handlers.js server/handlers.test.mjs server/vercel.js api/collect.js api/contact.js
git commit -m "feat(api): /api/collect and /api/contact write straight to MongoDB"
```

---

### Task 6: The outbox

**Files:**
- Create: `src/analytics/outbox.js`, `src/analytics/outbox.test.mjs`
- Modify: `package.json`. Run `npm install -D fake-indexeddb`.

**Interfaces:**
- Consumes: nothing.
- Produces constants:
  - `OUTBOX_DB = "ibell-outbox"`, `OUTBOX_STORE = "items"` (keyPath `id`), `OUTBOX_VERSION = 1`.
  - `SYNC_TAG = "ibell-outbox"`.
  - `MAX_EVENT_ITEMS = 500`, `MAX_EVENT_AGE_MS = 30 * 24 * 60 * 60 * 1000`.
- Produces the item shape `{ id: string, kind: "event" | "contact", createdAt: number, payload: object }`. The `id` is the event's `eventId` or the message's `clientId`.
- Produces `createOutbox({ indexedDB = globalThis.indexedDB, openTimeoutMs = 3000 } = {}) -> Outbox`. Its methods:
  - **Methods:**
    - `add(item) -> Promise<void>`.
    - `peek(kind, limit = Infinity) -> Promise<Item[]>`: oldest `createdAt` first, ties broken by `id`.
    - `remove(ids: string[]) -> Promise<void>`.
    - `prune(now) -> Promise<void>`: removes events older than `MAX_EVENT_AGE_MS`, then the oldest events beyond `MAX_EVENT_ITEMS`. It never removes a contact.
    - `isPersistent() -> boolean`: false while it's running in memory.
  - **Choosing a backend.** On first use it opens IndexedDB. It falls back to an in-memory `Map` when `indexedDB` is missing, when `open` errors or is blocked, or when it doesn't answer within `openTimeoutMs`.
  - **Errors.** A failing operation is swallowed. No method ever rejects.
  - **Order.** Operations run in the order they're called, so an `add` followed straight away by a `peek` sees the item, even when the `add` wasn't awaited.

- [ ] **Step 1: Write the failing tests** in `src/analytics/outbox.test.mjs`

```js
import test from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { createOutbox, MAX_EVENT_ITEMS } from "./outbox.js";

const DAY = 86_400_000;
const item = (id, kind = "event", createdAt = 1000) => ({ id, kind, createdAt, payload: { n: id } });

test("items survive a new outbox on the same database, as after a reload", async () => {
    const idb = new IDBFactory();
    await createOutbox({ indexedDB: idb }).add(item("e1"));
    const again = createOutbox({ indexedDB: idb });
    assert.deepEqual(await again.peek("event"), [item("e1")]);
    assert.equal(again.isPersistent(), true);
});

test("peek filters by kind, oldest first, with a limit", async () => {
    const box = createOutbox({ indexedDB: new IDBFactory() });
    await box.add(item("e2", "event", 2000));
    await box.add(item("e1", "event", 1000));
    await box.add(item("c1", "contact", 1500));
    assert.deepEqual((await box.peek("event", 1)).map((i) => i.id), ["e1"]);
    assert.deepEqual((await box.peek("contact")).map((i) => i.id), ["c1"]);
});

test("remove deletes only the given ids", async () => {
    const box = createOutbox({ indexedDB: new IDBFactory() });
    await box.add(item("e1"));
    await box.add(item("e2", "event", 2000));
    await box.remove(["e1", "nope"]);
    assert.deepEqual((await box.peek("event")).map((i) => i.id), ["e2"]);
});

test("prune drops old and surplus events but keeps every contact", async () => {
    const box = createOutbox({ indexedDB: new IDBFactory() });
    const now = 100 * DAY;
    await box.add(item("old", "event", now - 31 * DAY));
    await box.add(item("oldContact", "contact", now - 90 * DAY));
    for (let i = 0; i < MAX_EVENT_ITEMS + 2; i += 1) await box.add(item(`e${i}`, "event", now - 1000 + i));
    await box.prune(now);
    const events = await box.peek("event");
    assert.equal(events.length, MAX_EVENT_ITEMS);
    assert.equal(events[0].id, "e2");
    assert.deepEqual((await box.peek("contact")).map((i) => i.id), ["oldContact"]);
});

test("without IndexedDB the outbox works in memory and says so", async () => {
    const box = createOutbox({ indexedDB: undefined });
    await box.add(item("e1"));
    assert.deepEqual((await box.peek("event")).map((i) => i.id), ["e1"]);
    assert.equal(box.isPersistent(), false);
});

test("a database that refuses to open falls back to memory", async () => {
    const refusing = { open() { const req = {}; queueMicrotask(() => req.onerror?.(new Event("error"))); return req; } };
    const box = createOutbox({ indexedDB: refusing });
    await box.add(item("e1"));
    assert.equal((await box.peek("event")).length, 1);
    assert.equal(box.isPersistent(), false);
});

test("a database that never answers falls back to memory after the timeout", async () => {
    const box = createOutbox({ indexedDB: { open: () => ({}) }, openTimeoutMs: 10 });
    await box.add(item("e1"));
    assert.equal((await box.peek("event")).length, 1);
    assert.equal(box.isPersistent(), false);
});
```

- [ ] **Step 2: Run them to watch them fail**

Run: `npm test`
Expected: FAIL with `Cannot find module …/src/analytics/outbox.js`.

- [ ] **Step 3: Implement `src/analytics/outbox.js`**

- Create the object store with keyPath `id` in `onupgradeneeded`.
- `peek` can `getAll()` and sort in JavaScript, since the store holds at most about 500 small items.
- The module must not touch `window` or `import.meta.env`, so it runs under node and inside the service worker's logic.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json src/analytics/outbox.js src/analytics/outbox.test.mjs
git commit -m "feat(analytics): on-device outbox with a memory fallback"
```

---

### Task 7: The sender

**Files:**
- Create: `src/analytics/sender.js`, `src/analytics/sender.test.mjs`

**Interfaces:**
- Consumes `createOutbox` from Task 6.
- Produces constants: `BACKOFF_MS = [10_000, 30_000, 120_000, 600_000]`, `MAX_BATCH = 50`, `MAX_PAYLOAD_BYTES = 60_000`. The payload cap stays under the browsers' 64 KB limit for keepalive and beacon bodies.
- Produces these pure helpers:
  - **Wire format:**
    - `toWireEvent(item, now) -> { ...item.payload, eventId: item.id, age: Math.max(0, now - item.createdAt) }`.
    - `toWireContact(item) -> { ...item.payload, clientId: item.id }`.
  - **`buildBatch(items, now) -> { body, sent }`**
    - `body` is `JSON.stringify({ events })`.
    - Items are added in order while there are at most 50 and the UTF-8 body stays at or under 60 000 bytes. A batch always takes at least one item.
  - **`collectOutcome(status, body, sent) -> { remove: string[], retry: boolean }`**
    - On 2xx: remove `body.ids` ∩ sent ids when `body.ids` is an array, otherwise every sent id; `retry` is false.
    - On 413: remove every sent id; `retry` is false.
    - Anything else (0 for a network error, 400, 403, 429, 5xx): remove nothing; `retry` is true.
  - **`contactOutcome(status) -> "remove" | "retry"`**
    - `"remove"` only on 2xx. A message is never thrown away.
- Produces `createSender({ outbox, post, beacon, collectUrl, contactUrl, now = Date.now, setTimer = setTimeout, clearTimer = clearTimeout, createId }) -> Sender`.
  - **Injected functions:**
    - `post(url, bodyText) -> Promise<{ status: number, body: unknown }>`. It reports status 0 on a network error and never throws.
    - `beacon(url, bodyText) -> boolean`.
  - **`enqueue(kind, payload, id = createId()) -> Item`**
    - It's synchronous. It stamps `createdAt = now()`, keeps the item in an in-memory mirror of this page's unconfirmed items, and calls `outbox.add(item)` without awaiting it.
    - Enqueueing a contact clears the contact backoff: a new message is tried right away.
  - **`pendingCount(kind) -> number`**: the number of items of that kind in the mirror.
  - **`flushEvents()` and `flushContacts()`, each returning `Promise<void>`:**
    - **One run per kind.** A call made while a run is going returns that run's promise. A call made before the kind's backoff time has passed does nothing.
    - **What's sent.** It reads `outbox.peek(kind)` merged with the mirror, deduplicated by `id` and sorted like `peek` (oldest first, ties by `id`). Events go in `buildBatch` batches; contacts go one at a time as `toWireContact`.
    - **Removing.** Confirmed ids leave both the outbox and the mirror.
    - **Continuing.** It keeps going while items remain and the last send removed at least one.
    - **Backing off.** On `retry` it stops. The *n*-th failure in a row waits `BACKOFF_MS[Math.min(n - 1, 3)]`, set with `setTimer(run, delay)`; no flush of that kind runs before then. Failures are counted per kind, and any success resets the count to 0.
    - **Development.** When the kind's URL is `null`, it does nothing.
  - **`beaconEvents() -> boolean`**
    - It sends the mirror's events, at most once each per page, through `beacon` in one `buildBatch`.
    - It removes nothing, because a beacon can't confirm. A later flush or the next visit resends, and the server ignores the repeat.
    - It returns false when there's nothing to send or no URL.
  - **`stop()`**: clears any pending timer.

- [ ] **Step 1: Write the failing tests** in `src/analytics/sender.test.mjs`

```js
import test from "node:test";
import assert from "node:assert/strict";
import { createOutbox } from "./outbox.js";
import { createSender, buildBatch, collectOutcome, contactOutcome } from "./sender.js";

const setup = ({ replies = [], collectUrl = "https://v.app/api/collect", contactUrl = "https://v.app/api/contact", outbox = createOutbox({ indexedDB: undefined }) } = {}) => {
    const posts = [];
    const beacons = [];
    const timers = [];
    let clock = 1_000_000;
    let n = 0;
    const sender = createSender({
        outbox, collectUrl, contactUrl,
        post: async (url, body) => { posts.push({ url, body: JSON.parse(body) }); return replies.shift() ?? { status: 0, body: null }; },
        beacon: (url, body) => { beacons.push({ url, body: JSON.parse(body) }); return true; },
        now: () => clock,
        setTimer: (fn, ms) => { timers.push(ms); return timers.length; },
        clearTimer: () => {},
        createId: () => `id-${String(++n).padStart(6, "0")}`,
    });
    return { sender, outbox, posts, beacons, timers, tick: (ms) => { clock += ms; } };
};

test("collectOutcome decides what can be forgotten", () => {
    const sent = [{ id: "a" }, { id: "b" }];
    assert.deepEqual(collectOutcome(202, { ids: ["a", "zzz"] }, sent), { remove: ["a"], retry: false });
    assert.deepEqual(collectOutcome(200, {}, sent), { remove: ["a", "b"], retry: false });
    assert.deepEqual(collectOutcome(413, null, sent), { remove: ["a", "b"], retry: false });
    for (const status of [0, 400, 403, 429, 500, 503]) {
        assert.deepEqual(collectOutcome(status, null, sent), { remove: [], retry: true }, String(status));
    }
});

test("contactOutcome never throws a message away", () => {
    assert.equal(contactOutcome(200), "remove");
    for (const status of [0, 400, 403, 413, 429, 503]) assert.equal(contactOutcome(status), "retry");
});

test("buildBatch stops at 50 events or 60 000 bytes", () => {
    const small = Array.from({ length: 80 }, (_, i) => ({ id: `e${i}`, kind: "event", createdAt: 0, payload: { target: "x".repeat(100) } }));
    assert.equal(buildBatch(small, 0).sent.length, 50);
    const big = Array.from({ length: 50 }, (_, i) => ({ id: `e${i}`, kind: "event", createdAt: 0, payload: { target: "x".repeat(2000) } }));
    const { body, sent } = buildBatch(big, 0);
    assert.ok(new TextEncoder().encode(body).length <= 60_000);
    assert.ok(sent.length > 0 && sent.length < 50);
});

test("a confirmed batch leaves the outbox; the wire event carries its id and age", async () => {
    const s = setup({ replies: [{ status: 202, body: { ids: ["e-00000001"] } }] });
    s.sender.enqueue("event", { type: "PAGE_VIEW", path: "/" }, "e-00000001");
    s.tick(5000);
    await s.sender.flushEvents();
    assert.deepEqual(s.posts[0].body.events[0], { type: "PAGE_VIEW", path: "/", eventId: "e-00000001", age: 5000 });
    assert.equal(s.sender.pendingCount("event"), 0);
    assert.deepEqual(await s.outbox.peek("event"), []);
});

test("a flush keeps going while the server keeps settling", async () => {
    const s = setup({ replies: [{ status: 202, body: {} }, { status: 202, body: {} }] });
    for (let i = 0; i < 60; i += 1) s.sender.enqueue("event", { i });
    await s.sender.flushEvents();
    assert.equal(s.posts.length, 2);
    assert.deepEqual(await s.outbox.peek("event"), []);
});

test("failed sends keep the items and back off 10 s, 30 s, 2 min, then 10 min", async () => {
    const s = setup({ replies: [{ status: 503 }, { status: 0 }, { status: 403 }, { status: 400 }, { status: 429 }] });
    s.sender.enqueue("event", { type: "PAGE_VIEW" });
    for (let i = 0; i < 5; i += 1) {
        await s.sender.flushEvents();
        s.tick(s.timers.at(-1));
    }
    assert.deepEqual(s.timers, [10_000, 30_000, 120_000, 600_000, 600_000]);
    assert.equal(s.posts.length, 5);
    assert.equal((await s.outbox.peek("event")).length, 1);
});

test("a flush during the backoff waits for it", async () => {
    const s = setup({ replies: [{ status: 503 }] });
    s.sender.enqueue("event", {});
    await s.sender.flushEvents();
    await s.sender.flushEvents();
    assert.equal(s.posts.length, 1);
});

test("a success resets the backoff", async () => {
    const s = setup({ replies: [{ status: 503 }, { status: 202, body: {} }, { status: 503 }] });
    s.sender.enqueue("event", {});
    await s.sender.flushEvents();
    s.tick(10_000);
    await s.sender.flushEvents();
    s.sender.enqueue("event", {});
    await s.sender.flushEvents();
    assert.deepEqual(s.timers, [10_000, 10_000]);
});

test("two flushes at once send once", async () => {
    const s = setup({ replies: [{ status: 202, body: {} }] });
    s.sender.enqueue("event", {});
    await Promise.all([s.sender.flushEvents(), s.sender.flushEvents()]);
    assert.equal(s.posts.length, 1);
});

test("items from an earlier visit are sent too", async () => {
    const outbox = createOutbox({ indexedDB: undefined });
    await outbox.add({ id: "e-earlier1", kind: "event", createdAt: 1, payload: { type: "PAGE_EXIT" } });
    const s = setup({ outbox, replies: [{ status: 202, body: {} }] });
    await s.sender.flushEvents();
    assert.equal(s.posts[0].body.events[0].eventId, "e-earlier1");
});

test("beaconEvents sends each unconfirmed event once and keeps it", async () => {
    const s = setup();
    s.sender.enqueue("event", {}, "e-00000001");
    assert.equal(s.sender.beaconEvents(), true);
    assert.equal(s.sender.beaconEvents(), false);
    s.sender.enqueue("event", {}, "e-00000002");
    s.sender.beaconEvents();
    assert.deepEqual(s.beacons.map((b) => b.body.events.map((e) => e.eventId)), [["e-00000001"], ["e-00000002"]]);
    assert.equal(s.sender.pendingCount("event"), 2);
});

test("contacts go one at a time and stay until a server confirms them", async () => {
    const s = setup({ replies: [{ status: 503 }, { status: 200 }] });
    s.sender.enqueue("contact", { name: "Ana" }, "c-00000001");
    await s.sender.flushContacts();
    assert.equal((await s.outbox.peek("contact")).length, 1);
    s.tick(10_000);
    await s.sender.flushContacts();
    assert.equal((await s.outbox.peek("contact")).length, 0);
    assert.deepEqual(s.posts[1], { url: "https://v.app/api/contact", body: { name: "Ana", clientId: "c-00000001" } });
});

test("a new message skips the contact backoff", async () => {
    const s = setup({ replies: [{ status: 503 }, { status: 200 }, { status: 200 }] });
    s.sender.enqueue("contact", { n: 1 }, "c-00000001");
    await s.sender.flushContacts();
    s.sender.enqueue("contact", { n: 2 }, "c-00000002");
    await s.sender.flushContacts();
    assert.equal(s.posts.length, 3);
    assert.deepEqual(await s.outbox.peek("contact"), []);
});

test("with no URLs (development) nothing is sent and nothing is lost", async () => {
    const s = setup({ collectUrl: null, contactUrl: null });
    s.sender.enqueue("event", {});
    await s.sender.flushEvents();
    assert.equal(s.sender.beaconEvents(), false);
    assert.equal(s.posts.length, 0);
    assert.equal((await s.outbox.peek("event")).length, 1);
});
```

- [ ] **Step 2: Run them to watch them fail**

Run: `npm test`
Expected: FAIL with `Cannot find module …/src/analytics/sender.js`.

- [ ] **Step 3: Implement `src/analytics/sender.js`**

The sender owns the decisions and nothing environmental: no `fetch`, `navigator`, `window` or `import.meta.env`. All of those come in through the arguments.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/analytics/sender.js src/analytics/sender.test.mjs
git commit -m "feat(analytics): batching sender with backoff and beacon"
```

---

### Task 8: Wire it into the site

**Files:**
- Create:
  - `src/analytics/config.js`
  - `src/analytics/delivery.js`
  - `public/outbox-sw.js`
  - `src/analytics/outbox-sw.test.mjs`
- Modify:
  - `src/analytics/tracker.js`
  - `src/analytics/ids.js`: export `createId`, lines 22–36.
  - `src/services/contactApi.js`
  - `eslint.config.js`: add `{ files: ["public/outbox-sw.js"], languageOptions: { globals: globals.serviceworker } }`.

**Interfaces:**
- Consumes:
  - Task 6: `createOutbox`, `SYNC_TAG`, `OUTBOX_DB`, `OUTBOX_STORE`, `OUTBOX_VERSION`.
  - Task 7: `createSender`, `MAX_BATCH`, `MAX_PAYLOAD_BYTES`.
  - Task 4: `normalizeContact`.
- Produces from `src/analytics/config.js`:
  - `PRODUCTION_API_ORIGIN`: `https://` plus the production domain Ivhel confirmed.
  - **`API_ORIGIN`**, decided in this order:
    - `VITE_API_ORIGIN` when it's set.
    - Otherwise `null` in development (`import.meta.env.DEV`). `npm run dev` then sends nothing, so local testing never pollutes the live analytics. Today it does.
    - Otherwise `""` on Vercel builds (`BASE_URL === "/"`), which keeps calls same-origin.
    - Otherwise `PRODUCTION_API_ORIGIN`, for the GitHub Pages build.
  - `COLLECT_URL` is `` `${API_ORIGIN}/api/collect` `` and `CONTACT_URL` is `` `${API_ORIGIN}/api/contact` ``. Both are `null` when `API_ORIGIN` is `null`.
  - The file reads `const env = import.meta.env || {}`, so it can load under node.
- Produces from `src/analytics/delivery.js`:
  - **`getSender() -> Sender`**: one per page, built from:
    - `createOutbox()`.
    - A `post` that runs `fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body, keepalive: true, credentials: "omit" })`. It resolves to `{ status, body: parsed JSON or null }`, with status 0 when `fetch` throws. `text/plain` keeps it a simple request, so there's no CORS preflight, and keepalive lets a contact outlive a closing tab.
    - A `beacon` that's `navigator.sendBeacon(url, body)` when available. A string body is sent as `text/plain`.
    - `createId` from `ids.js`.
  - **`startDelivery() -> void`**: runs once per page.
    - Two seconds after `load`, it runs `outbox.prune(Date.now())`, then `flushEvents()` and `flushContacts()`, which sends anything from earlier visits.
    - On `online` it flushes both kinds.
    - When `"serviceWorker" in navigator && "SyncManager" in window` and the URLs aren't `null`, it registers `` `${BASE_URL}outbox-sw.js?collect=${encodeURIComponent(absoluteCollectUrl)}&contact=${encodeURIComponent(absoluteContactUrl)}` `` with `{ scope: BASE_URL }` and keeps the registration. It never registers in Safari or Firefox, which have no Background Sync.
  - **`requestBackgroundSync() -> void`**: calls `registration.sync.register(SYNC_TAG)` on the kept registration and ignores errors. Without a registration, it does nothing.
- `src/analytics/tracker.js` keeps the same four exports:
  - **`track(type, data)`**
    - Keeps its window and admin-session checks, `touchSession()`, and today's payload fields minus `ts`.
    - Calls `getSender().enqueue("event", payload)`.
    - Calls `flushEvents()` once `pendingCount("event") >= 10`.
  - **`flush(useBeacon = false)`**
    - With a beacon, it runs `beaconEvents()`, then `requestBackgroundSync()`.
    - Otherwise it runs `flushEvents()`.
  - **`startTracker()`**: calls `startDelivery()`, keeps the 10 s interval (now calling `flushEvents()`), and keeps the hide and `pagehide` listeners calling `flush(true)`.
- **`sendContactMessage(formData)`** in `src/services/contactApi.js` resolves to `{ success: true, message: "Message sent successfully.", queued }`:
  - A `normalizeContact` error throws `new Error("All fields are required.")`. The forms already show `error.message`.
  - A filled honeypot resolves with `queued: false` and stores nothing.
  - Otherwise it calls `getSender().enqueue("contact", fields)` (the item's `id` is the `clientId`), `flushContacts()` without awaiting it, and `requestBackgroundSync()`, then resolves with `queued: true`.
- `public/outbox-sw.js` is a classic script with no `fetch` handler, so it never touches page loads or caching:
  - **Constants** must equal Tasks 6–7 (a test checks): `const DB = "ibell-outbox"`, `const STORE = "items"`, `const VERSION = 1`, `const TAG = "ibell-outbox"`, `const MAX_BATCH = 50`, `const MAX_PAYLOAD_BYTES = 60000`.
  - **URLs** come from its own query string.
  - **Lifecycle.** `install` calls `skipWaiting()`, and `activate` calls `clients.claim()`.
  - **`sync` with `TAG`** runs `event.waitUntil(drain())`. `drain()` works like this:
    - It opens the database, creating the store the same way `outbox.js` does, and reads every item.
    - Events go in batches built like `buildBatch` and `toWireEvent`; returned `ids` are removed on 2xx.
    - Contacts go one at a time as `toWireContact` and are removed on 2xx.
    - If anything is left, it throws, so the browser retries the sync later.
    - It only removes what a server confirmed, and leaves the 413 rule to the page.

- [ ] **Step 1: Write the failing test** in `src/analytics/outbox-sw.test.mjs`

```js
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OUTBOX_DB, OUTBOX_STORE, OUTBOX_VERSION, SYNC_TAG } from "./outbox.js";
import { MAX_BATCH, MAX_PAYLOAD_BYTES } from "./sender.js";

const sw = readFileSync(new URL("../../public/outbox-sw.js", import.meta.url), "utf8");

test("the service worker uses the outbox's names and limits", () => {
    assert.match(sw, new RegExp(`const DB = "${OUTBOX_DB}"`));
    assert.match(sw, new RegExp(`const STORE = "${OUTBOX_STORE}"`));
    assert.match(sw, new RegExp(`const VERSION = ${OUTBOX_VERSION}\\b`));
    assert.match(sw, new RegExp(`const TAG = "${SYNC_TAG}"`));
    assert.match(sw, new RegExp(`const MAX_BATCH = ${MAX_BATCH}\\b`));
    assert.match(sw, new RegExp(`const MAX_PAYLOAD_BYTES = ${MAX_PAYLOAD_BYTES}\\b`));
});

test("the service worker never handles page requests", () => {
    assert.doesNotMatch(sw, /addEventListener\(\s*["']fetch["']/);
});
```

- [ ] **Step 2: Run it to watch it fail**

Run: `npm test`
Expected: FAIL with `ENOENT … public/outbox-sw.js`.

- [ ] **Step 3: Implement**

- Export `createId` from `ids.js`.
- Write `config.js` with `PRODUCTION_API_ORIGIN` set to the confirmed domain.
- Write `delivery.js`.
- Rewrite `tracker.js` and `contactApi.js` against the interfaces above.
- Write `public/outbox-sw.js`.
- Add the ESLint block.

- [ ] **Step 4: Run all the checks**

Run: `npm test && npm run build && npm run lint`
Expected:
- Tests pass.
- The build passes, and `dist/outbox-sw.js` exists.
- Lint shows no new problems.

- [ ] **Step 5: Check in the browser locally**

In `npm run dev`:
- The pages behave as before, and the console shows no errors from `src/analytics`.
- The contact form shows "Message sent successfully! I'll get back to you soon." at once.
- DevTools > Application > IndexedDB > `ibell-outbox` > `items` holds the page views and the test message. Development sends nothing.
- Network shows no `collect`, `contact` or `onrender …/analytics/collect` requests.

Then delete the `ibell-outbox` database in DevTools, so the test message never leaves this browser.

- [ ] **Step 6: Commit**

```bash
git add src/analytics/config.js src/analytics/delivery.js src/analytics/tracker.js src/analytics/ids.js \
  src/analytics/outbox-sw.test.mjs src/services/contactApi.js public/outbox-sw.js eslint.config.js
git commit -m "feat(analytics): send activity and contact through the outbox to Vercel"
```

---

### Task 9: Deploy and prove it end to end

**Files:** none. This task is a checkpoint with Ivhel.

**Interfaces:**
- Consumes everything above, plus Ivhel's setup from "Before you start".
- Produces evidence that it works on Vercel.

- [ ] **Step 1: Confirm the setup**

Ask Ivhel to confirm that the Vercel environment variables and the database network access from "Before you start" are done.

- [ ] **Step 2: Push the frontend branch, with Ivhel's OK**

Run: `git push -u origin rework/2-activity`
Vercel builds a preview, and GitHub Pages ignores the push. Ivhel sends the preview URL.

- [ ] **Step 3: Ivhel checks the functions from the preview page**

Vercel protects previews by default, so this runs in Ivhel's signed-in browser. Ivhel opens the preview, opens the DevTools Console, and pastes:

```js
(async () => {
    const id = `plan2-${Date.now()}`;
    const send = (path, body) => fetch(path, {
        method: "POST", headers: { "Content-Type": "text/plain" },
        body: typeof body === "string" ? body : JSON.stringify(body),
    }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));
    const batch = { events: [{ type: "PAGE_VIEW", sessionId: id, path: "/", eventId: `${id}-e`, age: 0 }] };
    const a = await send("/api/collect", batch);
    console.log(a.status === 202 && a.body.accepted === 1 ? "PASS" : "FAIL", "collect stores", a);
    const b = await send("/api/collect", batch);
    console.log(b.status === 202 && b.body.accepted === 0 ? "PASS" : "FAIL", "collect ignores the repeat", b);
    const c = await send("/api/collect", "{oops");
    console.log(c.status === 400 ? "PASS" : "FAIL", "collect refuses junk", c);
    const msg = { name: "Plan 2 check", email: "check@example.com", subject: `Check ${id}`,
        message: "Test from the Plan 2 deploy check. Safe to delete.", clientId: `${id}-c` };
    const d = await send("/api/contact", msg);
    console.log(d.status === 200 ? "PASS" : "FAIL", "contact stores and emails", d);
    const e = await send("/api/contact", msg);
    console.log(e.status === 200 ? "PASS" : "FAIL", "contact ignores the repeat", e);
    const f = await send("/api/contact", { ...msg, clientId: `${id}-x`, email: "" });
    console.log(f.status === 400 ? "PASS" : "FAIL", "contact refuses a missing field", f);
})();
```

Expected:
- Six `PASS` lines.
- Exactly one email titled `Portfolio Contact: Check plan2-…`.
- Exactly one matching message in the admin Messages inbox. Ivhel archives it afterwards.

If any line shows a 503, the database isn't reachable. Check `MONGODB_URI` and the database network access; the function's error is under Vercel > project > Logs.

- [ ] **Step 4: Ivhel checks the outbox on the preview**
1. **Normal sending.** Browse `/#/`, `/#/projects` and `/#/about`. Network shows `collect` returning 202 with `ids`, and Application > IndexedDB > `ibell-outbox` > `items` empties after each send.
2. **Offline.** In Network, switch to Offline and browse two pages.
   - Items wait in `items`. The pages work, and the console shows no errors from the app.
   - Switch back to Online. The waiting items go out within a few seconds, and the store empties.
3. **Background Sync (Chrome).** Application > Service Workers lists `outbox-sw.js` as activated.
   - Go Offline and browse a page, then go back Online.
   - Type `ibell-outbox` into the Sync box and press Sync. Network shows the worker's `collect` request (gear icon), and the store empties.
4. **Contact.** On `/#/contact`, the success message appears at once and Network shows `contact` returning 200.
   - Then submit a second message and close the tab within a second.
   - Both emails arrive, and both messages are in the inbox. Ivhel archives them.
5. **Dashboard.** The admin dashboard shows today's preview visits with device and country filled in.

- [ ] **Step 5: After Ivhel merges to `main` (their call)**

Merging deploys both sites. On https://knales179.github.io/portfolio-Nales/:
- The `collect` requests go to `https://<production domain>/api/collect` and return 202.
- The response's `Access-Control-Allow-Origin` names the GitHub Pages origin.
- A 403 means `ALLOWED_ORIGINS` is missing or misspelled on Vercel. Items wait until it's fixed.

---

### Task 10 (optional): Portfolio in numbers from Vercel

Do this task only if Ivhel keeps "Portfolio in numbers" (spec §15). If Ivhel drops it, skip the task; Plan 4 removes `Insights` from the homepage. If Ivhel still hasn't decided when Task 9 is done, ask.

**Files:**
- Create: `server/stats.js`, `server/stats.test.mjs`, `api/stats.js`
- Modify:
  - `src/services/publicAnalyticsApi.js`
  - `server/vercel.js`: handler headers override the adapter's defaults.

**Interfaces:**
- Consumes `getDb`, `toVercelHandler` and `corsHeaders`/`originAllowed` (Tasks 2 and 5), and `API_ORIGIN` (Task 8).
- Produces **`computePublicStats(db, now) -> Promise<object>`**
  - A port of backend `computePublicAnalytics` (`analyticsController.js:2214-2397`) to the native driver.
  - It's one `$match` plus `$facet` aggregation. Run it as `db.collection("analyticsevents").aggregate(pipeline).toArray()` in place of `AnalyticsEvent.aggregate(pipeline)`.
  - The window is the same: UTC midnight 30 days before `now`, through `now` (`PUBLIC_ANALYTICS_WINDOW_DAYS = 30`, lines 2215–2224).
  - The post-processing and the returned object are the same (lines 2333–2397). `updatedAt` uses `now` in place of `new Date()`.
- Produces **`handleStats(request, deps)`**
  - **Methods:** GET, or OPTIONS for a 204. Anything else gets 405.
  - **Success:** 200 `{ success: true, data }` with `Cache-Control: public, s-maxage=600, stale-while-revalidate=3600`. Vercel's edge answers from cache for 10 minutes and refreshes in the background, so the homepage never waits on the database.
  - **Failure:** a database error gets 503 `{ success: false }` with no cache header.
  - **CORS:** as the other handlers.
- `api/stats.js` is `export default toVercelHandler(handleStats)`.
- **`getPublicAnalytics()`**
  - Fetches `` `${API_ORIGIN}/api/stats` `` and returns `data` or `null`, as today.
  - When `API_ORIGIN` is `null`, as in development, it returns `null` without a request. The section already renders nothing without data.

- [ ] **Step 1: Write the failing tests** in `server/stats.test.mjs`
- **`computePublicStats` asks for the backend's window and shapes the answer like the backend.** A fake `db` records the pipeline and returns one canned `$facet` result:
  - For `now = Date.UTC(2026, 10, 29, 15)`, assert that the `$match` is `{ createdAt: { $gte: new Date(Date.UTC(2026, 9, 30)), $lte: new Date(now) } }`.
  - Assert that the result deep-equals the object built by hand from the backend's post-processing (lines 2333–2397) for that canned result.
- **`handleStats` caches successes and never caches failures.** A 200 carries the `s-maxage` header, and a 503 doesn't.

- [ ] **Step 2: Run them to watch them fail**

Run: `npm test`
Expected: FAIL with `Cannot find module …/server/stats.js`.

- [ ] **Step 3: Implement**

Write `server/stats.js` and `api/stats.js`, and point `getPublicAnalytics` at the new URL.

- [ ] **Step 4: Run the checks**

Run: `npm test && npm run build && npm run lint`
Expected: everything passes, and lint shows no new problems.

- [ ] **Step 5: Check on a preview, after the next push with Ivhel's OK**
- The homepage shows the numbers section.
- `/api/stats` returns 200 with the cache header.
- A reload shows `x-vercel-cache: HIT`.
- Network shows no `onrender` request.

- [ ] **Step 6: Commit**

```bash
git add server/stats.js server/stats.test.mjs api/stats.js server/vercel.js src/services/publicAnalyticsApi.js
git commit -m "feat(api): serve Portfolio in numbers from a cached Vercel function"
```

**Done when:**
- `npm test` passes in the frontend.
- The backend models carry the two new fields.
- The Task 9 checks pass on a preview.
- Public pages make no request to Render, except the admin pages once logged in.
- Both branches are ready for Ivhel to merge when they choose.
