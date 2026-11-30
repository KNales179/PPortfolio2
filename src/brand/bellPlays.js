import { gsap } from "gsap";

import { addRing, ring } from "./bellMotion";
import { getTier } from "./tier.js";

// ============================================================
// THE FOUR BELL ANIMATIONS (from the Eye-Bell Lab)
// ============================================================
//
// construct(svg)              the compass drawing appears, the
//                             bell is cut from where its lines
//                             meet, the eye opens
// compile(svg, pre, script)   the bell is typed as code, each
//                             line runs and builds its piece,
//                             then the code clears away
// ringIn(svg)                 the bell glitches in through a bad
//                             signal, steadies and rings
// draw(svg, { quick })        the outline draws itself, then fills
// ringGlitch(svg)             a ring with the picture tearing on
//                             each strike (the side-nav bell)
// drawOut, constructOut, compileOut, ringOut
//                             each closing, its opening played back
// showcase(svg, { pre, host }) the four in a loop (open, rest,
//                             close), like Resolve's sign-in logo
//
// Each builder hides the bell at once and returns a GSAP
// timeline, so the intro can nest it and a click can hurry it.
// They need the matching EyeBell layers: guides for construct,
// outline for draw and compile, glitch for the Ring ones.
// ============================================================

const parts = (svg) => {
    const one = (sel) => svg.querySelector(sel);
    const all = (sel) => [...svg.querySelectorAll(sel)];
    return {
        svg,
        flick: one(".c-flick"),
        bell: one(".c-bell"),
        knob: one(".c-knob"),
        body: one(".c-body"),
        pupil: one(".c-pupil"),
        lid: one(".c-lid"),
        outline: one(".c-outline"),
        outlines: all(".c-outline > *"),
        guides: one(".guides"),
        lines: all(".guides .g"),
        dots: all(".guides .g-dot"),
        splits: all(".c-split"),
        slices: all(".c-slice"),
        bands: all(".c-band"),
    };
};

// Nothing of the bell shows; the eye starts open (lid hidden).
// Also clears what an earlier play or closing left behind, so a
// looping bell starts every round clean.
const hide = (p) => {
    if (p.flick) {
        p.flick.style.opacity = "1";
        p.flick.removeAttribute("transform");
    }
    gsap.set(p.bell, { clearProps: "clipPath,transform" });
    // a ring swings the pupil around the knob (svgOrigin); clear that so
    // scaling it again happens around its own centre
    gsap.set([p.knob, p.pupil, p.lid], { clearProps: "transform,transformOrigin" });
    if (p.guides) gsap.set(p.guides, { autoAlpha: 0 });
    if (p.outline) gsap.set(p.outline, { autoAlpha: 0 });
    gsap.set(p.knob, { scale: 0, transformOrigin: "50% 50%" });
    gsap.set(p.body, { autoAlpha: 0 });
    gsap.set(p.pupil, { attr: { r: 0 } });
    gsap.set(p.lid, { autoAlpha: 0, scaleY: 1, transformOrigin: "50% 50%" });
};

const openEye = (tl, p, at, duration = 0.22) => {
    tl.set(p.lid, { autoAlpha: 1, scaleY: 1 }, at);
    tl.to(p.lid, { scaleY: 0, duration, ease: "power2.out" }, at);
    tl.set(p.lid, { autoAlpha: 0 }, at + duration);
};

// The pupil grows from its radius, never a scale: a ring swings it
// around the knob, and a scale would then grow it from the knob.
const PUPIL = 13;
// A stroke's real length, for drawing it with a dash. (Not
// pathLength=1: GSAP writes dash values in px, which skips it.)
const len = (el) => el.getTotalLength();

const popPupil = (tl, p, at) => tl.to(p.pupil, { attr: { r: PUPIL }, duration: 0.35, ease: "back.out(2.6)" }, at);
const dropPupil = (tl, p, at, duration = 0.2) => tl.to(p.pupil, { attr: { r: 0 }, duration, ease: "power2.in" }, at);


/* ---------- glitch: torn slices, colour split, flicker ---------- */

const rand = (span) => (Math.random() - 0.5) * span;

const scramble = (p, power, show) => {
    p.slices.forEach((slice, i) => {
        const on = Math.random() < power;
        slice.style.visibility = on ? "visible" : "hidden";
        if (!on) return;
        p.bands[i]?.setAttribute("y", (24 + Math.random() * 196).toFixed(1));
        p.bands[i]?.setAttribute("height", (3 + Math.random() * 24 * power).toFixed(1));
        slice.setAttribute("transform", `translate(${rand(48 * power).toFixed(1)} 0)`);
    });
    const split = Math.random() < 0.35 + power * 0.6;
    const dx = 2 + Math.random() * 9 * power;
    p.splits.forEach((use, i) => {
        use.style.visibility = split ? "visible" : "hidden";
        use.setAttribute("transform", `translate(${(i ? dx : -dx).toFixed(1)} ${rand(3).toFixed(1)})`);
    });
    p.flick.setAttribute("transform", `translate(${rand(7 * power).toFixed(1)} 0)`);
    if (show !== undefined) p.flick.style.opacity = Math.random() < show ? "1" : "0";
};

const calm = (p, show) => {
    [...p.slices, ...p.splits].forEach((use) => { use.style.visibility = "hidden"; });
    p.flick.removeAttribute("transform");
    if (show !== undefined) p.flick.style.opacity = show >= 0.5 ? "1" : "0";
};

// power and show may be numbers or functions of progress (0 to 1).
export const addGlitch = (tl, svg, at, duration, { power = 0.7, show } = {}) => {
    const p = parts(svg);
    if (!p.slices.length || !p.flick) return tl;
    const value = (v, t) => (typeof v === "function" ? v(t) : v);
    const state = { t: 0 };
    let last = -1;
    tl.fromTo(state, { t: 0 }, {
        t: 1,
        duration,
        ease: "none",
        immediateRender: false,
        onStart: () => { last = -1; },
        onUpdate: () => {
            const now = state.t * duration;
            if (Math.abs(now - last) < 0.045) return;
            last = now;
            scramble(p, value(power, state.t), show === undefined ? undefined : value(show, state.t));
        },
        onComplete: () => calm(p, show === undefined ? undefined : value(show, 1)),
    }, at);
    return tl;
};

// A ring that tears on each strike (the swing's two big beats).
export const addGlitchRing = (tl, svg, at = 0) => {
    addRing(tl, svg, at);
    addGlitch(tl, svg, at, 0.23, { power: 0.75 });
    addGlitch(tl, svg, at + 0.36, 0.17, { power: 0.5 });
    return tl;
};

const ringing = new WeakSet();

export const ringGlitch = (svg) => {
    const tier = getTier();
    if (!svg || tier === "none" || ringing.has(svg)) return;
    if (tier === "light" || !svg.querySelector(".c-slice")) {
        ring(svg);
        return;
    }
    ringing.add(svg);
    addGlitchRing(gsap.timeline({ onComplete: () => ringing.delete(svg) }), svg, 0);
};


/* ---------- Construct ---------- */

export const construct = (svg) => {
    const p = parts(svg);
    const tl = gsap.timeline();
    hide(p);
    if (!p.guides) return draw(svg);

    p.lines.forEach((line) => {
        const length = line.getTotalLength();
        gsap.set(line, { strokeDasharray: length, strokeDashoffset: length, autoAlpha: 1 });
    });
    gsap.set(p.dots, { scale: 0, autoAlpha: 1, transformOrigin: "50% 50%" });
    gsap.set(p.guides, { autoAlpha: 1 });

    tl.to(p.lines, { strokeDashoffset: 0, duration: 0.55, ease: "power2.inOut", stagger: 0.07 }, 0);
    const meet = 0.95;
    tl.to(p.dots, { scale: 1, duration: 0.25, ease: "back.out(3)", stagger: 0.035 }, meet);

    // the bell is cut out of the drawing, eye closed, then it opens
    const cut = meet + 0.35;
    tl.set(p.knob, { scale: 1 }, cut);
    tl.set(p.body, { autoAlpha: 1 }, cut);
    tl.set(p.lid, { autoAlpha: 1, scaleY: 1 }, cut);
    tl.fromTo(p.bell, { clipPath: "circle(0% at 50% 58%)" }, {
        clipPath: "circle(75% at 50% 58%)", duration: 0.55, ease: "power3.inOut", immediateRender: false,
    }, cut);
    tl.set(p.bell, { clearProps: "clipPath" }, cut + 0.56);
    openEye(tl, p, cut + 0.6);
    popPupil(tl, p, cut + 0.66);
    tl.to([...p.lines, ...p.dots], { autoAlpha: 0, duration: 0.45 }, cut + 0.5);
    tl.set(p.guides, { autoAlpha: 0 }, cut + 0.96);
    return tl;
};


/* ---------- Compile ---------- */

// Paints the code with light highlighting. Built from text nodes,
// never HTML, so a line holding the page address stays text.
const TOKENS = /("[^"]*"?|\/\/.*$|\b(?:const|new)\b)/g;

const paintLine = (text) => {
    const line = document.createElement("span");
    line.className = "ln";
    let at = 0;
    for (const match of text.matchAll(TOKENS)) {
        if (match.index > at) line.append(text.slice(at, match.index));
        const token = document.createElement("span");
        const word = match[0];
        token.className = word.startsWith("//") ? "c" : word.startsWith("\"") ? "s" : "k";
        token.textContent = word;
        line.append(token);
        at = match.index + word.length;
    }
    if (at < text.length) line.append(text.slice(at));
    return line;
};

const paintCode = (pre, lines, { caret = false, running = -1 } = {}) => {
    const nodes = lines.map((text, i) => {
        const line = paintLine(text);
        if (i === running) line.classList.add("run");
        if (caret && i === lines.length - 1) {
            const mark = document.createElement("span");
            mark.className = "caret";
            line.append(mark);
        }
        return line;
    });
    pre.replaceChildren(...nodes);
};

// What each script step builds.
const STEPS = {
    knob: (tl, p, at) => { tl.to(p.knob, { scale: 1, duration: 0.26, ease: "back.out(3)" }, at); return 0.28; },
    body: (tl, p, at) => {
        const silhouette = p.outlines[0];
        if (silhouette) {
            tl.set(p.outline, { autoAlpha: 1 }, at);
            tl.fromTo(silhouette, { strokeDasharray: len(silhouette), strokeDashoffset: len(silhouette) }, { strokeDashoffset: 0, duration: 0.4, ease: "power2.inOut", immediateRender: false }, at);
            tl.to(p.outline, { autoAlpha: 0, duration: 0.2 }, at + 0.48);
        }
        const fill = silhouette ? at + 0.36 : at;
        tl.to(p.body, { autoAlpha: 1, duration: 0.2 }, fill);
        tl.set(p.lid, { autoAlpha: 1, scaleY: 1 }, fill);
        return fill - at + 0.26;
    },
    eye: (tl, p, at) => {
        tl.to(p.lid, { scaleY: 0, duration: 0.22, ease: "power2.out" }, at);
        tl.set(p.lid, { autoAlpha: 0 }, at + 0.22);
        return 0.26;
    },
    pupil: (tl, p, at) => { popPupil(tl, p, at); return 0.3; },
    build: (tl, p, at) => {
        tl.to(p.knob, { scale: 1, duration: 0.26, ease: "back.out(3)" }, at);
        tl.to(p.body, { autoAlpha: 1, duration: 0.25 }, at + 0.05);
        popPupil(tl, p, at + 0.15);
        return 0.5;
    },
    sleep: (tl, p, at) => {
        tl.set(p.lid, { autoAlpha: 1, scaleY: 0 }, at);
        tl.to(p.lid, { scaleY: 1, duration: 0.35, ease: "power2.inOut" }, at);
        return 0.4;
    },
    ring: (tl, p, at) => { addRing(tl, p.svg, at); return 0.6; },
};

const CHAR = 0.0065; // seconds per typed character (the intro; the loop types slower)
const LINE_PAUSE = 6; // a pause at each new line, in characters

// host (optional): the element around the bell and code; it gets
// .is-coding while the code is on screen, so CSS can shrink the
// bell out of the code's way.
const coding = (tl, host, on, at) => {
    if (host) tl.call(() => host.classList.toggle("is-coding", on), [], at);
};

export const compile = (svg, pre, script, { host, char = CHAR } = {}) => {
    const p = parts(svg);
    const tl = gsap.timeline();
    hide(p);
    gsap.set(pre, { autoAlpha: 1, y: 0 });
    paintCode(pre, [""], { caret: true });
    coding(tl, host, true, 0);

    // typing: one counter walks through every character
    const state = { n: 0 };
    const ends = [];
    let total = 0;
    script.forEach((step) => { total += step.text.length + LINE_PAUSE; ends.push(total); });
    const typed = () => {
        const n = Math.round(state.n);
        const lines = [];
        let start = 0;
        script.forEach((step, i) => {
            if (n <= start) return;
            lines.push(step.text.slice(0, Math.max(0, n - start - LINE_PAUSE)));
            start = ends[i];
        });
        return lines.length ? lines : [""];
    };
    tl.to(state, { n: total, duration: total * char, ease: "none", onUpdate: () => paintCode(pre, typed(), { caret: true }) }, 0);

    // run: each line lights up and builds its piece
    const lines = script.map((step) => step.text);
    let at = total * char + 0.18;
    script.forEach((step, i) => {
        tl.call(() => paintCode(pre, lines, { running: i }), [], at);
        at += (STEPS[step.run]?.(tl, p, at) ?? 0.14) + 0.04;
    });
    tl.call(() => paintCode(pre, lines), [], at);

    // the code clears away
    tl.to(pre, { autoAlpha: 0, y: 8, duration: 0.3, ease: "power2.in" }, at + 0.25);
    coding(tl, host, false, at + 0.4);
    return tl;
};


/* ---------- Ring (the bell coming through a bad signal) ---------- */

export const ringIn = (svg) => {
    const p = parts(svg);
    const tl = gsap.timeline();
    hide(p);
    if (!p.flick || !p.slices.length) return draw(svg);

    gsap.set(p.knob, { scale: 1 });
    gsap.set(p.body, { autoAlpha: 1 });
    gsap.set(p.lid, { autoAlpha: 1, scaleY: 1 });
    p.flick.style.opacity = "0";

    addGlitch(tl, svg, 0, 0.95, { power: (t) => 0.95 - t * 0.55, show: (t) => Math.min(1, 0.1 + t * 1.2) });
    tl.call(() => { p.flick.style.opacity = "1"; }, [], 0.96);
    openEye(tl, p, 1.0);
    popPupil(tl, p, 1.06);
    addGlitchRing(tl, svg, 1.4);
    return tl;
};


/* ---------- Draw ---------- */

export const draw = (svg, { quick = false } = {}) => {
    const p = parts(svg);
    const tl = gsap.timeline();
    hide(p);
    if (!p.outline) {
        tl.to(p.knob, { scale: 1, duration: 0.3, ease: "back.out(2)" }, 0);
        popPupil(tl, p, 0);
        tl.to(p.body, { autoAlpha: 1, duration: 0.3 }, 0);
        return tl;
    }

    gsap.set(p.outline, { autoAlpha: 1 });
    p.outlines.forEach((line) => gsap.set(line, { strokeDasharray: len(line), strokeDashoffset: len(line) }));
    tl.to(p.outlines, { strokeDashoffset: 0, duration: quick ? 0.5 : 0.95, ease: "power2.inOut", stagger: quick ? 0.06 : 0.16 }, 0);
    const fill = quick ? 0.5 : 1.15;
    tl.to(p.knob, { scale: 1, duration: 0.2 }, fill);
    tl.to(p.body, { autoAlpha: 1, duration: 0.3 }, fill);
    tl.to(p.outline, { autoAlpha: 0, duration: 0.3 }, fill + 0.1);
    popPupil(tl, p, fill + 0.12);
    return tl;
};


/* ---------- closings: each animation played back its own way ---------- */
// Closings never use gsap.set outside their timeline: a loop builds
// a whole round (opening, rest, closing) at once, and an early set
// would undo the opening before it plays.

const closeEye = (tl, p, at) => {
    dropPupil(tl, p, at);
    tl.set(p.lid, { autoAlpha: 1, scaleY: 0, transformOrigin: "50% 50%" }, at);
    tl.to(p.lid, { scaleY: 1, duration: 0.22, ease: "power2.inOut" }, at);
};

// what every closing leaves: nothing showing
const gone = (tl, p, at) => {
    tl.set(p.knob, { scale: 0 }, at);
    tl.set(p.body, { autoAlpha: 0 }, at);
    tl.set(p.lid, { autoAlpha: 0 }, at);
    tl.set(p.pupil, { attr: { r: 0 } }, at);
};

export const drawOut = (svg) => {
    const p = parts(svg);
    const tl = gsap.timeline();
    if (!p.outline) {
        tl.to(p.knob, { scale: 0, duration: 0.3, ease: "back.in(2)" }, 0);
        dropPupil(tl, p, 0, 0.3);
        tl.to(p.body, { autoAlpha: 0, duration: 0.3 }, 0);
        return tl;
    }
    p.outlines.forEach((line) => tl.set(line, { strokeDasharray: len(line), strokeDashoffset: 0 }, 0));
    tl.to(p.outline, { autoAlpha: 1, duration: 0.25 }, 0);
    dropPupil(tl, p, 0, 0.25);
    tl.to(p.body, { autoAlpha: 0, duration: 0.35 }, 0.15);
    tl.to(p.knob, { scale: 0, duration: 0.2 }, 0.3);
    [...p.outlines].reverse().forEach((line, i) => {
        tl.to(line, { strokeDashoffset: len(line), duration: 0.8, ease: "power2.inOut" }, 0.5 + i * 0.1);
    });
    tl.set(p.outline, { autoAlpha: 0 }, 1.55);
    gone(tl, p, 1.55);
    return tl;
};

export const constructOut = (svg) => {
    const p = parts(svg);
    if (!p.guides) return drawOut(svg);
    const tl = gsap.timeline();
    tl.set(p.guides, { autoAlpha: 1 }, 0);
    p.lines.forEach((line) => tl.set(line, { strokeDasharray: line.getTotalLength(), strokeDashoffset: 0 }, 0));
    tl.set(p.dots, { scale: 1, transformOrigin: "50% 50%" }, 0);
    tl.to([...p.lines, ...p.dots], { autoAlpha: 1, duration: 0.35 }, 0);
    closeEye(tl, p, 0.15);
    // the bell shrinks back into the meeting points, then the drawing is lifted off
    tl.fromTo(p.bell, { clipPath: "circle(75% at 50% 58%)" }, {
        clipPath: "circle(0% at 50% 58%)", duration: 0.5, ease: "power3.inOut", immediateRender: false,
    }, 0.45);
    gone(tl, p, 0.96);
    tl.set(p.bell, { clearProps: "clipPath" }, 0.97);
    tl.to(p.dots, { scale: 0, duration: 0.2, stagger: 0.03 }, 0.95);
    [...p.lines].reverse().forEach((line, i) => {
        tl.to(line, { strokeDashoffset: -line.getTotalLength(), duration: 0.45, ease: "power2.inOut" }, 1.1 + i * 0.05);
    });
    tl.set(p.guides, { autoAlpha: 0 }, 1.1 + p.lines.length * 0.05 + 0.45);
    return tl;
};

export const compileOut = (svg, pre, { host } = {}) => {
    const p = parts(svg);
    const tl = gsap.timeline();
    const text = "bell.dispose()";
    const state = { n: 0 };
    coding(tl, host, true, 0);
    tl.call(() => paintCode(pre, [""], { caret: true }), [], 0);
    tl.fromTo(pre, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.25, immediateRender: false }, 0.05);
    tl.fromTo(state, { n: 0 }, {
        n: text.length,
        duration: text.length * 0.02,
        ease: "none",
        immediateRender: false,
        onUpdate: () => paintCode(pre, [text.slice(0, Math.round(state.n))], { caret: true }),
    }, 0.45);
    const run = 0.45 + text.length * 0.02 + 0.15;
    tl.call(() => paintCode(pre, [text], { running: 0 }), [], run);
    closeEye(tl, p, run + 0.05);
    tl.to(p.body, { autoAlpha: 0, duration: 0.25 }, run + 0.35);
    tl.to(p.knob, { scale: 0, duration: 0.2, ease: "back.in(2)" }, run + 0.55);
    gone(tl, p, run + 0.8);
    tl.to(pre, { autoAlpha: 0, y: 8, duration: 0.25, ease: "power2.in" }, run + 0.85);
    coding(tl, host, false, run + 1.0);
    return tl;
};

export const ringOut = (svg) => {
    const p = parts(svg);
    if (!p.flick || !p.slices.length) return drawOut(svg);
    const tl = gsap.timeline();
    addGlitchRing(tl, svg, 0);
    dropPupil(tl, p, 0.95);
    addGlitch(tl, svg, 1.0, 0.75, { power: (t) => 0.35 + t * 0.65, show: (t) => 1 - t });
    gone(tl, p, 1.76);
    return tl;
};


/* ---------- the showcase loop (the Say hi bell, like Resolve's sign-in) ---------- */
// Round after round: an opening, a short rest (a blink, then a
// ring), its own closing, a beat of nothing, then the next
// animation. Returns controls; the caller pauses it when it is off
// screen, when the tab is hidden, or when the visitor asks.

const SHOWCASE_SCRIPT = [
    { text: "const bell = new Mark(\"i-bell\")" },
    { text: "bell.knob({ r: 9 })", run: "knob" },
    { text: "bell.body(arc(40), skirt(85))", run: "body" },
    { text: "bell.eye(vesica(98))", run: "eye" },
    { text: "bell.pupil(13)", run: "pupil" },
];

const blinkAt = (tl, p, at) => {
    tl.set(p.lid, { autoAlpha: 1, scaleY: 0, transformOrigin: "50% 50%" }, at);
    tl.to(p.lid, { scaleY: 1, duration: 0.1, ease: "power2.in" }, at);
    tl.to(p.lid, { scaleY: 0, duration: 0.14, ease: "power2.out" }, at + 0.1);
    tl.set(p.lid, { autoAlpha: 0 }, at + 0.24);
};

const OPENINGS = {
    construct: (svg) => construct(svg),
    compile: (svg, pre, host) => (pre ? compile(svg, pre, SHOWCASE_SCRIPT, { host, char: 0.03 }) : draw(svg)),
    ring: (svg) => ringIn(svg),
    draw: (svg) => draw(svg),
};

const CLOSINGS = {
    construct: (svg) => constructOut(svg),
    compile: (svg, pre, host) => (pre ? compileOut(svg, pre, { host }) : drawOut(svg)),
    ring: (svg) => ringOut(svg),
    draw: (svg) => drawOut(svg),
};

// The loop is slower than the intro: each opening and closing plays
// at this speed (1 = intro speed), and the bell rests a while.
const PACE = { construct: 0.8, compile: 1, ring: 0.85, draw: 0.75 };
const WATCH = 4.5; // the eye watches you, blinking now and then
const RINGING = 1.6; // then it rings
const GAP = 1.2; // a beat of nothing before the next round

export const SHOWCASE_STAGES = ["Opening", "Watching", "Ringing", "Closing"];

// onStage({ variant, index, stage, duration }) is told each time a
// stage starts, with how long it lasts (for the card's timer bars).
export const showcase = (svg, { pre, host, order = ["construct", "compile", "ring", "draw"], onStage } = {}) => {
    const p = parts(svg);
    let round = 0;
    let tl = null;
    let paused = true;
    let ringWindow = [0, 0];
    const tell = (variant, index, stage, duration) => onStage?.({ variant, index, stage, duration });

    const next = () => {
        const index = round % order.length;
        const variant = order[index];
        round += 1;
        tl = gsap.timeline({ paused, onComplete: next });
        const pace = PACE[variant] ?? 1;

        const open = OPENINGS[variant](svg, pre, host).timeScale(pace);
        tl.add(open, 0);
        const watch = open.duration() / pace + 0.2;
        const ringAt = watch + WATCH;
        const out = ringAt + RINGING;

        blinkAt(tl, p, watch + 1.2);
        blinkAt(tl, p, watch + 3.4);
        if (variant === "ring") addGlitchRing(tl, svg, ringAt + 0.1);
        else addRing(tl, svg, ringAt + 0.1);

        const close = CLOSINGS[variant](svg, pre, host).timeScale(pace);
        tl.add(close, out);
        const closeLen = close.duration() / pace;
        tl.to({}, { duration: GAP }, out + closeLen);

        ringWindow = [watch, ringAt - 0.2];
        tell(variant, index, 0, watch);
        tl.call(tell, [variant, index, 1, WATCH], watch);
        tl.call(tell, [variant, index, 2, RINGING], ringAt);
        tl.call(tell, [variant, index, 3, closeLen + GAP], out);
    };
    next();

    return {
        play: () => { paused = false; tl?.play(); },
        pause: () => { paused = true; tl?.pause(); },
        // a ring on request (the "Ring the bell" button), only while it watches
        ring: () => {
            const now = tl?.time() ?? -1;
            if (paused || now < ringWindow[0] || now > ringWindow[1]) return false;
            ring(svg);
            return true;
        },
        // stop and leave a finished, still bell
        kill: () => {
            tl?.kill();
            tl = null;
            hide(p);
            if (pre) gsap.set(pre, { autoAlpha: 0 });
            host?.classList.remove("is-coding");
            gsap.set(p.knob, { scale: 1 });
            gsap.set(p.pupil, { attr: { r: PUPIL } });
            gsap.set(p.body, { autoAlpha: 1 });
        },
    };
};
