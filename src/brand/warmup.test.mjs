import test from "node:test";
import assert from "node:assert/strict";

import { shouldWarm, warmList } from "./warmupPlan.js";

test("warms up on a normal connection", () => {
    assert.equal(shouldWarm({}), true);
    assert.equal(shouldWarm({ saveData: false, effectiveType: "4g" }), true);
});

test("never warms up with Data Saver on or on a slow connection", () => {
    assert.equal(shouldWarm({ saveData: true, effectiveType: "4g" }), false);
    for (const effectiveType of ["slow-2g", "2g", "3g"]) assert.equal(shouldWarm({ effectiveType }), false, effectiveType);
});

test("the list puts what pages show first ahead of project screenshots, without repeats", () => {
    const content = {
        certificates: [{ image: "/b/certificates/a.webp" }, { image: "" }, { image: "/b/certificates/b.webp" }],
    };
    const projects = [
        { image: "/b/projects/x.webp", descriptions: [{ images: ["/b/projects/x-1.webp", "/b/projects/x.webp"] }] },
        { image: "", descriptions: [{ images: ["/b/projects/y-1.webp", ""] }] },
    ];
    assert.deepEqual(warmList(content, projects, ["/b/portrait.webp"]), [
        "/b/certificates/a.webp",
        "/b/certificates/b.webp",
        "/b/projects/x.webp",
        "/b/portrait.webp",
        "/b/projects/x-1.webp",
        "/b/projects/y-1.webp",
    ]);
});
