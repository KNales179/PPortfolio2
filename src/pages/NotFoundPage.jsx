import { useLayoutEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";

import EyeBell from "../brand/EyeBell";
import { ring } from "../brand/bellMotion";
import { compile } from "../brand/bellPlays";
import { onIntroReveal } from "../brand/intro";
import { getTier } from "../brand/tier";
import { ArrowIcon } from "../brand/ProjectCover";

// ============================================================
// 404: the bell is asleep (its eye is closed); hovering it
// wakes it with a ring. In the Full tier it is built first
// (Compile): the code looks for the address, finds nothing,
// makes the bell and puts it to sleep, then clears away.
// ============================================================

// Wide screens only: on a phone the code would push the page around.
const canCompile = () =>
    getTier() === "full" && typeof window !== "undefined" && window.matchMedia("(min-width: 900px)").matches;

const shorten = (path) => (path.length > 26 ? `${path.slice(0, 25)}…` : path);

function NotFoundPage() {
    const bellRef = useRef(null);
    const codeRef = useRef(null);
    const buildRef = useRef(null);
    const hostRef = useRef(null);
    const { pathname } = useLocation();

    useLayoutEffect(() => {
        const svg = bellRef.current;
        const pre = codeRef.current;
        if (!svg || !pre || !canCompile()) return undefined;
        const script = [
            { text: `router.find("${shorten(pathname)}")` },
            { text: "// 404: nothing at this address" },
            { text: "const bell = new Mark(\"i-bell\")", run: "build" },
            { text: "bell.sleep()", run: "sleep" },
        ];
        const build = compile(svg, pre, script, { host: hostRef.current }).pause();
        buildRef.current = build;
        const stopWaiting = onIntroReveal(() => build.play());
        return () => {
            stopWaiting();
            build.progress(1).kill();
            buildRef.current = null;
        };
    }, [pathname]);

    return (
        <div className="ib-page">
            <section className="nf" aria-labelledby="nf-title">
                <div className="ib-wrap">
                    <div className="ib-g12 nf-g">
                        <div
                            ref={hostRef}
                            className="nf-bell ib-bell-host"
                            onPointerEnter={(event) => {
                                if (event.pointerType === "mouse" && !buildRef.current?.isActive()) ring(bellRef.current);
                            }}
                        >
                            <EyeBell ref={bellRef} />
                            <pre ref={codeRef} className="ib-code ib-bell-code" aria-hidden="true" />
                        </div>
                        <div className="nf-text">
                            <h1 id="nf-title">This page doesn't ring a bell.</h1>
                            <p>The address may be old or mistyped. Everything else is one click away.</p>
                            <div className="h-acts">
                                <Link className="ib-btn" to="/">
                                    Back to home
                                    <ArrowIcon />
                                </Link>
                                <Link className="ib-lnk" to="/projects">See the work</Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

export default NotFoundPage;
