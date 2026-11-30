import { useEffect, useRef } from "react";

import { placeTag } from "./cursorTagPlace.js";

// ============================================================
// CURSOR TAG (spec §6, "Snappy")
// ============================================================
//
// A small square tag that says what a click does ("OPEN ↗")
// beside the pointer, over anything marked `data-tag`. Square,
// because in this brand only the bell is round.
//
// Every mouse move asks what is under the pointer right now, and
// places the tag straight from the event: no animation library,
// nothing to fall out of step. Scrolling re-asks under the same
// spot; leaving the window hides it. Mouse only: touch never
// sees it.
// ============================================================

function CursorTag() {
    const tagRef = useRef(null);
    const textRef = useRef(null);

    useEffect(() => {
        const tag = tagRef.current;
        if (!tag) return undefined;

        let pointer = null;
        let shownFor = null;

        const update = (element) => {
            const target = element?.closest?.("[data-tag]") || null;
            if (target !== shownFor) {
                shownFor = target;
                tag.classList.toggle("is-on", Boolean(target));
            }
            // the label can change under a still pointer (Pause becomes Play)
            if (target && textRef.current.textContent !== target.dataset.tag) textRef.current.textContent = target.dataset.tag;
            if (target && pointer) {
                const spot = placeTag(pointer.x, pointer.y, { width: tag.offsetWidth, height: tag.offsetHeight }, { width: window.innerWidth, height: window.innerHeight });
                tag.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
            }
        };

        const onMove = (event) => {
            if (event.pointerType !== "mouse") return;
            pointer = { x: event.clientX, y: event.clientY };
            update(event.target);
        };

        // the page moved under a still pointer: ask again what is there
        const onScroll = () => {
            if (pointer) update(document.elementFromPoint(pointer.x, pointer.y));
        };

        // leaving the window fires "out" with nowhere to go
        const onOut = (event) => {
            if (event.pointerType === "mouse" && !event.relatedTarget) update(null);
        };

        const onBlur = () => update(null);

        window.addEventListener("pointermove", onMove, { passive: true });
        window.addEventListener("scroll", onScroll, { passive: true });
        document.addEventListener("pointerout", onOut);
        window.addEventListener("blur", onBlur);
        return () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("scroll", onScroll);
            document.removeEventListener("pointerout", onOut);
            window.removeEventListener("blur", onBlur);
        };
    }, []);

    return (
        <div className="ib-ctag" ref={tagRef} aria-hidden="true">
            <span ref={textRef} />
            <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M3 9 9 3M4 3h5v5" />
            </svg>
        </div>
    );
}

export default CursorTag;
