import test from "node:test";
import assert from "node:assert/strict";
import { PAGES, pathFor, pageFromPath, previewHref } from "./pages.js";

test("the five public pages, in nav order, with Work as the projects label", () => {
    assert.deepEqual(PAGES.map((page) => page.id), ["home", "projects", "certificates", "about", "contact"]);
    assert.equal(PAGES.find((page) => page.id === "projects").label, "Work");
});

test("pathFor gives each page its real route and sends anything unknown home", () => {
    assert.equal(pathFor("home"), "/");
    assert.equal(pathFor("projects"), "/projects");
    assert.equal(pathFor("contact"), "/contact");
    assert.equal(pathFor("nope"), "/");
});

test("pageFromPath reads a route back, forgiving case and a trailing slash", () => {
    assert.equal(pageFromPath("/"), "home");
    assert.equal(pageFromPath("/projects"), "projects");
    assert.equal(pageFromPath("/About"), "about");
    assert.equal(pageFromPath("/projects/"), "projects");
    assert.equal(pageFromPath("/styles"), null);
    assert.equal(pageFromPath(""), "home");
});

test("previewHref keeps the visitor inside /styles, leaving page off for home", () => {
    assert.equal(previewHref("terminal", "projects"), "/styles?style=terminal&page=projects");
    assert.equal(previewHref("terminal", "home"), "/styles?style=terminal");
    assert.equal(previewHref("terminal", "nope"), "/styles?style=terminal");
    assert.equal(previewHref("terminal", "about", { mode: "dark" }), "/styles?style=terminal&page=about&mode=dark");
    assert.equal(previewHref("terminal", "about", { mode: "", t: undefined }), "/styles?style=terminal&page=about");
});
