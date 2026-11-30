import test from "node:test";
import assert from "node:assert/strict";
import { pickTier } from "./tier.js";

test("reduced motion always means none", () => {
    assert.equal(pickTier({ reduced: true, saveData: false, memory: 8, cores: 8 }), "none");
    assert.equal(pickTier({ reduced: true, saveData: true, memory: 1, cores: 1 }), "none");
});

test("data saver or a small device means light", () => {
    assert.equal(pickTier({ reduced: false, saveData: true, memory: 8, cores: 8 }), "light");
    assert.equal(pickTier({ reduced: false, saveData: false, memory: 2, cores: 8 }), "light");
    assert.equal(pickTier({ reduced: false, saveData: false, memory: 8, cores: 2 }), "light");
});

test("everything else gets full, including browsers that report nothing", () => {
    assert.equal(pickTier({ reduced: false, saveData: false, memory: 4, cores: 4 }), "full");
    assert.equal(pickTier({}), "full");
});
