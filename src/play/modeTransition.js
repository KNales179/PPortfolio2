import { flushSync } from "react-dom";

import { getTier } from "../brand/tier.js";

// ============================================================
// MODE TRANSITION: each style's own way between light and dark
// ============================================================
//
// A style's light/dark change runs inside a view transition: the
// browser holds a picture of the old look while React draws the
// new one, and the style's own CSS animates between the two:
//
//   html[data-pw-vt="<style id>"]::view-transition-old(root)
//   html[data-pw-vt="<style id>"]::view-transition-new(root)
//
// with data-pw-vt-to = light | dark for the direction, and
// --pw-vt-x / --pw-vt-y at the control that was pressed.
//
// Full plays the style's transition; Light crossfades; None, and
// browsers without view transitions, switch at once.
// ============================================================

let pressed = null;

if (typeof window !== "undefined") {
    window.addEventListener(
        "pointerdown",
        (event) => {
            pressed = { x: event.clientX, y: event.clientY, at: performance.now() };
        },
        { capture: true, passive: true },
    );
}

// where the change came from: the control in focus (keyboard), the
// last press (pointer), or the middle of the screen
const originOf = () => {
    const active = document.activeElement;
    if (pressed && performance.now() - pressed.at < 1500) return pressed;
    if (active && active !== document.body && active.getBoundingClientRect) {
        const box = active.getBoundingClientRect();
        if (box.width || box.height) return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    }
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
};

const clear = (root) => {
    delete root.dataset.pwVt;
    delete root.dataset.pwVtTo;
    root.style.removeProperty("--pw-vt-x");
    root.style.removeProperty("--pw-vt-y");
};

// `commit` makes the change (React state); it runs synchronously
// inside the transition so the new look is what gets captured.
export const switchMode = (next, commit) => {
    const root = document.documentElement;
    const world = document.querySelector(".pw");
    const style = world?.className.match(/\bpw-([a-z]+)\b/)?.[1];
    const tier = getTier();
    const able = typeof document.startViewTransition === "function" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!world || !style || world.dataset.mode === next || tier === "none" || !able) {
        commit();
        return;
    }

    const at = originOf();
    root.dataset.pwVt = tier === "full" ? style : "fade";
    root.dataset.pwVtTo = next;
    root.style.setProperty("--pw-vt-x", `${Math.round(at.x)}px`);
    root.style.setProperty("--pw-vt-y", `${Math.round(at.y)}px`);

    try {
        const transition = document.startViewTransition(() => {
            flushSync(commit);
        });
        transition.finished.finally(() => clear(root));
    } catch {
        clear(root);
        commit();
    }
};
