import { onIntroReveal } from "./intro";
import { shouldWarm, warmList } from "./warmupPlan.js";
import { STYLES_ENABLED } from "../features";

// ============================================================
// WARM-UP: other pages ready before they are opened
// ============================================================
//
// Once the first page has loaded, the intro has finished and the
// browser is idle, this quietly fetches what the other pages show
// (see warmupPlan.js for what and in what order), two images at a
// time at low priority, then the Styles page code. When a page is
// opened later its images come from the browser cache, and
// FadeImg shows a cached image at once.
//
// Skipped with Data Saver on or on a slow connection. Runs once
// per visit.
// ============================================================

const BASE = import.meta.env.BASE_URL || "/";
const AT_ONCE = 2;
let started = false;

const whenIdle = (run) => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 3000 });
    else window.setTimeout(run, 1500);
};

// Fetches an image into the browser cache; never fails the warm-up.
const fetchImage = (src) =>
    new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.fetchPriority = "low";
        img.onload = resolve;
        img.onerror = resolve;
        img.src = src;
    });

export const startWarmup = (content, projects) => {
    if (started || typeof window === "undefined") return;
    started = true;
    if (!shouldWarm(navigator.connection || {})) return;

    const list = warmList(content, projects, [`${BASE}Ivhel_Nales_3R.webp`]);
    const run = async () => {
        let next = 0;
        const worker = async () => {
            while (next < list.length) {
                const src = list[next];
                next += 1;
                await fetchImage(src);
            }
        };
        await Promise.all(Array.from({ length: AT_ONCE }, worker));
        if (STYLES_ENABLED) import("../pages/Play").catch(() => {});
    };

    const begin = () => onIntroReveal(() => whenIdle(run));
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });
};
