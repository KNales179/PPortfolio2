import { STATUS_LABEL, statusKey } from "../../brand/projectStatus.js";

// ============================================================
// PLAY KIT: project facts
// ============================================================
//
// One tidy shape per project, so every style reads the same
// facts: status, technologies, a summary, a cover, every
// screenshot, the written sections, the notes and the links.
// Nothing here is invented; missing pieces come back empty.
// ============================================================

const NOTE_KINDS = ["learned", "challenges", "technical", "reflection"];

const text = (value) => (typeof value === "string" ? value.trim() : "");
const texts = (list) => (Array.isArray(list) ? list.map(text).filter(Boolean) : []);

export const projectFacts = (project = {}) => {
    const sections = (Array.isArray(project.descriptions) ? project.descriptions : [])
        .map((section) => ({ images: texts(section?.images), texts: texts(section?.texts) }))
        .filter((section) => section.images.length || section.texts.length);

    const shots = [...new Set([text(project.image), ...sections.flatMap((section) => section.images)].filter(Boolean))];

    const notes = Object.fromEntries(NOTE_KINDS.map((kind) => [kind, texts(project.notes?.[kind])]));

    const links = [
        { kind: "live", label: "Live site", href: text(project.liveLink) },
        { kind: "demo", label: "Try the demo", href: text(project.demoLink) },
    ].filter((link) => link.href);

    const key = statusKey(project.status);

    return {
        statusKey: key,
        statusLabel: STATUS_LABEL[key],
        techs: texts(project.technologies),
        summary: text(project.description) || sections.find((section) => section.texts.length)?.texts[0] || text(project.type),
        cover: shots[0] || "",
        shots,
        sections,
        notes,
        noteCount: NOTE_KINDS.reduce((sum, kind) => sum + notes[kind].length, 0),
        links,
    };
};

const norm = (value) => text(value).toLowerCase();

export const sharedTechs = (a = {}, b = {}) => {
    const theirs = new Set(texts(b.technologies).map(norm));
    return texts(a.technologies).filter((tech) => theirs.has(norm(tech)));
};

// Cloudinary screenshots come full size. Ask for a copy no wider
// than `width`, in the best format the browser takes.
const CLOUDINARY = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//;

export const sizedImage = (url, width = 1200) => {
    const source = text(url);
    if (!CLOUDINARY.test(source) || /\/upload\/[^/]*\bw_\d+/.test(source)) {
        return source;
    }
    return source.replace("/image/upload/", `/image/upload/w_${width},c_limit,q_auto,f_auto/`);
};

// Sentences, without breaking at an initial ("Victor B. Alcala")
// or a common abbreviation ("e.g.", "Dr.").
const SOFT_STOP = /(?:\b[A-Z]|\b(?:Mr|Mrs|Ms|Dr|St|Jr|Sr|vs|etc|e\.g|i\.e))\.$/;

export const splitSentences = (input) => {
    const out = [];
    let current = "";
    for (const part of String(input || "").trim().split(/(?<=[.!?])\s+/)) {
        if (!part) continue;
        current = current ? `${current} ${part}` : part;
        if (SOFT_STOP.test(current)) continue;
        out.push(current);
        current = "";
    }
    if (current) out.push(current);
    return out;
};

export const yearSpan = (journey = []) => {
    const years = journey.map((entry) => Number.parseInt(entry?.year, 10)).filter(Number.isFinite);
    return years.length ? { first: Math.min(...years), last: Math.max(...years) } : null;
};
