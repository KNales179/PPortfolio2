import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { usePortfolioContent } from "./usePortfolioContent.js";
import { useProjects } from "./useProjects.js";
import { DEFAULT_RESUME_HREF, resumeHref } from "./siteAssets.js";
import { RETIRED_MESSAGE, toContent, toProjects, withBase } from "./localContent.js";

const readData = (name) => JSON.parse(readFileSync(new URL(`./data/${name}`, import.meta.url), "utf8"));

test("usePortfolioContent serves content.json with the same keys as before", async () => {
    const result = usePortfolioContent();
    assert.deepEqual(Object.keys(result).sort(), [
        "archiveItem", "content", "createItem", "error", "loading", "refreshing",
        "reorderItems", "replaceResume", "restoreItem", "updateItem", "updateText",
    ]);
    assert.deepEqual(result.content, withBase(toContent(readData("content.json")), "/"), "image paths carry the site base");
    assert.equal(result.loading, false);
    assert.equal(result.error, null);
    assert.equal(result.refreshing, false);
    await assert.rejects(result.updateItem("skills", "x", {}), { message: RETIRED_MESSAGE });
    assert.equal(usePortfolioContent(), result, "same object on every call");
});

test("useProjects serves projects.json with the same keys as before", async () => {
    const result = useProjects();
    assert.deepEqual(Object.keys(result).sort(), [
        "archive", "create", "error", "loading", "projects", "refreshing",
        "reorder", "restore", "updateField", "updateFields",
    ]);
    assert.deepEqual(result.projects, withBase(toProjects(readData("projects.json")), "/"), "image paths carry the site base");
    assert.equal(result.loading, false);
    await assert.rejects(result.reorder(["a"]), { message: RETIRED_MESSAGE });
    assert.equal(useProjects(), result, "same object on every call");
});

test("the résumé link is always the bundled file", () => {
    const uploaded = { text: { site: { resumeUrl: "https://res.cloudinary.com/old.pdf" } } };
    assert.equal(resumeHref(uploaded), DEFAULT_RESUME_HREF);
    assert.match(DEFAULT_RESUME_HREF, /Nales_Ivhel_Resume\.pdf$/);
});
