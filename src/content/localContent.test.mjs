import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
    CONTENT_KEYS, EMPTY_CONTENT, validateContent, validateProjects,
    toContent, toProjects, retired, RETIRED_MESSAGE, withBase, imageSize,
} from "./localContent.js";

const readData = (name) => JSON.parse(readFileSync(new URL(`./data/${name}`, import.meta.url), "utf8"));

const sample = () => ({
    skills: [{ id: "s1" }], journey: [{ id: "j1" }], awards: [{ id: "a1" }],
    hobbies: [{ id: "h1" }], certificates: [{ id: "c1" }],
    contactLinks: [{ id: "l1" }], strengths: [{ id: "t1" }],
    text: { hero: {} },
});

test("validateContent accepts a complete payload", () => {
    assert.deepEqual(validateContent(sample()), []);
});

test("validateContent names a missing list", () => {
    const data = sample();
    delete data.journey;
    assert.deepEqual(validateContent(data), ["journey: missing"]);
});

test("validateContent rejects a list that is not an array", () => {
    assert.deepEqual(validateContent({ ...sample(), skills: {} }), ["skills: must be an array"]);
});

test("validateContent rejects items without an id and repeated ids", () => {
    const data = { ...sample(), awards: [{ title: "A" }, { id: "x" }, { id: "x" }] };
    assert.deepEqual(validateContent(data), [
        "awards[0]: needs a text id",
        'awards: id "x" is used twice',
    ]);
});

test("validateContent rejects text that is not an object", () => {
    assert.deepEqual(validateContent({ ...sample(), text: [] }), ["text: must be an object"]);
});

test("validateContent rejects an export where every list is empty", () => {
    assert.deepEqual(validateContent(structuredClone(EMPTY_CONTENT)), ["every list is empty"]);
});

test("validateContent rejects something that is not an object", () => {
    assert.deepEqual(validateContent(null), ["content: must be an object"]);
});

test("validateProjects needs at least one project with an id and a name", () => {
    assert.deepEqual(validateProjects("x"), ["projects: must be an array"]);
    assert.deepEqual(validateProjects([]), ["projects: none found"]);
    assert.deepEqual(validateProjects([{ id: "p1" }]), ["projects[0]: needs a name"]);
    assert.deepEqual(validateProjects([{ id: "p", name: "A" }, { id: "p", name: "B" }]), [
        'projects: id "p" is used twice',
    ]);
    assert.deepEqual(validateProjects([{ id: "p1", name: "FiCo" }]), []);
});

test("toContent fills every missing or broken key", () => {
    assert.deepEqual(toContent(undefined), EMPTY_CONTENT);
    assert.deepEqual(toContent({ skills: "oops" }).skills, []);
    assert.deepEqual(toContent({ text: [] }).text, {});
    assert.deepEqual(Object.keys(toContent({ extra: 1 })).sort(), Object.keys(EMPTY_CONTENT).sort());
    assert.deepEqual(toContent(sample()).journey, [{ id: "j1" }]);
});

test("toProjects always returns an array of objects", () => {
    assert.deepEqual(toProjects(null), []);
    assert.deepEqual(toProjects([{ id: "a" }, 3, null]), [{ id: "a" }]);
});

test("retired() rejects with the retirement message", async () => {
    await assert.rejects(retired(), { message: RETIRED_MESSAGE });
});

test("the committed content files are valid", () => {
    const content = readData("content.json");
    assert.deepEqual(validateContent(content), []);
    assert.deepEqual(validateProjects(readData("projects.json")), []);
    assert.equal(content.text.site?.resumeUrl, undefined);
    for (const key of CONTENT_KEYS) assert.ok(Array.isArray(content[key]), key);
});


test("local image paths get the site base, so they load from any page address", () => {
    const data = {
        certificates: [{ title: "Ethical Hacker", image: "certificates/Ethical_hacker.png", verifyLink: "https://www.credly.com/badges/x" }],
        projects: [{
            image: "projects/Fico/fico-welcome.png",
            descriptions: [{ texts: ["Uses a .png export"], images: ["projects/Fico/fico-login.png", "https://res.cloudinary.com/demo/a.jpg"] }],
        }],
        already: "/portfolio-Nales/certificates/PythonDev.jpg",
        inline: "data:image/png;base64,AAAA",
        empty: "",
    };
    const out = withBase(data, "/portfolio-Nales/");
    assert.equal(out.certificates[0].image, "/portfolio-Nales/certificates/Ethical_hacker.png");
    assert.equal(out.certificates[0].verifyLink, "https://www.credly.com/badges/x");
    assert.equal(out.projects[0].image, "/portfolio-Nales/projects/Fico/fico-welcome.png");
    assert.deepEqual(out.projects[0].descriptions[0].images, ["/portfolio-Nales/projects/Fico/fico-login.png", "https://res.cloudinary.com/demo/a.jpg"]);
    assert.equal(out.projects[0].descriptions[0].texts[0], "Uses a .png export");
    assert.equal(out.already, "/portfolio-Nales/certificates/PythonDev.jpg");
    assert.equal(out.inline, "data:image/png;base64,AAAA");
    assert.equal(out.empty, "");
    assert.equal(data.certificates[0].image, "certificates/Ethical_hacker.png", "the input is not changed");
});

test("a missing base falls back to the root", () => {
    assert.equal(withBase({ image: "certificates/a.png" }).image, "/certificates/a.png");
    assert.equal(withBase({ image: "certificates/a.png" }, "/site").image, "/site/certificates/a.png");
});


test("imageSize finds an image's width and height whatever base is in front of it", () => {
    const sizes = { "certificates/Ethical_hacker.webp": [1084, 840] };
    assert.deepEqual(imageSize("/portfolio-Nales/certificates/Ethical_hacker.webp", sizes), { width: 1084, height: 840 });
    assert.deepEqual(imageSize("/certificates/Ethical_hacker.webp", sizes), { width: 1084, height: 840 });
    assert.deepEqual(imageSize("certificates/Ethical_hacker.webp", sizes), { width: 1084, height: 840 });
    assert.deepEqual(imageSize("/portfolio-Nales/certificates/Unknown.webp", sizes), {});
    assert.deepEqual(imageSize("https://res.cloudinary.com/demo/certificates/Ethical_hacker.webp", sizes), {});
    assert.deepEqual(imageSize("", sizes), {});
});
