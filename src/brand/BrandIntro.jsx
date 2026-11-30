import { useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";

import { usePortfolioContent } from "../content/usePortfolioContent";
import EyeBell from "./EyeBell";
import { addRing, ringNav } from "./bellMotion";
import { compile, construct, draw, ringIn } from "./bellPlays";
import { introVariant, markRevealed } from "./intro";
import { getTier } from "./tier";

// ============================================================
// BRAND INTRO (spec §5.1)
// ============================================================
//
// Four intros take turns across visits (introVariant.js):
//   construct  the compass drawing, the bell cut from it
//   compile    the bell typed as code and run, then the name
//   ring       the bell glitches in and rings
//   draw       the outline draws itself and fills (and the
//              only one in the Light tier, shortened)
// Each ends the same way: the name rises beside the bell, then
// the screen lifts away column by column while the bell flies
// into the nav, which rings.
//
// Once per visit. A click, key press, tap or scroll speeds it to
// the end. The page underneath is always at rest.
// ============================================================

const STRIPS = Array.from({ length: 12 }, (_, i) => <i key={i} />);

const SCRIPT = [
    { text: "const bell = new Mark(\"i-bell\")" },
    { text: "bell.knob({ r: 9 })", run: "knob" },
    { text: "bell.body(arc(40), skirt(85))", run: "body" },
    { text: "bell.eye(vesica(98))", run: "eye" },
    { text: "bell.pupil(13).follow(cursor)", run: "pupil" },
    { text: "bell.ring()", run: "ring" },
];

// The nav bell the flying bell lands on: the rail's on desktop,
// the top bar's on a phone.
const landingMark = () =>
    [...document.querySelectorAll(".ib-nav-mark svg, .ib-tb-mark svg")].find((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.right > 0 && r.left < window.innerWidth;
    });


function BrandIntro() {
    const [variant] = useState(introVariant);
    const [done, setDone] = useState(variant === "none");
    const { content } = usePortfolioContent();
    const name = content.text.hero?.name || "Ivhel Nales";

    const rootRef = useRef(null);
    const markRef = useRef(null);
    const codeRef = useRef(null);

    useLayoutEffect(() => {
        if (done) return undefined;
        const html = document.documentElement;
        html.classList.add("ib-intro");

        const root = rootRef.current;
        const mark = markRef.current;
        const letters = [...root.querySelectorAll(".ib-intro-name .ch")];
        const dot = root.querySelector(".ib-intro-dot");
        const say = root.querySelector(".ib-intro-say");
        const words = root.querySelector(".ib-intro-words");
        const lockText = root.querySelector(".ib-intro-text");
        const strips = [...root.querySelectorAll(".ib-intro-strips i")];
        const light = getTier() === "light";

        let finished = false;
        const finish = () => {
            if (finished) return;
            finished = true;
            html.classList.remove("ib-intro");
            markRevealed();
            setDone(true);
            ringNav(); // the nav's own bell takes over and rings once
        };

        const tl = gsap.timeline({ onComplete: finish });

        // the name rises letter by letter; the bronze dot lands last
        const rise = (at) => {
            tl.fromTo(letters, { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.4, ease: "power3.out", stagger: 0.035 }, at);
            tl.fromTo(dot, { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.45, ease: "elastic.out(1, 0.45)" }, at + 0.47);
            tl.fromTo(say, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out" }, at + 0.55);
        };

        let handoff;
        if (variant === "compile") {
            gsap.set(words, { autoAlpha: 0 });
            const play = compile(mark, codeRef.current, SCRIPT);
            tl.add(play, 0);
            const after = play.duration() - 0.1;
            tl.set(words, { autoAlpha: 1 }, after);
            rise(after);
            handoff = after + 0.95;
        } else if (variant === "ring") {
            const play = ringIn(mark);
            tl.add(play, 0);
            rise(0.95);
            handoff = play.duration() + 0.15;
        } else if (variant === "construct") {
            const play = construct(mark);
            tl.add(play, 0);
            rise(1.3);
            addRing(tl, mark, play.duration() - 0.05);
            handoff = play.duration() + 0.75;
        } else if (light) {
            const play = draw(mark, { quick: true });
            tl.add(play, 0);
            tl.fromTo(lockText, { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.25, ease: "power3.out" }, 0.3);
            handoff = play.duration() + 0.15;
        } else {
            const play = draw(mark);
            tl.add(play, 0);
            rise(0.9);
            addRing(tl, mark, play.duration());
            handoff = play.duration() + 0.8;
        }

        // the handoff: the screen lifts away column by column, the bell flies into the nav
        const flight = () => {
            const a = mark.getBoundingClientRect();
            const b = landingMark()?.getBoundingClientRect();
            return b ? { x: b.left - a.left, y: b.top - a.top, scale: b.width / a.width } : { x: 0, y: -a.top - a.height, scale: 0.2 };
        };
        let path = null;
        tl.add(() => { path = flight(); }, handoff);
        tl.to(mark, {
            x: () => path?.x ?? 0,
            y: () => path?.y ?? 0,
            scale: () => path?.scale ?? 1,
            transformOrigin: "0 0",
            duration: light ? 0.4 : 0.55,
            ease: "power3.inOut",
        }, handoff);
        tl.to(lockText, { autoAlpha: 0, x: -14, duration: 0.2, ease: "power2.in" }, handoff);
        tl.add(markRevealed, handoff + 0.05); // the page's own entrance starts as it appears
        tl.to(strips, { yPercent: -102, duration: light ? 0.4 : 0.5, ease: "power3.inOut", stagger: light ? 0.015 : 0.03 }, handoff + 0.05);
        tl.to({}, { duration: 0.6 }, handoff);

        // a click, key press, tap or scroll speeds it to the end
        const hurry = () => tl.timeScale(5);
        const events = ["pointerdown", "keydown", "wheel", "touchstart"];
        events.forEach((type) => window.addEventListener(type, hurry, { passive: true }));
        // never let the intro stand in the way, whatever happens
        const safety = window.setTimeout(() => tl.progress(1), 8000);

        return () => {
            events.forEach((type) => window.removeEventListener(type, hurry));
            window.clearTimeout(safety);
            tl.kill();
            html.classList.remove("ib-intro");
        };
    }, [done, variant]);

    if (done) return null;

    return (
        <div className="ib-intro" ref={rootRef} aria-hidden="true" data-variant={variant}>
            <div className="ib-intro-strips">{STRIPS}</div>
            <div className="ib-intro-lock">
                <EyeBell
                    ref={markRef}
                    guides={variant === "construct"}
                    outline={variant === "draw" || variant === "compile"}
                    glitch={variant === "ring"}
                />
                <div className="ib-intro-text">
                    <div className="ib-intro-words">
                        <p className="ib-intro-name">
                            {[...name].map((ch, i) => (
                                <span key={i} className="ch">{ch === " " ? " " : ch}</span>
                            ))}
                            <i className="ib-intro-dot" />
                        </p>
                        <p className="ib-intro-say">say it: eye-bell</p>
                    </div>
                    {variant === "compile" && <pre ref={codeRef} className="ib-code ib-intro-code" />}
                </div>
            </div>
        </div>
    );
}

export default BrandIntro;
