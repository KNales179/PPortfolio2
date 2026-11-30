// ============================================================
// EXPORT CONTENT (one-time)
// ============================================================
//
// Copies the public content out of the Render backend into
// src/content/data/*.json. From then on those files ARE the
// site's content, edited by hand (see the README there).
//
//   npm run export-content
//   API_URL=https://other-host npm run export-content
//
// Render sleeps when idle, so this waits for it to wake. Nothing
// is written unless both answers pass the same checks the build
// runs (src/content/localContent.js).
// ============================================================

import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
    CONTENT_KEYS,
    validateContent,
    validateProjects,
} from "../src/content/localContent.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(ROOT, "src", "content", "data");
const DEFAULT_API_URL = "https://portfolio-nales-backend.onrender.com";
const ATTEMPT_TIMEOUT_MS = 90 * 1000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));


// GET `url` and resolve with the body's `data`. Network errors,
// non-2xx answers and unreadable bodies all count as "not awake
// yet" and are retried.
export const fetchData = async (
    url,
    { attempts = 12, delayMs = 10000, fetchImpl = fetch } = {}
) => {
    let lastReason = "no attempt made";

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
        try {
            const response = await fetchImpl(url, {
                signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
            });

            if (response.ok) {
                const body = await response.json();
                return body?.data;
            }

            lastReason = `HTTP ${response.status}`;
        } catch (error) {
            lastReason = error.message;
        }

        if (attempt < attempts) {
            console.log(`waiting for the backend (attempt ${attempt}/${attempts})…`);
            await sleep(delayMs);
        }
    }

    throw new Error(`Gave up on ${url} after ${attempts} attempts: ${lastReason}`);
};


// The résumé is now the file in public/, so a résumé uploaded
// through the old admin editor is dropped from the content and
// reported, for Ivhel to compare by hand.
export const prepareContent = (data) => {
    const content = structuredClone(data);
    const notes = [];
    const site = content?.text?.site;

    if (site && typeof site === "object" && "resumeUrl" in site) {
        if (site.resumeUrl) {
            notes.push(
                `Résumé was replaced in the admin: ${site.resumeUrl}. ` +
                    "Download it over public/Nales_Ivhel_Resume.pdf if it is newer."
            );
        }
        delete site.resumeUrl;
    }

    return { content, notes };
};


export const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;


// Write next to the target, then rename over it, so an
// interrupted run never leaves half a file behind.
const writeAtomic = (path, text) => {
    const temp = `${path}.tmp`;
    writeFileSync(temp, text);
    renameSync(temp, path);
};


const main = async () => {
    const apiUrl = (process.env.API_URL || DEFAULT_API_URL).replace(/\/+$/, "");
    console.log(`Reading content from ${apiUrl} …`);

    const rawContent = await fetchData(`${apiUrl}/api/content`);
    const projects = (await fetchData(`${apiUrl}/api/projects`))?.projects;
    const { content, notes } = prepareContent(rawContent);

    const problems = [
        ...validateContent(content).map((problem) => `content.json: ${problem}`),
        ...validateProjects(projects).map((problem) => `projects.json: ${problem}`),
    ];

    if (problems.length > 0) {
        console.error("Nothing was written. The backend's answer has problems:");
        for (const problem of problems) {
            console.error(`  - ${problem}`);
        }
        process.exitCode = 1;
        return;
    }

    mkdirSync(DATA_DIR, { recursive: true });
    writeAtomic(join(DATA_DIR, "content.json"), stableJson(content));
    writeAtomic(join(DATA_DIR, "projects.json"), stableJson(projects));

    for (const key of CONTENT_KEYS) {
        console.log(`${key}: ${content[key].length}`);
    }
    console.log(`text: ${Object.keys(content.text).join(", ") || "(none)"}`);
    console.log(`projects: ${projects.length}`);
    for (const note of notes) {
        console.log(`NOTE: ${note}`);
    }
};


if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    });
}
