import { gsap } from "gsap";

import { demoteTier, getTier } from "./tier.js";
import { ringNav } from "./bellMotion.js";

// ============================================================
// THEME SWITCH (spec §9), ported from the approved lab (v11)
// ============================================================
//
// none   the theme simply changes
// light  a 1 s wave of big tiles in the new background colour
//        covers the screen, the theme flips underneath, the
//        tiles clear (locked at 1 s, Ivhel)
// full   a crew of three cursors ("Ivhel · design / front end /
//        back end") drag-select their areas once, cut them back
//        to blueprint outlines (text backspaces, solid things
//        fold), the theme flips out of sight, and one wave of
//        new-colour squares grows behind the page while the crew
//        types and renders everything back. Then the crew flies
//        into your cursor and the bell rings.
//
// Rules Ivhel set: only what's on screen when you press waits for
// the wave; everything else switches at once, unseen, so
// scrolling mid-switch never shows the old theme. The wave lives
// on the page, so it scrolls with the content. No pauses.
// ============================================================

const CONTENT_PACE = 0.88; // the delete pace Ivhel liked
const PLACE = 1.25; // placing runs a little faster than deleting
const WAVE_SECONDS = 1.0; // how long the colour wave takes to cross the screen
const WIN_A = 0.26;
const WIN_D = 0.18;
const MAX_PIECES = 24;

export const ARROW = '<svg class="ts-arrow" viewBox="0 0 20 22" aria-hidden="true"><path d="M2 2v16l4.5-4 3 6.5 3-1.3-2.9-6.4H15.5z"/></svg>';
export const IBEAM = '<svg class="ts-ibeam" viewBox="0 0 20 22" aria-hidden="true"><path d="M6 2h8M6 20h8M10 2v18"/></svg>';
export const ROLES = ["design", "front end", "back end"];

// What counts as a piece on any page. Solid things fold; text
// (including transparent links) backspaces and types.
const PIECE_KINDS = [
    ["round", ".h-sticker, .h-count, .h-big-bell, .nf-bell"],
    ["img", ".ib-cover, .ct-frame, .ab-polaroid, .ps-shot"],
    ["box", ".ib-btn, .h-strip, .h-presets, .h-field input, .h-field textarea"],
    ["text", "h1, h2, h3, p, .ib-cap, .h-ruled li, .h-line li, .pg-count, .ib-lnk, .h-foot nav, .h-foot .h-social, .h-foot small, .h-field label"],
];
const OUTSIDE = ".ib-nav, .ib-topbar, .ib-ctag, .ib-sheet-scrim, .sr";
const FIXED = ".ib-nav, .ib-topbar";
const SURFACES = ".h-band, .h-ghost, .h-cols";
const BAND = ".h-band";

export const FULL_CLIP = (kind) => (kind === "round" ? "circle(75% at 50% 50%)" : "inset(0% 0% 0% 0%)");
export const GONE_CLIP = (kind) => (kind === "round" ? "circle(0% at 50% 50%)" : "inset(50% 50% 50% 50%)");

let running = null;
let pointer = null;

if (typeof window !== "undefined") {
    window.addEventListener("pointermove", (event) => {
        if (event.pointerType === "mouse") pointer = { x: event.clientX, y: event.clientY };
    }, { passive: true });
}


// ---------- pieces ----------

const findPieces = (root) => {
    const tagged = new Map();
    const insideTagged = (el) => {
        for (let up = el.parentElement; up && up !== root; up = up.parentElement) {
            if (tagged.has(up)) return true;
        }
        return false;
    };

    for (const [kind, selector] of PIECE_KINDS) {
        for (const el of root.querySelectorAll(selector)) {
            if (tagged.has(el) || el.closest(OUTSIDE) || insideTagged(el)) continue;
            if (kind === "text") {
                if (!el.textContent.trim()) continue;
                let holdsPiece = false;
                for (const other of tagged.keys()) {
                    if (el.contains(other)) { holdsPiece = true; break; }
                }
                if (holdsPiece) continue;
            }
            tagged.set(el, kind);
        }
    }
    return tagged;
};


// Split a text piece into letter spans so it can be deleted and
// typed back letter by letter. Whitespace stays plain text, so
// lines wrap exactly as before. Restoring puts React's own text
// nodes back, so nothing React holds goes stale.
export const splitLetters = (el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => (node.parentElement?.closest(".sr") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    const chars = [];
    const swaps = [];
    nodes.forEach((node) => {
        if (!node.textContent.trim() || !node.parentNode) return;
        const made = [];
        const frag = document.createDocumentFragment();
        for (const ch of node.textContent) {
            if (/\s/.test(ch)) {
                const space = document.createTextNode(ch);
                frag.appendChild(space);
                made.push(space);
                continue;
            }
            const span = document.createElement("span");
            span.className = "tw on";
            span.textContent = ch;
            frag.appendChild(span);
            made.push(span);
            chars.push(span);
        }
        node.parentNode.replaceChild(frag, node);
        swaps.push({ node, made });
    });

    let shown = chars.length;
    const reveal = (wanted) => {
        const n = Math.max(0, Math.min(chars.length, wanted));
        if (n === shown) return;
        if (chars[shown - 1]) chars[shown - 1].classList.remove("caret");
        if (n > shown) for (let i = shown; i < n; i += 1) chars[i].classList.add("on");
        else for (let i = n; i < shown; i += 1) chars[i].classList.remove("on");
        shown = n;
        if (chars[n - 1]) chars[n - 1].classList.add("caret");
    };
    const restore = () => {
        swaps.forEach(({ node, made }) => {
            const first = made.find((m) => m.parentNode);
            if (first) first.parentNode.insertBefore(node, first);
            made.forEach((m) => m.remove());
        });
    };
    return { count: chars.length, reveal, restore };
};


// ---------- the theme itself ----------

const currentTheme = () => {
    const set = document.documentElement.getAttribute("data-theme");
    if (set === "light" || set === "dark") return set;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

// Flip the page now (synchronously), and tell React so the choice
// is saved and the controls update.
const flipTo = (next, apply) => {
    document.documentElement.setAttribute("data-theme", next);
    apply(next);
};


// ---------- Light: big tiles, locked at 1 s ----------

const runLight = (next, apply) => {
    const cols = window.innerWidth >= 900 ? 8 : 4;
    const size = window.innerWidth / cols;
    const rows = Math.ceil(window.innerHeight / size);
    const el = document.createElement("div");
    el.className = `ts-tiles to-${next}`;
    el.setAttribute("aria-hidden", "true");
    el.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    el.style.gridAutoRows = `${size}px`;
    for (let i = 0; i < cols * rows; i += 1) el.appendChild(document.createElement("i"));
    document.body.appendChild(el);
    const cells = [...el.children];

    const amount = 0.34;
    const dur = 0.22;
    const wave = gsap.timeline();
    wave.fromTo(cells, { scale: 0 }, { scale: 1.02, duration: dur, ease: "power2.out", immediateRender: false, stagger: { grid: [rows, cols], from: "start", amount } }, 0);
    const flip = amount + dur + 0.04;
    wave.add(() => flipTo(next, apply), flip);
    wave.to(cells, { scale: 0, duration: dur, ease: "power2.in", stagger: { grid: [rows, cols], from: "start", amount } }, flip + 0.04);

    const tl = gsap.timeline({ paused: true });
    tl.add(wave, 0);
    tl.add(() => ringNav(), wave.duration() - 0.1);
    tl.timeScale(tl.duration() / 1.0);
    tl.eventCallback("onComplete", () => {
        el.remove();
        running = null;
    });
    tl.play();
    return { settled: false, finish: () => tl.progress(1) };
};


// ---------- Full ----------

// The wave lives on the page: it covers what was on screen when
// you pressed (stretched to include anything sticking out), with
// an old-colour sheet behind it so the flip happens unseen.
const makeField = (next, cols, sy, rTop, rBottom, oldBg) => {
    const vw = window.innerWidth;
    const cell = vw / cols;
    const docH = document.documentElement.scrollHeight;
    const above = Math.min(Math.ceil(Math.max(0, sy - rTop) / cell), Math.floor(sy / cell));
    const top = sy - above * cell;
    const height = Math.max(cell, Math.min(docH, rBottom) - top);
    const rows = Math.ceil(height / cell);

    const sheet = document.createElement("div");
    sheet.className = "ts-backdrop";
    sheet.setAttribute("aria-hidden", "true");
    Object.assign(sheet.style, { top: `${top}px`, height: `${height}px`, background: oldBg });

    const el = document.createElement("div");
    el.className = `ts-tiles behind to-${next}`;
    el.setAttribute("aria-hidden", "true");
    Object.assign(el.style, {
        position: "absolute", top: `${top}px`, left: "0", right: "0", bottom: "auto", height: `${height}px`,
        gridTemplateColumns: `repeat(${cols}, 1fr)`, gridAutoRows: `${cell}px`,
    });
    for (let i = 0; i < cols * rows; i += 1) el.appendChild(document.createElement("i"));
    document.body.append(sheet, el);
    return { el, sheet, cells: [...el.children], cols, rows, cell, top, height, originRow: above };
};


const runFull = (next, apply, origin) => {
    const root = document.querySelector(".ib");
    if (!root) {
        flipTo(next, apply);
        return null;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const sx = window.scrollX;
    const sy = window.scrollY;
    const touch = window.matchMedia("(hover: none)").matches;
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    const CUT = mac ? "⌘X" : "Ctrl X";
    const onScreen = (r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
    const inBand = (el) => Boolean(el.closest(BAND));

    document.documentElement.classList.add("ib-switching");

    const visible = [...findPieces(root)]
        .map(([el, kind]) => ({ el, kind, r: el.getBoundingClientRect() }))
        .filter((p) => p.r.width > 6 && p.r.height > 6 && onScreen(p.r))
        .sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left);
    const pieces = visible.slice(0, MAX_PIECES);
    const extra = visible.slice(MAX_PIECES); // too many to animate: they fade over instead
    pieces.forEach((p) => { p.x = p.r.left + sx; p.y = p.r.top + sy; p.w = p.r.width; p.h = p.r.height; });

    // the crew's layer: blueprint grid, outlines, marquees, cursors
    const layer = document.createElement("div");
    layer.className = "ts-crew";
    layer.setAttribute("aria-hidden", "true");
    const grid = document.createElement("div");
    grid.className = "ts-grid";
    layer.appendChild(grid);
    pieces.forEach((p) => {
        const box = document.createElement("div");
        box.className = "ts-box";
        Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${p.w}px`, height: `${p.h}px` });
        box.innerHTML = `<span class="ts-size">${Math.round(p.w)} × ${Math.round(p.h)}</span><i class="ts-scan"></i>`;
        layer.appendChild(box);
        p.box = box;
        p.scan = box.querySelector(".ts-scan");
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
            const span = Math.max(1, (box.B - box.T) + (box.R - box.L));
            group.forEach((p) => { p.at = Math.min(1, Math.max(0, ((p.y - box.T) + (p.x - box.L)) / span)); });
            group.sort((a, b) => a.at - b.at);
            const first = group.find((p) => p.kind === "text") || group[0];
            const cursor = document.createElement("div");
            cursor.className = `ts-cur ts-cur-${i}`;
            cursor.innerHTML = `${ARROW}${IBEAM}<span>Ivhel · ${ROLES[i]}</span><em class="ts-key">${CUT}</em>`;
            const marq = document.createElement("div");
            marq.className = "ts-marq";
            Object.assign(marq.style, { left: `${box.L}px`, top: `${box.T}px`, width: `${box.R - box.L}px`, height: `${box.B - box.T}px` });
            const tap = document.createElement("span");
            tap.className = "ts-tap";
            layer.append(marq, tap, cursor);
            return {
                cursor, group, box, marq, tap, key: cursor.querySelector(".ts-key"),
                px: clampX(first.x + 2), py: clampY(first.y + Math.min(first.h / 2, 28)),
                last: group[group.length - 1],
            };
        });
    document.body.appendChild(layer);

    // On screen right now and not animated: keeps the old colours
    // until the wave reaches it, then fades over.
    const animated = new Set(pieces.map((p) => p.el));
    const keep = [];
    const keepCandidates = [...root.querySelectorAll(`${FIXED}, ${SURFACES}`), ...extra.map((p) => p.el)];
    keepCandidates.forEach((el) => {
        if (animated.has(el)) return;
        if (!el.matches(`${FIXED}, ${SURFACES}`) && inBand(el)) return; // a band brings its contents with it
        const r = el.getBoundingClientRect();
        if (!onScreen(r)) return;
        keep.push({ el, r, fixed: el.matches(FIXED), band: el.matches(BAND) });
    });

    let rTop = sy;
    let rBottom = sy + vh;
    pieces.filter((p) => !inBand(p.el)).forEach((p) => { rTop = Math.min(rTop, p.y); rBottom = Math.max(rBottom, p.y + p.h); });
    keep.filter((k) => !k.fixed && !k.band).forEach((k) => { rTop = Math.min(rTop, k.r.top + sy); rBottom = Math.max(rBottom, k.r.bottom + sy); });
    const oldBg = getComputedStyle(document.documentElement).backgroundColor;
    const tiles = makeField(next, vw >= 900 ? 12 : 6, sy, rTop, rBottom, oldBg);
    Object.assign(grid.style, { top: `${tiles.top}px`, height: `${tiles.height}px` });

    const ob = origin?.getBoundingClientRect?.() || { left: vw / 2, top: vh / 2, width: 0, height: 0 };
    const ox = ob.left + ob.width / 2 + sx;
    const oy = ob.top + ob.height / 2 + sy;
    const cursors = teams.map((t) => t.cursor);
    gsap.set(cursors, { x: ox, y: oy, scale: 0, transformOrigin: "0 0" });

    const counter = (line, p, from, to, dur, ease, at) => {
        const c = { n: from };
        line.fromTo(c, { n: from }, { n: to, duration: dur, ease, immediateRender: false, onUpdate: () => p.type.reveal(Math.round(c.n)) }, at);
    };

    // ----- part 1: walk, select once, cut together -----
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
            const at = cutAt + i * 0.02 + k * 0.02;
            if (p.kind === "text") {
                counter(pre, p, p.type.count, 0, Math.min(0.3, 0.12 + p.type.count * 0.0022), "power1.in", at);
            } else {
                pre.fromTo(p.el, { clipPath: FULL_CLIP(p.kind) }, { clipPath: GONE_CLIP(p.kind), duration: 0.22, ease: "power2.in", immediateRender: false }, at);
            }
        });
        pre.to(t.marq, { autoAlpha: 0, duration: 0.15 }, cutAt + 0.06);
        pre.to(t.key, { autoAlpha: 0, duration: 0.12 }, cutAt + 0.24);
    });
    pre.to(grid, { autoAlpha: 1, duration: 0.2 }, selectEnd - 0.1);
    pre.timeScale(CONTENT_PACE);

    // ----- part 2: the hidden flip -----
    const prev = next === "dark" ? "light" : "dark";
    const waveScale = (WIN_A + WIN_D) / WAVE_SECONDS;
    const tl = gsap.timeline({ paused: true });
    const handle = { settled: false, finish: () => tl.progress(1) };
    const real = (line) => line.duration() / line.timeScale();
    tl.add(pre, 0);
    const flipAt = real(pre) + 0.03;
    const touched = [];
    let catchUp = null;

    tl.add(() => {
        layer.dataset.th = prev;
        pieces.forEach((p) => {
            if (!inBand(p.el)) { p.el.dataset.th = prev; touched.push(p.el); }
        });
        keep.forEach((k) => { k.el.dataset.th = prev; touched.push(k.el); });
        // scrolled somewhere else during the cut? that part fades over instead of snapping
        const cy = window.scrollY;
        if (cy < tiles.top - 2 || cy + vh > tiles.top + tiles.height + 2) {
            catchUp = document.createElement("div");
            catchUp.className = "ts-backdrop";
            catchUp.setAttribute("aria-hidden", "true");
            Object.assign(catchUp.style, { top: `${cy}px`, height: `${vh}px`, background: oldBg });
            document.body.appendChild(catchUp);
            findPieces(root).forEach((_, el) => {
                if (el.dataset.th || inBand(el) || !onScreen(el.getBoundingClientRect())) return;
                el.classList.add("th-fade");
                touched.push(el);
            });
            root.querySelectorAll(SURFACES).forEach((el) => {
                if (el.dataset.th || !onScreen(el.getBoundingClientRect())) return;
                el.classList.add("th-fade");
                touched.push(el);
            });
            gsap.to(catchUp, { autoAlpha: 0, duration: 0.5, ease: "power1.inOut" });
        }
        flipTo(next, apply);
    }, flipAt);

    // ----- part 3: one wave, and everything placed right behind it -----
    const waveStart = flipAt + 0.02;
    const { cols, rows, cell, originRow } = tiles;
    const dView = Math.hypot(cols - 1, Math.max(1, Math.ceil(vh / cell) - 1));
    const delayOf = (c, r) => (Math.hypot(c, r - originRow) / dView) * WIN_A / waveScale;
    const delays = tiles.cells.map((_, i) => delayOf(i % cols, Math.floor(i / cols)));
    tl.fromTo(tiles.cells, { scale: 0 }, { scale: 1.02, duration: WIN_D / waveScale, ease: "power2.out", immediateRender: false, stagger: (i) => delays[i] }, waveStart);
    const fieldEnd = waveStart + Math.max(...delays) + WIN_D / waveScale;
    const reach = (px, py) => {
        const c = Math.min(cols - 1, Math.max(0, Math.floor(px / cell)));
        const r = Math.min(rows - 1, Math.max(0, Math.floor((py - tiles.top) / cell)));
        return waveStart + delayOf(c, r) + (WIN_D * 0.6) / waveScale;
    };
    const retheme = (el) => { el.classList.add("th-fade"); el.dataset.th = next; };
    keep.forEach((k) => tl.add(() => retheme(k.el), reach(Math.max(0, k.r.left + sx), Math.max(tiles.top, k.r.top + sy))));

    const sp = (d) => d / PLACE;
    let buildEnd = waveStart;
    teams.forEach((t) => {
        const starts = t.group.map((p) => reach(p.x + Math.min(p.w / 2, 120), p.y + Math.min(p.h / 2, 40)));
        const teamStart = Math.min(...starts);
        tl.to(t.cursor, { x: t.px, y: t.py, duration: Math.max(0.12, teamStart - flipAt - 0.02), ease: "sine.inOut" }, flipAt);
        tl.add(() => t.cursor.classList.add("typing"), teamStart - 0.02);
        tl.fromTo(t.tap, { x: t.px, y: t.py, scale: 0.2, autoAlpha: 1 }, { scale: 1.5, autoAlpha: 0, duration: 0.3, ease: "power2.out", immediateRender: false }, teamStart);
        let areaEnd = teamStart + 0.1;
        t.group.forEach((p, k) => {
            const start = Math.max(starts[k], teamStart + 0.03);
            if (!inBand(p.el)) tl.add(() => { p.el.dataset.th = next; }, start - 0.01);
            if (p.kind === "text") {
                const dur = sp(Math.min(0.7, Math.max(0.28, 0.2 + p.type.count * 0.0058)));
                counter(tl, p, 0, p.type.count, dur, "none", start);
                tl.to(p.box, { autoAlpha: 0, duration: 0.14 }, start + dur);
                areaEnd = Math.max(areaEnd, start + dur);
            } else if (p.kind === "round") {
                tl.fromTo(p.el, { clipPath: GONE_CLIP("round") }, { clipPath: FULL_CLIP("round"), duration: sp(0.55), ease: "elastic.out(1, 0.55)", immediateRender: false }, start);
                tl.to(p.box, { autoAlpha: 0, duration: 0.14 }, start + sp(0.25));
                areaEnd = Math.max(areaEnd, start + sp(0.35));
            } else {
                tl.fromTo(p.el, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: sp(0.45), ease: "power1.inOut", immediateRender: false }, start);
                tl.fromTo(p.scan, { y: 0, autoAlpha: 1 }, { y: p.h, duration: sp(0.45), ease: "power1.inOut", immediateRender: false }, start);
                tl.to(p.box, { autoAlpha: 0, duration: 0.14 }, start + sp(0.45));
                areaEnd = Math.max(areaEnd, start + sp(0.48));
            }
        });
        const L = t.last;
        tl.to(t.cursor, { x: clampX(L.x + Math.min(L.w, 240)), y: clampY(L.y + Math.min(L.h / 2, 28)), duration: Math.max(0.2, areaEnd - teamStart - 0.05), ease: "sine.inOut" }, teamStart + 0.05);
        buildEnd = Math.max(buildEnd, areaEnd);
    });

    const end = Math.max(buildEnd, waveStart + (WIN_A + WIN_D) / waveScale);
    tl.to(grid, { autoAlpha: 0, duration: 0.2 }, end - 0.12);
    // the crew flies back into your cursor, and the bell rings
    tl.add(() => cursors.forEach((c) => c.classList.remove("typing")), end + 0.03);
    tl.to(cursors, {
        x: () => (pointer ? pointer.x : ox - sx) + window.scrollX,
        y: () => (pointer ? pointer.y : oy - sy) + window.scrollY,
        scale: 0.3, autoAlpha: 0, duration: 0.24, ease: "power3.in", stagger: 0.03,
    }, end + 0.05);
    tl.add(() => ringNav(), end + 0.18);
    tl.add(() => { handle.settled = true; }, end + 0.3);
    tl.to({}, { duration: 0.5 }, Math.max(end + 0.05, fieldEnd));

    // safety net: three slow frames jump to the finished page, and
    // the rest of this visit uses Light
    let frames = 0;
    let slow = 0;
    const watch = (time, deltaTime) => {
        frames += 1;
        if (frames < 4) return;
        if (deltaTime > 50 && ++slow >= 3) {
            demoteTier();
            tl.progress(1);
        }
    };

    const cleanup = () => {
        gsap.ticker.remove(watch);
        layer.remove();
        tiles.el.remove();
        tiles.sheet.remove();
        if (catchUp) catchUp.remove();
        pieces.forEach((p) => {
            if (p.type) p.type.restore();
            gsap.set(p.el, { clearProps: "clipPath" });
        });
        touched.forEach((el) => { el.classList.remove("th-fade"); delete el.dataset.th; });
        document.documentElement.classList.remove("ib-switching");
        running = null;
    };

    tl.eventCallback("onComplete", cleanup);
    gsap.ticker.add(watch);
    tl.play();
    return handle;
};


// ---------- the public entry points ----------

// apply(next) tells React the new theme (it saves the choice).
// Returns the theme it's switching to, or null when the press only
// finished a switch that was still running.
export const switchTheme = ({ origin, apply }) => {
    if (running) {
        const chain = running.settled; // the visible part is done; only the off-screen wave is finishing
        running.finish();
        if (!chain) return null;
    }

    const next = currentTheme() === "dark" ? "light" : "dark";
    const tier = getTier();

    if (tier === "none") {
        flipTo(next, apply);
    } else if (tier === "light") {
        running = runLight(next, apply);
    } else {
        running = runFull(next, apply, origin);
    }
    return next;
};

// Leaving the page mid-switch jumps it to the end.
export const finishThemeSwitch = () => {
    if (running) running.finish();
};
