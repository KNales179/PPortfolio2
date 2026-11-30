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
