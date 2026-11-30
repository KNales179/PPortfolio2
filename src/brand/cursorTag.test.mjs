import test from "node:test";
import assert from "node:assert/strict";

import { placeTag } from "./cursorTagPlace.js";

const screen = { width: 1440, height: 900 };

test("the tag sits below and right of the pointer, clear of the brand cursor", () => {
    assert.deepEqual(placeTag(500, 300, { width: 80, height: 26 }, screen), { x: 522, y: 322 });
});

test("near the right edge it flips to the left of the pointer", () => {
    assert.deepEqual(placeTag(1400, 300, { width: 80, height: 26 }, screen), { x: 1298, y: 322 });
});

test("near the bottom edge it flips above the pointer", () => {
    assert.deepEqual(placeTag(500, 890, { width: 80, height: 26 }, screen), { x: 522, y: 842 });
});
