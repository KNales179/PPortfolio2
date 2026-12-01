// ============================================================
// LOCAL CONTENT
// ============================================================
//
// The site's content lives in src/content/data/*.json (see the
// README there). These helpers check those files, and give the
// pages a predictable shape even if a hand edit goes wrong.
//
// Pure on purpose: no React and no import.meta.env, so node can
// test them and the build-time check can run them.
// ============================================================

export const CONTENT_KEYS = [
    "skills",
    "journey",
    "awards",
    "hobbies",
    "certificates",
    "contactLinks",
    "strengths",
];

export const EMPTY_CONTENT = {
    skills: [],
    journey: [],
    awards: [],
    hobbies: [],
    certificates: [],
    contactLinks: [],
    strengths: [],
    text: {},
};

export const RETIRED_MESSAGE =
    "Editing content in the admin is retired. Edit src/content/data/*.json instead.";


const isPlainObject = (value) =>
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value);

const hasTextId = (item) =>
    isPlainObject(item) &&
    typeof item.id === "string" &&
    item.id.length > 0;


// Problems for one list: each item's own problems in item
// order, then one line per repeated id.
const listProblems = (name, list, itemCheck) => {
    const problems = [];
    const seen = new Set();
    const repeated = [];

    list.forEach((item, index) => {
        if (!hasTextId(item)) {
            problems.push(`${name}[${index}]: needs a text id`);
        } else {
            if (seen.has(item.id) && !repeated.includes(item.id)) {
                repeated.push(item.id);
            }
            seen.add(item.id);
        }

        const extra = itemCheck?.(item, index);
        if (extra) {
            problems.push(extra);
        }
    });

    for (const id of repeated) {
        problems.push(`${name}: id "${id}" is used twice`);
    }

    return problems;
};


// One readable problem per entry; [] when the content is valid.
export const validateContent = (data) => {
    if (!isPlainObject(data)) {
        return ["content: must be an object"];
    }

    const problems = [];

    for (const key of CONTENT_KEYS) {
        if (!(key in data)) {
            problems.push(`${key}: missing`);
        } else if (!Array.isArray(data[key])) {
            problems.push(`${key}: must be an array`);
        } else {
            problems.push(...listProblems(key, data[key]));
        }
    }

    if (!("text" in data)) {
        problems.push("text: missing");
    } else if (!isPlainObject(data.text)) {
        problems.push("text: must be an object");
    }

    // An export that came back with nothing in it means the
    // database answered badly, not that the site has no content.
    const everyListEmpty = CONTENT_KEYS.every(
        (key) => Array.isArray(data[key]) && data[key].length === 0
    );
    if (everyListEmpty) {
        problems.push("every list is empty");
    }

    return problems;
};


export const validateProjects = (list) => {
    if (!Array.isArray(list)) {
        return ["projects: must be an array"];
    }

    if (list.length === 0) {
        return ["projects: none found"];
    }

    return listProblems("projects", list, (project, index) =>
        typeof project?.name === "string" && project.name.trim()
            ? null
            : `projects[${index}]: needs a name`
    );
};


// Always every key of EMPTY_CONTENT, and nothing else.
export const toContent = (raw) => {
    const source = isPlainObject(raw) ? raw : {};
    const content = {};

    for (const key of CONTENT_KEYS) {
        content[key] = Array.isArray(source[key])
            ? [...source[key]]
            : [];
    }

    content.text = isPlainObject(source.text) ? source.text : {};

    return content;
};


export const toProjects = (raw) =>
    Array.isArray(raw) ? raw.filter(isPlainObject) : [];


// Stands in for every editing function the old admin editor
// used. Nothing on the public site can call these any more.
export const retired = () =>
    Promise.reject(new Error(RETIRED_MESSAGE));


// Local image paths in the content files ("certificates/x.png") are
// relative, which only works while the page address is exactly the
// site root. This puts the site base in front of each one, so an
// image loads from any address the site is opened at. Full URLs,
// root paths, data URIs and every other string are left alone.
const IMAGE_FILE = /\.(png|jpe?g|webp|gif|svg|avif)$/i;
const NOT_RELATIVE = /^(?:[a-z][a-z0-9+.-]*:|\/)/i;

export const withBase = (data, base = "/") => {
    const root = base.endsWith("/") ? base : `${base}/`;
    const walk = (value) => {
        if (typeof value === "string") {
            return IMAGE_FILE.test(value) && !NOT_RELATIVE.test(value) && !/\s/.test(value) ? `${root}${value}` : value;
        }
        if (Array.isArray(value)) return value.map(walk);
        if (isPlainObject(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, walk(item)]));
        return value;
    };
    return walk(data);
};


// An image's natural width and height from the sizes list
// (data/imageSizes.json), so a frame can hold the image's shape
// before it loads. Matches with any site base in front; images on
// other hosts are not in the list.
export const imageSize = (src, sizes) => {
    if (!src || /^[a-z][a-z0-9+.-]*:/i.test(src)) return {};
    const key = Object.keys(sizes).find((path) => src === path || src.endsWith(`/${path}`));
    return key ? { width: sizes[key][0], height: sizes[key][1] } : {};
};
