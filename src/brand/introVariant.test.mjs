import { test } from "node:test";
import assert from "node:assert/strict";

import { INTRO_VARIANTS, pickIntroVariant } from "./introVariant.js";

test("full motion plays the four intros in turn across visits", () => {
    assert.deepEqual(INTRO_VARIANTS, ["construct", "compile", "ring", "draw"]);
    const seen = [];
    let next = null;
    for (let visit = 0; visit < 5; visit += 1) {
        const pick = pickIntroVariant({ tier: "full", seen: false, next });
        seen.push(pick.variant);
        next = pick.next;
    }
    assert.deepEqual(seen, ["construct", "compile", "ring", "draw", "construct"]);
});

test("light motion always gets the cheap Draw intro and keeps the rotation where it was", () => {
    assert.deepEqual(pickIntroVariant({ tier: "light", seen: false, next: "2" }), { variant: "draw", next: "2" });
});

test("no intro under reduced motion or once this visit has seen one", () => {
    assert.deepEqual(pickIntroVariant({ tier: "none", seen: false, next: "1" }), { variant: null, next: "1" });
    assert.deepEqual(pickIntroVariant({ tier: "full", seen: true, next: "1" }), { variant: null, next: "1" });
});

test("a damaged stored position starts the rotation again", () => {
    for (const bad of ["abc", "-1", "99", "", null, undefined]) {
        const pick = pickIntroVariant({ tier: "full", seen: false, next: bad });
        assert.ok(INTRO_VARIANTS.includes(pick.variant), `variant for ${bad}`);
    }
    assert.equal(pickIntroVariant({ tier: "full", seen: false, next: "abc" }).variant, "construct");
    assert.equal(pickIntroVariant({ tier: "full", seen: false, next: "99" }).variant, "draw");
});
