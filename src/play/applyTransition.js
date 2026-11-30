import { gsap } from "gsap";

import { getTier } from "../brand/tier.js";
import { ringNav } from "../brand/bellMotion.js";
import { ARROW, FULL_CLIP, GONE_CLIP, IBEAM, ROLES, splitLetters } from "../brand/themeSwitch.js";
import "../brand/themeSwitch.css";

// ============================================================
// APPLY TRANSITION (plan T19): wearing a style on the whole site
// ============================================================
//
// It uses the theme switch's tiers (spec §9):
//
// none   the site simply changes
// light  a 1 s wave of big tiles in the style's own background
//        grows from the button, the site changes underneath,
//        and the tiles clear
// full   the crew (Ivhel · design / front end / back end) drag-
//        select the preview once and cut it (text backspaces,
//        boxes fold); the wave grows in the style's background,
//        the site changes out of sight, and the tiles clear onto
//        the style's own arrival, which is the rebuild. The crew
//        flies back into your cursor and the bell rings.
//
// Ruling: the new page is not re-typed by the crew. Several
// styles arrive with their own motion (decoding, developing,
// pasting), and two animations on the same text would fight.
// ============================================================

const PIECES = [
    ["img", "img, canvas, video"],
    ["box", "button, input, textarea, select"],
    ["text", "h1, h2, h3, h4, p, li, dt, dd, figcaption, blockquote, label, td"],
];
const OUTSIDE = ".pl-bar, .pw-phonebar, [aria-hidden='true'], [class$='-sr'], .sr";
const MAX_PIECES = 20;
const CONTENT_PACE = 0.88;

let running = null;
let pointer = null;

if (typeof window !== "undefined") {
    window.addEventListener(
        "pointermove",
        (event) => {
            if (event.pointerType === "mouse") pointer = { x: event.clientX, y: event.clientY };
        },
        { passive: true },
    );
}

const findPieces = (root) => {
    const tagged = new Map();
    const insideTagged = (el) => {
        for (let up = el.parentElement; up && up !== root; up = up.parentElement) {
            if (tagged.has(up)) return true;
        }
        return false;
    };
    for (const [kind, selector] of PIECES) {
        for (const el of root.querySelectorAll(selector)) {
            if (tagged.has(el) || el.closest(OUTSIDE) || insideTagged(el)) continue;
            if (kind === "text") {
                if (!el.textContent.trim()) continue;
                let holdsPiece = false;
                for (const other of tagged.keys()) {
                    if (el.contains(other)) {
                        holdsPiece = true;
                        break;
                    }
                }
                if (holdsPiece) continue;
            }
            tagged.set(el, kind);
        }
    }
    return tagged;
};

// big tiles over the screen, in the style's background, ordered
// as a wave from the point that was pressed
const makeTiles = (color, originX, originY) => {
    const cols = window.innerWidth >= 900 ? 8 : 4;
    const size = window.innerWidth / cols;
    const rows = Math.ceil(window.innerHeight / size);
    const el = document.createElement("div");
    el.className = "ts-tiles";
    el.setAttribute("aria-hidden", "true");
    el.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    el.style.gridAutoRows = `${size}px`;
    for (let i = 0; i < cols * rows; i += 1) {
        const tile = document.createElement("i");
        tile.style.background = color;
        el.appendChild(tile);
    }
    document.body.appendChild(el);
    const cells = [...el.children];
    gsap.set(cells, { scale: 0 });
    const oc = Math.min(cols - 1, Math.max(0, Math.floor(originX / size)));
    const or = Math.min(rows - 1, Math.max(0, Math.floor(originY / size)));
    const far = Math.hypot(Math.max(oc, cols - 1 - oc), Math.max(or, rows - 1 - or)) || 1;
    const order = cells.map((_, i) => Math.hypot((i % cols) - oc, Math.floor(i / cols) - or) / far);
    return { el, cells, order };
};

// cover, change the site underneath, clear (once the new page has painted)
const wave = (field, flip) => {
    const amount = 0.34;
    const dur = 0.22;
    const line = gsap.timeline();
    line.to(field.cells, { scale: 1.02, duration: dur, ease: "power2.out", stagger: (i) => field.order[i] * amount }, 0);
    const flipAt = amount + dur + 0.04;
    line.add(flip, flipAt);
    line.to(field.cells, { scale: 0, duration: dur, ease: "power2.in", stagger: (i) => field.order[i] * amount }, flipAt + 0.14);
    return line;
};

const centreOf = (origin) => {
    const box = origin?.getBoundingClientRect?.();
    return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
};

const runLight = (color, flip, origin) => {
    const at = centreOf(origin);
    const field = makeTiles(color, at.x, at.y);
    const tl = gsap.timeline({ paused: true });
    tl.add(wave(field, flip), 0);
    tl.add(() => ringNav(), Math.max(0, tl.duration() - 0.1));
    tl.timeScale(tl.duration() / 1.0); // locked at 1 s, as the theme switch
    tl.eventCallback("onComplete", () => {
        field.el.remove();
        running = null;
    });
    tl.play();
    return { finish: () => tl.progress(1) };
};

const runFull = (color, flip, origin) => {
    const root = document.querySelector(".pw");
    if (!root) return runLight(color, flip, origin);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const sx = window.scrollX;
    const sy = window.scrollY;
    const touch = window.matchMedia("(hover: none)").matches;
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    const CUT = mac ? "⌘X" : "Ctrl X";
    const onScreen = (r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;

    const pieces = [...findPieces(root)]
        .map(([el, kind]) => ({ el, kind, r: el.getBoundingClientRect() }))
        .filter((p) => p.r.width > 6 && p.r.height > 6 && onScreen(p.r))
        .sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left)
        .slice(0, MAX_PIECES);
    if (!pieces.length) return runLight(color, flip, origin);
    pieces.forEach((p) => {
        p.x = p.r.left + sx;
        p.y = p.r.top + sy;
        p.w = p.r.width;
        p.h = p.r.height;
    });

    // the crew's layer: blueprint grid, outlines, marquees, cursors
    const layer = document.createElement("div");
    layer.className = "ts-crew";
    layer.setAttribute("aria-hidden", "true");
    const grid = document.createElement("div");
    grid.className = "ts-grid";
    Object.assign(grid.style, { top: `${sy}px`, height: `${vh}px` });
    layer.appendChild(grid);
    pieces.forEach((p) => {
        const box = document.createElement("div");
        box.className = "ts-box";
        Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${p.w}px`, height: `${p.h}px` });
        box.innerHTML = `<span class="ts-size">${Math.round(p.w)} × ${Math.round(p.h)}</span>`;
        layer.appendChild(box);
        p.box = box;
        if (p.kind === "text") p.type = splitLetters(p.el);
    });

    // each cursor takes its own area: left column, right column, full width
    const wide = (p) => p.w > vw * 0.6;
    const left = (p) => p.r.left + p.w / 2 < vw * 0.55;
    const areas = touch
        ? [pieces.filter((p) => wide(p) || left(p)), pieces.filter((p) => !wide(p) && !left(p))]
        : [pieces.filter((p) => !wide(p) && left(p)), pieces.filter((p) => !wide(p) && !left(p)), pieces.filter(wide)];
    const clampX = (x) => Math.min(Math.max(x, sx + 4), sx + vw - 4);
    const clampY = (y) => Math.min(Math.max(y, sy + 4), sy + vh - 4);

    const teams = areas
        .map((group, i) => ({ group, i }))
        .filter((team) => team.group.length)
        .map(({ group, i }) => {
            const box = {
                L: clampX(Math.min(...group.map((p) => p.x)) - 8),
                T: clampY(Math.min(...group.map((p) => p.y)) - 8),
                R: clampX(Math.max(...group.map((p) => p.x + p.w)) + 8),
                B: clampY(Math.max(...group.map((p) => p.y + p.h)) + 8),
            };
            const span = Math.max(1, box.B - box.T + (box.R - box.L));
            group.forEach((p) => {
                p.at = Math.min(1, Math.max(0, (p.y - box.T + (p.x - box.L)) / span));
            });
            group.sort((a, b) => a.at - b.at);
            const cursor = document.createElement("div");
            cursor.className = `ts-cur ts-cur-${i}`;
            cursor.innerHTML = `${ARROW}${IBEAM}<span>Ivhel · ${ROLES[i]}</span><em class="ts-key">${CUT}</em>`;
            const marq = document.createElement("div");
            marq.className = "ts-marq";
            Object.assign(marq.style, { left: `${box.L}px`, top: `${box.T}px`, width: `${box.R - box.L}px`, height: `${box.B - box.T}px` });
            layer.append(marq, cursor);
            return { cursor, group, box, marq, key: cursor.querySelector(".ts-key") };
        });
    document.body.appendChild(layer);

    const at = centreOf(origin);
    const ox = at.x + sx;
    const oy = at.y + sy;
    const cursors = teams.map((t) => t.cursor);
    gsap.set(cursors, { x: ox, y: oy, scale: 0, transformOrigin: "0 0" });

    // part 1: walk, select once, cut together
    const pre = gsap.timeline();
    pre.to(cursors, { scale: 1, duration: 0.16, ease: "back.out(2.4)", stagger: 0.04 }, 0);
    let selectEnd = 0;
    teams.forEach((t, i) => {
        const s = i * 0.05;
        pre.to(t.cursor, { x: t.box.L, y: t.box.T, duration: 0.22, ease: "power3.inOut" }, 0.06 + s);
        pre.fromTo(t.marq, { scaleX: 0, scaleY: 0, autoAlpha: 1 }, { scaleX: 1, scaleY: 1, duration: 0.36, ease: "power2.inOut" }, 0.28 + s);
        pre.to(t.cursor, { x: t.box.R, y: t.box.B, duration: 0.36, ease: "power2.inOut" }, 0.28 + s);
        t.group.forEach((p) => pre.fromTo(p.box, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 0.28 + s + 0.36 * p.at));
        selectEnd = Math.max(selectEnd, 0.28 + s + 0.36);
    });
    const cutAt = selectEnd + 0.06;
    teams.forEach((t, i) => {
        pre.fromTo(t.key, { autoAlpha: 0, y: 4 }, { autoAlpha: 1, y: 0, duration: 0.1, ease: "power2.out" }, cutAt - 0.04);
        t.group.forEach((p, k) => {
            const start = cutAt + i * 0.02 + k * 0.02;
            if (p.kind === "text") {
                const count = { n: p.type.count };
                pre.to(count, { n: 0, duration: Math.min(0.3, 0.12 + p.type.count * 0.0022), ease: "power1.in", onUpdate: () => p.type.reveal(Math.round(count.n)) }, start);
            } else {
                pre.fromTo(p.el, { clipPath: FULL_CLIP(p.kind) }, { clipPath: GONE_CLIP(p.kind), duration: 0.22, ease: "power2.in", immediateRender: false }, start);
            }
        });
        pre.to(t.marq, { autoAlpha: 0, duration: 0.15 }, cutAt + 0.06);
        pre.to(t.key, { autoAlpha: 0, duration: 0.12 }, cutAt + 0.24);
    });
    pre.to(grid, { autoAlpha: 1, duration: 0.2 }, Math.max(0, selectEnd - 0.1));
    pre.timeScale(CONTENT_PACE);

    // part 2: the wave in the style's colour; the site changes beneath it
    let restored = false;
    const restore = () => {
        if (restored) return;
        restored = true;
        pieces.forEach((p) => {
            p.type?.restore();
            gsap.set(p.el, { clearProps: "clipPath" });
        });
    };
    const field = makeTiles(color, at.x, at.y);
    const tl = gsap.timeline({ paused: true });
    tl.add(pre, 0);
    const waveAt = pre.duration() / pre.timeScale() + 0.03;
    const sweep = wave(field, () => {
        restore();
        flip();
    });
    tl.add(sweep, waveAt);
    tl.to(grid, { autoAlpha: 0, duration: 0.2 }, waveAt + 0.1);
    tl.to(pieces.map((p) => p.box), { autoAlpha: 0, duration: 0.2 }, waveAt + 0.1);

    // part 3: the crew flies back into your cursor, the bell rings
    const end = waveAt + sweep.duration();
    tl.to(
        cursors,
        {
            x: () => (pointer ? pointer.x : at.x) + window.scrollX,
            y: () => (pointer ? pointer.y : at.y) + window.scrollY,
            scale: 0.3,
            autoAlpha: 0,
            duration: 0.26,
            ease: "power3.in",
            stagger: 0.03,
        },
        end - 0.2,
    );
    tl.add(() => ringNav(), end);

    const cleanup = () => {
        restore();
        layer.remove();
        field.el.remove();
        running = null;
    };
    tl.eventCallback("onComplete", cleanup);
    tl.play();
    return { finish: () => tl.progress(1) };
};

// Wear a style: `flip` makes the change (store it, go to the page).
export const applyWithTransition = ({ origin, color, flip }) => {
    if (running) running.finish();
    const tier = getTier();
    if (tier === "none" || typeof document === "undefined") {
        flip();
        return;
    }
    running = tier === "light" ? runLight(color, flip, origin) : runFull(color, flip, origin);
};
