import { useCallback, useEffect, useRef, useState } from "react";

// ============================================================
// CARD CATALOGUE: the drawer you flick through
// ============================================================
//
// Cards stand in a drawer. The front card is readable; the ones
// behind it show their tops above it. Flicking tips the front
// card forward (toward you) and the next one is in front.
//
//   wheel or trackpad over the drawer, a vertical swipe on the
//   front card, the arrow keys / Page keys / Home / End while
//   the drawer has focus, or the Back and Next buttons.
//
// At either end the wheel lets the page scroll on, so the
// drawer never traps the reader.
// ============================================================

const BEHIND = 6;

function Drawer({ items, label, renderCard, renderTab, startAt = 0, onFront }) {
    const [front, setFront] = useState(Math.min(startAt, Math.max(0, items.length - 1)));
    const ref = useRef(null);
    const lastFlick = useRef(0);
    const drag = useRef(null);

    const go = useCallback(
        (next) => {
            const clamped = Math.max(0, Math.min(items.length - 1, next));
            setFront(clamped);
            return clamped;
        },
        [items.length],
    );

    useEffect(() => {
        onFront?.(items[front], front);
    }, [front, items, onFront]);

    // the wheel flicks while there are cards that way; at the ends the page scrolls
    useEffect(() => {
        const element = ref.current;
        if (!element) return undefined;
        const onWheel = (event) => {
            if (Math.abs(event.deltaY) < 4) return;
            const direction = event.deltaY > 0 ? 1 : -1;
            const target = front + direction;
            if (target < 0 || target >= items.length) return;
            event.preventDefault();
            const now = performance.now();
            if (now - lastFlick.current < 260) return;
            lastFlick.current = now;
            go(target);
        };
        element.addEventListener("wheel", onWheel, { passive: false });
        return () => element.removeEventListener("wheel", onWheel);
    }, [front, items.length, go]);

    const onKeyDown = (event) => {
        const keys = {
            ArrowDown: front + 1,
            ArrowRight: front + 1,
            PageDown: front + 3,
            ArrowUp: front - 1,
            ArrowLeft: front - 1,
            PageUp: front - 3,
            Home: 0,
            End: items.length - 1,
        };
        if (!(event.key in keys) || event.target !== event.currentTarget) return;
        event.preventDefault();
        go(keys[event.key]);
    };

    // a vertical swipe on the front card: down flicks forward, up brings one back
    const onPointerDown = (event) => {
        if (event.pointerType === "mouse") return;
        drag.current = { y: event.clientY, x: event.clientX };
    };
    const onPointerUp = (event) => {
        const start = drag.current;
        drag.current = null;
        if (!start) return;
        const dy = event.clientY - start.y;
        if (Math.abs(dy) < 36 || Math.abs(dy) < Math.abs(event.clientX - start.x)) return;
        go(front + (dy > 0 ? 1 : -1));
    };

    const current = items[front];

    return (
        <div className="cc-drawer-wrap">
            <div
                ref={ref}
                className="cc-drawer"
                tabIndex={0}
                role="group"
                aria-roledescription="card drawer"
                aria-label={`${label}. Use the arrow keys to flick through the cards.`}
                onKeyDown={onKeyDown}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onPointerCancel={() => {
                    drag.current = null;
                }}
            >
                <ol className="cc-stack">
                    {items.map((item, index) => {
                        const offset = index - front;
                        const state = offset < 0 ? "gone" : offset === 0 ? "front" : offset <= BEHIND ? "behind" : "deep";
                        return (
                            <li
                                key={item.key}
                                className={`cc-slot is-${state} is-${item.kind}`}
                                style={{ "--d": Math.max(0, Math.min(offset, BEHIND + 1)), zIndex: items.length - index }}
                                aria-hidden={state === "front" ? undefined : true}
                            >
                                <div className="cc-slot-body" inert={state === "front" ? undefined : true}>
                                    {renderCard(item, state === "front")}
                                </div>
                                {state === "behind" && (
                                    // the top of a card behind: point and click to bring it forward
                                    <button type="button" className="cc-peek" tabIndex={-1} aria-hidden="true" onClick={() => go(index)} />
                                )}
                            </li>
                        );
                    })}
                </ol>
                <span className="cc-drawer-front" aria-hidden="true" />
            </div>

            <div className="cc-drawer-controls">
                <button type="button" onClick={() => go(front - 1)} disabled={front === 0}>
                    ↑ Back
                </button>
                <p className="cc-count" aria-live="polite">
                    Card {front + 1} of {items.length}
                    {current ? `: ${current.title}` : ""}
                </p>
                <button type="button" onClick={() => go(front + 1)} disabled={front >= items.length - 1}>
                    Next ↓
                </button>
            </div>

            {renderTab && (
                <ul className="cc-tabs" aria-label="Jump to a card">
                    {items.map((item, index) =>
                        item.kind === "guide" ? (
                            <li key={item.key}>
                                <button type="button" aria-pressed={front === index} onClick={() => go(index)}>
                                    {renderTab(item)}
                                </button>
                            </li>
                        ) : null,
                    )}
                </ul>
            )}
        </div>
    );
}

export default Drawer;
