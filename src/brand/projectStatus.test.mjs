import test from "node:test";
import assert from "node:assert/strict";
import { STATUS_LABEL, statusKey } from "./projectStatus.js";

test("the three known statuses keep their own marker", () => {
    assert.equal(statusKey("complete"), "complete");
    assert.equal(statusKey("incomplete"), "incomplete");
    assert.equal(statusKey("planned"), "planned");
});

test("a missing or unknown status reads as finished, the way the Projects page groups it", () => {
    assert.equal(statusKey(undefined), "complete");
    assert.equal(statusKey(""), "complete");
    assert.equal(statusKey("archived"), "complete");
    assert.equal(statusKey("toString"), "complete");
});

test("every status a marker can show has a label", () => {
    for (const status of ["complete", "incomplete", "planned", "archived"]) {
        assert.equal(typeof STATUS_LABEL[statusKey(status)], "string");
    }
});
