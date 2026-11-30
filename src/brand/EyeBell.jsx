import { useId } from "react";

// ============================================================
// THE EYE-BELL (spec §5.1)
// ============================================================
//
// A bell whose open mouth is an eye; the clapper is the pupil.
// Built only from circles, arcs and one curve. The pupil sits
// inside a clip of the eye, so when it follows the cursor it
// tucks under the lid at the edge. `.c-lid` blinks and `.dings`
// flash during a ring (see bellMotion.js).
//
// Optional layers for the animations in bellPlays.js, drawn
// only where a bell uses them:
//   guides   the compass drawing the bell is cut from (Construct)
//   outline  the strokes that draw the bell (Draw, Compile)
//   glitch   colour splits and torn slices of the bell (Ring)
// ============================================================

export const SILHOUETTE = "M80 96 A40 40 0 0 1 160 96 Q160 152 188 172 A85 85 0 0 1 52 172 Q80 152 80 96 Z";
export const EYE = "M62 172 A98.03 98.03 0 0 1 178 172 A98.03 98.03 0 0 1 62 172 Z";
const BODY = `${SILHOUETTE} ${EYE}`;

// where the construction lines meet
const MEETS = [[120, 96], [80, 96], [160, 96], [62, 172], [178, 172], [52, 172], [188, 172], [120, 121]];
const SLICES = [0, 1, 2, 3, 4];


function EyeBell({ className = "", title, ref, guides = false, outline = false, glitch = false, ...rest }) {
    const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
    const clipId = `ib-eye-${id}`;
    const bellId = `ib-bell-${id}`;

    return (
        <svg
            ref={ref}
            className={`ib-mark ${className}`.trim()}
            viewBox="0 0 240 240"
            role={title ? "img" : undefined}
            aria-label={title}
            aria-hidden={title ? undefined : true}
            focusable="false"
            {...rest}
        >
            <defs>
                <clipPath id={clipId}>
                    <path d={EYE} />
                </clipPath>
                {glitch && (
                    <>
                        <filter id={`${bellId}-a`}>
                            <feFlood style={{ floodColor: "var(--ib-mk-detail)" }} />
                            <feComposite in2="SourceAlpha" operator="in" />
                        </filter>
                        <filter id={`${bellId}-b`}>
                            <feFlood style={{ floodColor: "var(--ib-mk-split)" }} />
                            <feComposite in2="SourceAlpha" operator="in" />
                        </filter>
                        {SLICES.map((i) => (
                            <clipPath key={i} id={`${bellId}-band${i}`}>
                                <rect className="c-band" x="-60" y="0" width="360" height="0" />
                            </clipPath>
                        ))}
                    </>
                )}
            </defs>

            {guides && (
                <g className="guides">
                    <line className="g" x1="120" y1="12" x2="120" y2="228" />
                    <line className="g" x1="14" y1="172" x2="226" y2="172" />
                    <circle className="g" cx="120" cy="47" r="9" />
                    <circle className="g" cx="120" cy="96" r="40" />
                    <circle className="g" cx="120" cy="121" r="85" />
                    <circle className="g" cx="120" cy="92.97" r="98.03" />
                    <circle className="g" cx="120" cy="251.03" r="98.03" />
                    <polyline className="g" points="80,96 80,152 52,172" />
                    <polyline className="g" points="160,96 160,152 188,172" />
                    {MEETS.map(([x, y]) => <circle key={`${x}-${y}`} className="g-dot" cx={x} cy={y} r="3.2" />)}
                </g>
            )}

            {glitch && (
                <>
                    <use className="c-split" href={`#${bellId}`} filter={`url(#${bellId}-a)`} />
                    <use className="c-split" href={`#${bellId}`} filter={`url(#${bellId}-b)`} />
                </>
            )}

            <g className="c-flick">
                <g className="c-bell" id={bellId}>
                    <circle className="c-knob" cx="120" cy="47" r="9" fill="var(--ib-mk-main)" />
                    <path className="c-body" fill="var(--ib-mk-main)" fillRule="evenodd" d={BODY} />
                    <g clipPath={`url(#${clipId})`}>
                        <g className="c-look">
                            <circle className="c-pupil" cx="120" cy="174" r="13" fill="var(--ib-mk-detail)" />
                        </g>
                    </g>
                    <path className="c-lid" fill="var(--ib-mk-main)" d={EYE} />
                    {outline && (
                        <g className="c-outline">
                            <path d={SILHOUETTE} />
                            <path d={EYE} />
                            <circle cx="120" cy="47" r="9" />
                        </g>
                    )}
                </g>
            </g>

            {glitch && SLICES.map((i) => (
                <use
                    key={i}
                    className="c-slice"
                    href={`#${bellId}`}
                    clipPath={`url(#${bellId}-band${i})`}
                    filter={i % 2 ? `url(#${bellId}-${i === 1 ? "a" : "b"})` : undefined}
                />
            ))}

            <g className="dings">
                <path data-dir="-1" d="M46 96 Q34 118 46 140" />
                <path data-dir="-1" d="M32 88 Q14 118 32 148" />
                <path data-dir="1" d="M194 96 Q206 118 194 140" />
                <path data-dir="1" d="M208 88 Q226 118 208 148" />
            </g>
        </svg>
    );
}

export default EyeBell;
