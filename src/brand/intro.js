import { getTier } from "./tier.js";
import { pickIntroVariant } from "./introVariant.js";

// ============================================================
// BRAND INTRO: the decision, and "the page is revealed"
// ============================================================
//
// The intro plays once per visit, on whichever public page the
// visitor lands on: the four intros take turns in the Full tier,
// Light always gets Draw, reduced motion gets none. The decision is made
// once per page load and cached, so React's double-invoked
// renders in development can't flip it.
//
// Things that should start as the page appears (the homepage's
// own rise and strike) wait for onIntroReveal.
// ============================================================

const KEY = "ibell-intro";
const NEXT_KEY = "ibell-intro-next";

let decided = null;
let revealed = false;
const waiting = new Set();


// Which intro plays on this page load: "construct", "compile",
// "ring", "draw", or "none" (see introVariant.js).
export const introVariant = () => {
    if (decided !== null) return decided;
    decided = "none";
    if (typeof window !== "undefined") {
        try {
            const pick = pickIntroVariant({
                tier: getTier(),
                seen: Boolean(window.sessionStorage.getItem(KEY)),
                next: window.localStorage.getItem(NEXT_KEY),
            });
            if (pick.variant) {
                window.sessionStorage.setItem(KEY, "1");
                window.localStorage.setItem(NEXT_KEY, pick.next);
                decided = pick.variant;
            }
        } catch {
            // Storage blocked: skip the intro rather than replay it on every page.
        }
    }
    if (decided === "none") revealed = true;
    return decided;
};


// True while an intro is still covering the page.
export const introPending = () => introVariant() !== "none" && !revealed;


// Runs cb once the page is revealed (right away when there's no
// intro). Returns a function that cancels the wait.
export const onIntroReveal = (cb) => {
    if (!introPending()) {
        cb();
        return () => {};
    }
    waiting.add(cb);
    return () => waiting.delete(cb);
};


export const markRevealed = () => {
    if (revealed) return;
    revealed = true;
    waiting.forEach((cb) => cb());
    waiting.clear();
};
