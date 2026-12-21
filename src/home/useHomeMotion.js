import { useEffect } from "react";
import { gsap } from "gsap";

import { getTier } from "../brand/tier";
import { ringNav } from "../brand/bellMotion";
import { introPending, onIntroReveal } from "../brand/intro";

// ============================================================
// HOMEPAGE MOTION (spec §8), by tier
// ============================================================
//
// full   one authored intro (name and copy rise, the collage
//        strikes in, then the nav bell rings), collage parallax,
//        strips that move with scroll, the blueprint glow
// light  the blueprint glow only
// none   nothing; the page is simply there
//
// Content is visible at rest: the intro only moves things into
// place, it never starts them hidden.
// ============================================================

export const useHomeMotion = (rootRef) => {
    useEffect(() => {
        const root = rootRef.current;
        const tier = getTier();
        if (!root || tier === "none") {
            return undefined;
        }

        const cleanups = [];

        // ---------- the blueprint glow follows the mouse in the hero ----------
        const hero = root.querySelector("[data-hero]");
        const hot = root.querySelector(".h-cols.hot");
        if (hero && hot) {
            const glow = (event) => {
                if (event.pointerType !== "mouse") return;
                const box = hot.getBoundingClientRect();
                hot.style.setProperty("--mx", `${event.clientX - box.left}px`);
                hot.style.setProperty("--my", `${event.clientY - box.top}px`);
            };
            const off = () => {
                hot.style.setProperty("--mx", "-999px");
                hot.style.setProperty("--my", "-999px");
            };
            hero.addEventListener("pointermove", glow);
            hero.addEventListener("pointerleave", off);
            cleanups.push(() => {
                hero.removeEventListener("pointermove", glow);
                hero.removeEventListener("pointerleave", off);
            });
        }

        if (tier === "full") {
            // ---------- the entrance ----------
            // After the brand intro, it starts as the page is revealed,
            // and the nav bell has just rung, so it doesn't ring again.
            const afterBrandIntro = introPending();
            const intro = gsap.timeline({ delay: afterBrandIntro ? 0 : 0.1, paused: true });
            intro.fromTo(root.querySelectorAll(".ib-rise"), { y: 30 }, {
                y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, clearProps: "transform",
            }, 0);
            intro.fromTo(root.querySelectorAll(".ib-strike"), { y: -64 }, {
                y: 0, duration: 0.7, ease: "elastic.out(1, 0.45)", stagger: 0.09, clearProps: "transform",
            }, 0.2);
            if (!afterBrandIntro) intro.add(() => ringNav(), 0.85);
            const stopWaiting = onIntroReveal(() => intro.play());
            cleanups.push(() => {
                stopWaiting();
                intro.kill();
            });

            // ---------- parallax and strips ----------
            // The strips drift on their own (and scrolling still pushes them).
            // The drift pauses while a strip is hovered, off screen, or the
            // tab is hidden.
            const floaters = [...root.querySelectorAll("[data-speed]")];
            const strips = [...root.querySelectorAll(".h-strip-in")];
            const DRIFT = 40; // px per second
            let ticking = false;
            let drift = 0;
            let last = 0;
            let frame = 0;
            let held = false;
            let visible = true;

            const update = () => {
                ticking = false;
                const y = window.scrollY;
                floaters.forEach((el) => {
                    el.style.setProperty("--py", `${(y * Number(el.dataset.speed)).toFixed(1)}px`);
                });
                strips.forEach((el) => {
                    const half = el.scrollWidth / 2;
                    if (!half) return;
                    const dir = Number(el.dataset.dir);
                    const travel = (window.innerHeight - el.parentElement.getBoundingClientRect().top) * 0.45 + drift;
                    const x = ((travel % half) + half) % half;
                    el.style.transform = `translateX(${(dir < 0 ? -x : x - half).toFixed(1)}px)`;
                });
            };

            const tick = (now) => {
                if (last) drift += (Math.min(now - last, 100) / 1000) * DRIFT;
                last = now;
                update();
                frame = window.requestAnimationFrame(tick);
            };
            const syncDrift = () => {
                const run = visible && !held && !document.hidden;
                if (run && !frame) {
                    last = 0;
                    frame = window.requestAnimationFrame(tick);
                } else if (!run && frame) {
                    window.cancelAnimationFrame(frame);
                    frame = 0;
                }
            };
            const watch = typeof IntersectionObserver === "undefined"
                ? null
                : new IntersectionObserver((entries) => {
                    visible = entries.some((entry) => entry.isIntersecting);
                    syncDrift();
                });
            const hold = () => { held = true; syncDrift(); };
            const release = () => { held = false; syncDrift(); };
            strips.forEach((el) => {
                watch?.observe(el.parentElement);
                el.parentElement.addEventListener("pointerenter", hold);
                el.parentElement.addEventListener("pointerleave", release);
            });
            document.addEventListener("visibilitychange", syncDrift);
            syncDrift();
            cleanups.push(() => {
                window.cancelAnimationFrame(frame);
                watch?.disconnect();
                document.removeEventListener("visibilitychange", syncDrift);
                strips.forEach((el) => {
                    el.parentElement.removeEventListener("pointerenter", hold);
                    el.parentElement.removeEventListener("pointerleave", release);
                });
            });

            const queue = () => {
                if (!ticking) {
                    ticking = true;
                    window.requestAnimationFrame(update);
                }
            };

            update();
            window.addEventListener("scroll", queue, { passive: true });
            window.addEventListener("resize", queue);
            cleanups.push(() => {
                window.removeEventListener("scroll", queue);
                window.removeEventListener("resize", queue);
            });
        }

        return () => cleanups.forEach((fn) => fn());
    }, [rootRef]);
};
