import { useLayoutEffect, useRef } from "react";

// ============================================================
// JOURNEY (quiet): a ruled timeline
// ============================================================
//
// On wide screens the line climbs from left to right and each
// year sits below its bronze dot — the shape Ivhel gave the old
// timeline. On phones it is a plain ruled list.
// ============================================================

const RISE_HEIGHT = 150;

// The first dot sits low, the last one high.
const dotY = (index, count) =>
    count > 1 ? RISE_HEIGHT * (0.62 - (0.44 * index) / (count - 1)) : RISE_HEIGHT * 0.4;


function HomeJourney({ journey }) {
    const listRef = useRef(null);
    const lineRef = useRef(null);

    // Draw the line through the dots, then on past the last one.
    useLayoutEffect(() => {
        const list = listRef.current;
        const line = lineRef.current;
        if (!list || !line) return undefined;

        const draw = () => {
            const box = list.getBoundingClientRect();
            const dots = [...list.querySelectorAll(".dot")]
                .map((dot) => dot.getBoundingClientRect())
                .filter((r) => r.width > 0)
                .map((r) => [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]);
            if (dots.length < 2) {
                line.setAttribute("points", "");
                return;
            }
            const lastY = dots[dots.length - 1][1];
            const stepY = (dots[0][1] - lastY) / (dots.length - 1);
            const points = [...dots, [box.width, lastY - stepY * 0.6]];
            line.setAttribute("points", points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" "));
            line.parentElement.setAttribute("viewBox", `0 0 ${box.width.toFixed(1)} ${RISE_HEIGHT}`);
        };

        draw();
        const observer = new ResizeObserver(draw);
        observer.observe(list);
        return () => observer.disconnect();
    }, [journey]);

    if (!journey.length) {
        return null;
    }

    return (
        <section className="h-sec" aria-labelledby="journey-title">
            <div className="ib-wrap">
                <div className="ib-g12 h-head">
                    <h2 className="h-title" id="journey-title">Journey</h2>
                </div>

                <div className="h-line-box">
                    <svg className="h-line-path" aria-hidden="true" preserveAspectRatio="none">
                        <polyline ref={lineRef} />
                    </svg>
                    <ol className="h-line" ref={listRef} style={{ "--n": journey.length }}>
                        {journey.map((step, i) => (
                            <li key={step.id} style={{ "--y": `${dotY(i, journey.length).toFixed(1)}px` }}>
                                <span className="dot" aria-hidden="true" />
                                <span className="yr">{step.year}</span>
                                <b>{step.title}</b>
                                {step.description && <p>{step.description}</p>}
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </section>
    );
}

export default HomeJourney;
