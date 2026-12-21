import { useEffect } from "react";
import { gsap } from "gsap";

import { onIntroReveal } from "./intro";
import { getTier } from "./tier";

// ============================================================
// PAGE MOTION: a page enter, and sections that reveal on scroll
// ============================================================
//
// On every public page change:
//   enter    what is on screen first fades in and rises a little
//   reveal   headings, covers, figures, forms and list items further
//            down fade up as they come into view, a few at a time,
//            once each
// Full tier: both, with movement. Light tier: a quick fade only.
// No motion: nothing. Content is visible by default; an element is
// only hidden at the moment it is set up to animate, and everything
// is put back when the page changes.
// ============================================================

const TARGETS = [
    "main h2",
    "main .pg-title",
    "main .pg-side",
    "main .ib-obj",
    "main figure",
    "main .h-form",
    "main .nf-text",
    "main ul > li",
    "main ol > li",
].join(", ");

// never animated here: the home hero has its own entrance, and
// anything in a dialog, the tilted strips or the intro is left alone
const SKIP = ".h-hero, [role='dialog'], .ib-sheet, .h-strip, .h-presets, .ib-intro";

export const usePageMotion = (pathname) => {
    useEffect(() => {
        const tier = getTier();
        if (tier === "none" || typeof IntersectionObserver === "undefined") return undefined;
        const full = tier === "full";

        let watch = null;
        const touched = new Set();

        const stopWaiting = onIntroReveal(() => {
            const main = document.getElementById("ib-main");
            if (!main) return;
            const all = [...main.querySelectorAll(TARGETS.replace(/main /g, ""))].filter((el) => !el.closest(SKIP));
            // only the outermost, so nothing moves twice
            const items = all.filter((el) => !all.some((other) => other !== el && other.contains(el)));
            const fold = window.innerHeight * 0.9;
            const first = items.filter((el) => el.getBoundingClientRect().top < fold);
            const later = items.filter((el) => el.getBoundingClientRect().top >= fold);

            // enter
            if (first.length) {
                first.forEach((el) => touched.add(el));
                gsap.fromTo(first, { autoAlpha: 0, y: full ? 18 : 0 }, {
                    autoAlpha: 1, y: 0, duration: full ? 0.6 : 0.3, ease: "power3.out",
                    stagger: full ? 0.05 : 0.02, clearProps: "opacity,visibility,transform",
                });
            }

            // reveal on scroll
            if (later.length) {
                later.forEach((el) => touched.add(el));
                gsap.set(later, { autoAlpha: 0, y: full ? 28 : 0 });
                let queue = [];
                let timer = 0;
                const flush = () => {
                    timer = 0;
                    const batch = queue;
                    queue = [];
                    gsap.to(batch, {
                        autoAlpha: 1, y: 0, duration: full ? 0.7 : 0.35, ease: "power3.out",
                        stagger: full ? 0.08 : 0.03, clearProps: "opacity,visibility,transform",
                    });
                };
                watch = new IntersectionObserver((entries) => {
                    entries.forEach((entry) => {
                        if (!entry.isIntersecting) return;
                        watch.unobserve(entry.target);
                        queue.push(entry.target);
                    });
                    if (queue.length && !timer) timer = window.setTimeout(flush, 30);
                }, { rootMargin: "0px 0px -8% 0px" });
                later.forEach((el) => watch.observe(el));
            }
        });

        return () => {
            stopWaiting();
            watch?.disconnect();
            const list = [...touched];
            gsap.killTweensOf(list);
            gsap.set(list, { clearProps: "opacity,visibility,transform" });
        };
    }, [pathname]);
};
