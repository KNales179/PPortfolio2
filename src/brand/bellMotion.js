import { gsap } from "gsap";

import { getTier } from "./tier.js";

// ============================================================
// BELL MOTION (spec §5.1, "strike and ring")
// ============================================================
//
// ring(svg)     the damped swing around the knob, the pupil's
//               counter-swing, a blink and the bronze dings
// ringNav()     asks the side nav to ring its bell (pinning, the
//               contact band's "Ring the bell", the hero intro)
// followEye()   the pupil slides toward the mouse (Full tier,
//               mouse only); returns a stop function
// ============================================================

const AMPS = [11, -8, 5, -2.5, 0];
const DURS = [0.13, 0.22, 0.2, 0.18, 0.24];
const running = new WeakSet();

export const RING_NAV_EVENT = "ibell:ring-nav";


// Adds a ring to any timeline at `at` seconds (the brand intro
// rings inside its own timeline, so skipping it skips the ring too).
export const addRing = (tl, svg, at = 0) => {
    const bell = svg?.querySelector(".c-bell");
    if (!bell) return tl;

    const swing = (el, scale, start) => {
        let t = start;
        AMPS.forEach((amp, i) => {
            tl.to(el, { rotation: amp * scale, svgOrigin: "120 47", duration: DURS[i], ease: "sine.inOut" }, t);
            t += DURS[i];
        });
    };

    swing(bell, 1, at);

    const pupil = svg.querySelector(".c-pupil");
    if (pupil) swing(pupil, -0.45, at + 0.07);

    const lid = svg.querySelector(".c-lid");
    if (lid) {
        tl.set(lid, { autoAlpha: 1, scaleY: 0, transformOrigin: "50% 50%" }, at + 0.02);
        tl.to(lid, { scaleY: 1, duration: 0.08, ease: "power2.in" }, at + 0.02);
        tl.to(lid, { scaleY: 0, duration: 0.14, ease: "power2.out" }, at + 0.12);
        tl.set(lid, { autoAlpha: 0 }, at + 0.27);
    }

    svg.querySelectorAll(".dings path").forEach((path, i) => {
        const dir = Number(path.dataset.dir);
        const lag = i % 2 ? 0.07 : 0;
        tl.fromTo(path, { autoAlpha: 0, x: 0 }, { autoAlpha: 1, x: dir * 3, duration: 0.14, ease: "power2.out", immediateRender: false }, at + 0.04 + lag);
        tl.to(path, { autoAlpha: 0, x: dir * 10, duration: 0.5, ease: "power1.in" }, at + 0.2 + lag);
    });
    return tl;
};


export const ring = (svg) => {
    if (!svg || running.has(svg) || getTier() === "none" || !svg.querySelector(".c-bell")) {
        return;
    }
    running.add(svg);
    addRing(gsap.timeline({ onComplete: () => running.delete(svg) }), svg, 0);
};


export const ringNav = () => {
    window.dispatchEvent(new CustomEvent(RING_NAV_EVENT));
};


// One shared pointer listener drives every eye on the page.
const eyes = new Set();
let pointerX = 0;
let pointerY = 0;
let frame = 0;
let listening = false;

const look = () => {
    frame = 0;
    for (const eye of eyes) {
        const box = eye.svg.getBoundingClientRect();
        if (!box.width || box.bottom < 0 || box.top > window.innerHeight) {
            continue;
        }
        const dx = pointerX - (box.left + 0.5 * box.width);
        const dy = pointerY - (box.top + (172 / 240) * box.height);
        const distance = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, distance / 300);
        eye.x((dx / distance) * reach * 24);
        eye.y((dy / distance) * reach * 6);
    }
};

const listen = () => {
    if (listening) {
        return;
    }
    listening = true;
    window.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse") {
            return;
        }
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (!frame) {
            frame = requestAnimationFrame(look);
        }
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => {
        eyes.forEach((eye) => { eye.x(0); eye.y(0); });
    });
};


export const followEye = (svg) => {
    const target = svg?.querySelector(".c-look");
    if (!target || getTier() !== "full") {
        return () => {};
    }

    const eye = {
        svg,
        x: gsap.quickTo(target, "x", { duration: 0.45, ease: "power3.out" }),
        y: gsap.quickTo(target, "y", { duration: 0.45, ease: "power3.out" }),
    };
    eyes.add(eye);
    listen();

    return () => eyes.delete(eye);
};
