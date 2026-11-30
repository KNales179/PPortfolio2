// ============================================================
// CHECK CONTENT
// ============================================================
//
// Runs before every build (npm "prebuild"), on GitHub Actions
// and locally. A hand edit that breaks a content file stops the
// build here, with a readable message, instead of shipping a
// broken page.
//
//   node scripts/check-content.mjs [content.json] [projects.json]
// ============================================================

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
    validateContent,
    validateProjects,
} from "../src/content/localContent.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const [
    contentPath = join(ROOT, "src", "content", "data", "content.json"),
    projectsPath = join(ROOT, "src", "content", "data", "projects.json"),
] = process.argv.slice(2);


const check = (name, label, path, validate) => {
    let data;

    try {
        data = JSON.parse(readFileSync(path, "utf8"));
    } catch (error) {
        return [`${label}: can't be read as JSON (${error.message})`];
    }

    const problems = validate(data).map((problem) => `${label}: ${problem}`);

    if (problems.length === 0) {
        console.log(`${name} OK`);
    }

    return problems;
};


const problems = [
    ...check("content", "content.json", contentPath, validateContent),
    ...check("projects", "projects.json", projectsPath, validateProjects),
];

if (problems.length > 0) {
    console.error("The content files have problems:");
    for (const problem of problems) {
        console.error(`  - ${problem}`);
    }
    console.error("Fix them (see src/content/data/README.md), then build again.");
    process.exitCode = 1;
}
