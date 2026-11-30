import { useEffect, useState, useSyncExternalStore } from "react";

import { getTier } from "../../brand/tier.js";

// ============================================================
// PLAY KIT: small hooks every style can lean on
// ============================================================

// The motion tier (spec §8), live: reduced motion flips it to
// "none" the moment the visitor changes the setting.
const subscribeMotion = (callback) => {
    if (typeof window === "undefined" || !window.matchMedia) {
        return () => {};
    }
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    query.addEventListener("change", callback);
    return () => query.removeEventListener("change", callback);
};

export const useTierValue = () => useSyncExternalStore(subscribeMotion, getTier, () => "none");


// True once the element has come into view (or every time it's
// in view, with once: false). No observer support: always true.
export const useInView = (ref, { once = true, margin = "0px 0px -10% 0px", threshold = 0 } = {}) => {
    const [inView, setInView] = useState(() => typeof IntersectionObserver === "undefined");

    useEffect(() => {
        const element = ref.current;
        if (!element || typeof IntersectionObserver === "undefined") {
            return undefined;
        }
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setInView(true);
                    if (once) observer.disconnect();
                } else if (!once) {
                    setInView(false);
                }
            },
            { rootMargin: margin, threshold },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, [ref, once, margin, threshold]);

    return inView;
};


// Writes the mouse position over an element into CSS variables:
// --mx / --my in px, --px / --py from 0 to 1. Mouse only (spec
// §8: cursor effects never run on touch). Off unless `enabled`.
export const usePointerVars = (ref, enabled = true) => {
    useEffect(() => {
        const element = ref.current;
        if (!element || !enabled) {
            return undefined;
        }
        let frame = 0;
        let last = null;
        const paint = () => {
            frame = 0;
            if (!last) return;
            const box = element.getBoundingClientRect();
            const x = last.clientX - box.left;
            const y = last.clientY - box.top;
            element.style.setProperty("--mx", `${x.toFixed(1)}px`);
            element.style.setProperty("--my", `${y.toFixed(1)}px`);
            element.style.setProperty("--px", (x / Math.max(1, box.width)).toFixed(4));
            element.style.setProperty("--py", (y / Math.max(1, box.height)).toFixed(4));
        };
        const move = (event) => {
            if (event.pointerType !== "mouse") return;
            last = event;
            if (!frame) frame = requestAnimationFrame(paint);
        };
        const enter = () => element.setAttribute("data-pointer", "in");
        const leave = () => element.removeAttribute("data-pointer");
        element.addEventListener("pointermove", move);
        element.addEventListener("pointerenter", enter);
        element.addEventListener("pointerleave", leave);
        return () => {
            cancelAnimationFrame(frame);
            element.removeEventListener("pointermove", move);
            element.removeEventListener("pointerenter", enter);
            element.removeEventListener("pointerleave", leave);
        };
    }, [ref, enabled]);
};


// Escape closes whatever a style has open.
export const useEscape = (active, onEscape) => {
    useEffect(() => {
        if (!active) {
            return undefined;
        }
        const onKey = (event) => {
            if (event.key === "Escape") onEscape();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [active, onEscape]);
};
