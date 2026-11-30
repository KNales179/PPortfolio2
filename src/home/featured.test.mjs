import test from "node:test";
import assert from "node:assert/strict";
import { pickFeatured, DEFAULT_FEATURED } from "./featured.js";

const p = (slug) => ({ id: slug, slug, name: slug.toUpperCase() });
const all = ["a", "b", "c", "d", "e", "f", "g"].map(p);
const slugs = (list) => list.map((project) => project.slug);

test("featured slugs lead in their own order; the rest follow in file order", () => {
    const sets = pickFeatured(all, ["e", "a", "c", "g", "b"]);
    assert.equal(sets.feature.slug, "e");
    assert.equal(sets.side.slug, "a");
    assert.deepEqual(slugs(sets.row), ["c", "g", "b"]);
    assert.deepEqual(slugs(sets.also), ["d", "f"]);
    assert.deepEqual(slugs(sets.collage), ["e", "a", "c"]);
});

test("unknown or repeated slugs are skipped", () => {
    const sets = pickFeatured(all, ["zzz", "b", "b"]);
    assert.equal(sets.feature.slug, "b");
    assert.equal(sets.side.slug, "a");
});

test("fewer projects than slots leaves the later slots empty", () => {
    const sets = pickFeatured([p("x"), p("y")], []);
    assert.equal(sets.feature.slug, "x");
    assert.equal(sets.side.slug, "y");
    assert.deepEqual(sets.row, []);
    assert.deepEqual(sets.also, []);
    assert.deepEqual(slugs(sets.collage), ["x", "y"]);
});

test("without a list, the default order is used", () => {
    assert.deepEqual(DEFAULT_FEATURED, ["fico", "toda-go-mobile", "farecheck-lucena", "tirs", "beya"]);
    assert.equal(pickFeatured([p("tirs"), p("fico")]).feature.slug, "fico");
});
