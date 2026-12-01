// ============================================================
// WARM-UP PLAN (pure: no browser, so node can test it)
// ============================================================
//
// shouldWarm   only on a normal connection: never with Data Saver
//              on, never on 2G or 3G, where it would spend the
//              visitor's data on pages they may not open
// warmList     the images other pages show, in the order they are
//              most likely needed: certificates, project covers,
//              extras (the portrait), then project screenshots.
//              Each once, and no empty paths.
// ============================================================

const SLOW = new Set(["slow-2g", "2g", "3g"]);

export const shouldWarm = ({ saveData, effectiveType } = {}) => !saveData && !SLOW.has(effectiveType);

export const warmList = (content, projects, extras = []) => {
    const certificates = (content?.certificates || []).map((item) => item.image);
    const covers = (projects || []).map((project) => project.image);
    const shots = (projects || []).flatMap((project) => (project.descriptions || []).flatMap((section) => section.images || []));
    return [...new Set([...certificates, ...covers, ...extras, ...shots].filter(Boolean))];
};
