import test from "node:test";
import assert from "node:assert/strict";
import { projectFacts, sharedTechs, yearSpan, sizedImage } from "./facts.js";

test("sizedImage asks Cloudinary for a right-sized, auto-format copy and leaves other images alone", () => {
    const raw = "https://res.cloudinary.com/demo/image/upload/v1789/portfolio/a.png";
    assert.equal(sizedImage(raw, 900), "https://res.cloudinary.com/demo/image/upload/w_900,c_limit,q_auto,f_auto/v1789/portfolio/a.png");
    assert.equal(sizedImage("certificates/x.png", 900), "certificates/x.png");
    const sized = "https://res.cloudinary.com/demo/image/upload/w_400/a.png";
    assert.equal(sizedImage(sized, 900), sized);
    assert.equal(sizedImage("", 900), "");
});

const full = {
    name: "FiCo",
    type: "Finance app",
    description: "Money, recorded.",
    status: "complete",
    image: "a.png",
    github: "https://github.com/x/fico",
    liveLink: "https://fico.app",
    demoLink: "",
    technologies: ["React", " TypeScript ", "", null],
    descriptions: [
        { images: ["a.png", "b.png"], texts: ["One.", ""] },
        { images: ["c.png"], texts: ["Two."] },
    ],
    notes: { learned: ["L1"], challenges: ["C1", "C2"], technical: [], reflection: ["R1"] },
};

test("projectFacts gathers what every style needs from a full project", () => {
    const facts = projectFacts(full);
    assert.equal(facts.statusKey, "complete");
    assert.equal(facts.statusLabel, "Maintaining");
    assert.deepEqual(facts.techs, ["React", "TypeScript"]);
    assert.equal(facts.summary, "Money, recorded.");
    assert.equal(facts.cover, "a.png");
    assert.deepEqual(facts.shots, ["a.png", "b.png", "c.png"]);
    assert.deepEqual(facts.sections, [{ images: ["a.png", "b.png"], texts: ["One."] }, { images: ["c.png"], texts: ["Two."] }]);
    assert.equal(facts.noteCount, 4);
    // a GitHub link in the data is never shown (Ivhel, 2026-11-30)
    assert.deepEqual(facts.links.map((link) => link.kind), ["live"]);
});

test("projectFacts survives a bare planned project", () => {
    const facts = projectFacts({ name: "Beya", type: "Teacher assistant", status: "planned" });
    assert.equal(facts.statusKey, "planned");
    assert.equal(facts.statusLabel, "Planned");
    assert.deepEqual(facts.techs, []);
    assert.equal(facts.summary, "Teacher assistant");
    assert.equal(facts.cover, "");
    assert.deepEqual(facts.shots, []);
    assert.deepEqual(facts.notes, { learned: [], challenges: [], technical: [], reflection: [] });
    assert.equal(facts.noteCount, 0);
    assert.deepEqual(facts.links, []);
});

test("projectFacts falls back to the first written section for a summary and the first image for a cover", () => {
    const facts = projectFacts({ name: "X", descriptions: [{ images: ["z.png"], texts: ["From the section."] }] });
    assert.equal(facts.summary, "From the section.");
    assert.equal(facts.cover, "z.png");
});

test("sharedTechs matches technologies regardless of case and spacing", () => {
    assert.deepEqual(sharedTechs({ technologies: ["React", "Node.js", "Vite"] }, { technologies: ["react ", "vite", "Expo"] }), ["React", "Vite"]);
    assert.deepEqual(sharedTechs({}, { technologies: ["React"] }), []);
});

test("yearSpan reads the first and last journey years", () => {
    assert.deepEqual(yearSpan([{ year: "2024" }, { year: "2022" }, { year: "2026" }]), { first: 2022, last: 2026 });
    assert.equal(yearSpan([]), null);
    assert.equal(yearSpan([{ year: "soon" }]), null);
});

test("splitSentences keeps initials and common abbreviations inside their sentence", async () => {
    const { splitSentences } = await import("./facts.js");
    assert.deepEqual(
        splitSentences("It was presented to Mayor Mark Don Victor B. Alcala at City Hall. Then it shipped! Did it work? Yes."),
        ["It was presented to Mayor Mark Don Victor B. Alcala at City Hall.", "Then it shipped!", "Did it work?", "Yes."],
    );
    assert.deepEqual(splitSentences("Built with e.g. React and Dr. Who. Done"), ["Built with e.g. React and Dr. Who.", "Done"]);
    assert.deepEqual(splitSentences(""), []);
});
