import test from "node:test";
import assert from "node:assert/strict";
import { shapeOf, hangWidth } from "./shape.js";

test("shapeOf sorts images into wide, tall and square", () => {
    assert.equal(shapeOf(1600, 900), "wide");
    assert.equal(shapeOf(900, 2050), "tall");
    assert.equal(shapeOf(1000, 1000), "square");
    assert.equal(shapeOf(0, 10), null);
});

test("hangWidth gives every work the same area, within limits", () => {
    assert.equal(hangWidth(2), 469);
    assert.equal(hangWidth(0.44), 220);
    assert.equal(hangWidth(1), 332);
    assert.equal(hangWidth(9), 560);
    assert.equal(hangWidth(0.1), 200);
});
