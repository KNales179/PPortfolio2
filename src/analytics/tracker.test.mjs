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
