import test from "node:test";
import assert from "node:assert/strict";

import { FONT_PAIRS, pairFor } from "./fontPairs.js";

test("the first pair is the style's own fonts; every other pair can load its faces", () => {
    assert.equal(FONT_PAIRS[0].head, null);
    assert.equal(FONT_PAIRS[0].body, null);
    for (const pair of FONT_PAIRS.slice(1)) {
        assert.match(pair.head, /^"[^"]+"/);
        assert.match(pair.body, /^"[^"]+"/);
        assert.equal(typeof pair.load, "function");
    }
});

test("pairFor finds the pair a stored head font belongs to", () => {
    const pair = FONT_PAIRS[2];
    assert.equal(pairFor(pair.head), pair);
    assert.equal(pairFor("'Space Grotesk', system-ui, sans-serif"), undefined);
    assert.equal(pairFor(undefined), undefined);
    assert.equal(pairFor(null), undefined);
});
