import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { usePageHref, usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import PlayDialog from "../../kit/PlayDialog";
import ShapedImg from "../../kit/ShapedImg";
import { projectFacts, sharedTechs, sizedImage } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";

import "@fontsource/cinzel/400.css";
import "@fontsource/cinzel/600.css";
import "@fontsource/cinzel/700.css";
import "@fontsource-variable/eb-garamond";
import "./starchart.css";

const Galaxy = lazy(() => import("./Galaxy.jsx"));

// ============================================================
// STAR CHART (`spatial`): a planisphere, the rotating star wheel
// ============================================================
//
// Home looks through the planisphere's window at the galaxy (the
// three.js scene from the old galaxy hero, Full tier only), with
// the calendar ring easing round as you scroll. Projects are
// stars on the wheel: drag to turn it; point at a star and its
// constellation joins the projects that share its technologies.
// Brightness follows the work: magnitude 1 finished, 2 in
// progress, 3 planned. A catalogue sits beside the wheel.
//
// Motion tiers: Full has the galaxy, the easing ring and the
// wheel's momentum; Light keeps the wheel only, over a still
// sky; None is static (the wheel still turns by hand).
// ============================================================

const NAV = [
    { id: "home", label: "Observatory" },
    { id: "projects", label: "Star chart" },
    { id: "certificates", label: "Charted objects" },
    { id: "about", label: "Observer's log" },
    { id: "contact", label: "Transmit" },
];

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MAGNITUDE = { complete: 1, incomplete: 2, planned: 3 };
const STATE = { complete: "Magnitude 1 · finished", incomplete: "Magnitude 2 · in progress", planned: "Magnitude 3 · planned" };
const NOTE_TITLES = { learned: "What I learned", challenges: "Seeing conditions", technical: "How it works", reflection: "Observer's note" };
const SIZE = { 1: 13, 2: 9, 3: 6 };
const roman = (n) => ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV"][n] || String(n);
const catalogueNo = (index) => `IN ${index + 1}`;


/* ---------- the calendar ring ---------- */

// The printed edge of a planisphere: months and day ticks.
function CalendarRing({ inner = 420, outer = 470 }) {
    const ticks = [];
    for (let day = 0; day < 365; day += 1) {
        const long = day % 5 === 0;
        const angle = (day / 365) * Math.PI * 2;
        const r1 = outer - 4;
        const r2 = outer - (long ? 18 : 10);
        ticks.push(
            <line
                key={day}
                x1={500 + r1 * Math.sin(angle)}
                y1={500 - r1 * Math.cos(angle)}
                x2={500 + r2 * Math.sin(angle)}
                y2={500 - r2 * Math.cos(angle)}
                className={long ? "sc-tick is-long" : "sc-tick"}
            />,
        );
    }
    return (
        <g className="sc-calendar">
            <circle cx="500" cy="500" r={outer} className="sc-ring-line" />
            <circle cx="500" cy="500" r={inner} className="sc-ring-line" />
            {ticks}
            {MONTHS.map((month, index) => {
                const angle = ((index + 0.5) / 12) * 360;
                return (
                    <text key={month} x="500" y={500 - (inner + 16)} className="sc-month" transform={`rotate(${angle} 500 500)`}>
                        {month}
                    </text>
                );
            })}
        </g>
    );
}


/* ---------- the sky in the window ---------- */

function Sky({ held }) {
    const { tier } = usePlay();
    const live = tier === "full";
    return (
        <div className="sc-sky">
            {live && (
                <Suspense fallback={null}>
                    <Galaxy paused={held} />
                </Suspense>
            )}
        </div>
    );
}

// the ring eases round as the page scrolls (Full)
function useScrollTurn(ref, enabled) {
    useEffect(() => {
        const node = ref.current;
        if (!node || !enabled) return undefined;
        let current = 0;
        let frame = 0;
        const step = () => {
            const target = window.scrollY * 0.12;
            current += (target - current) * 0.08;
            node.style.setProperty("--turn", `${current}deg`);
            frame = Math.abs(target - current) > 0.02 ? requestAnimationFrame(step) : 0;
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(step);
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            window.removeEventListener("scroll", onScroll);
            cancelAnimationFrame(frame);
        };
    }, [ref, enabled]);
}


/* ---------- the planisphere ---------- */

const placeStars = (projects) =>
    projects.map((project, index) => {
        const band = index % 3;
        const r = [0.34, 0.56, 0.78][band] * 400;
        const angle = ((index / Math.max(1, projects.length)) * 360 + band * 17) * (Math.PI / 180);
        const facts = projectFacts(project);
        const magnitude = MAGNITUDE[facts.statusKey] || 3;
        return { project, index, x: 500 + r * Math.sin(angle), y: 500 - r * Math.cos(angle), magnitude };
    });

function Planisphere({ stars, hot, setHot, onOpen }) {
    const { tier } = usePlay();
    const svgRef = useRef(null);
    const turn = useRef(0);
    const drag = useRef(null);
    const spin = useRef(0);
    const swallow = useRef(false);

    const apply = (value) => {
        turn.current = value;
        svgRef.current?.style.setProperty("--turn", `${value}deg`);
    };

    useEffect(() => () => cancelAnimationFrame(spin.current), []);

    const pointerAngle = (event) => {
        const box = svgRef.current.getBoundingClientRect();
        return (Math.atan2(event.clientY - (box.top + box.height / 2), event.clientX - (box.left + box.width / 2)) * 180) / Math.PI;
    };

    const onPointerDown = (event) => {
        if (event.button !== 0) return;
        cancelAnimationFrame(spin.current);
        drag.current = { start: pointerAngle(event), from: turn.current, last: turn.current, time: performance.now(), velocity: 0, moved: false, x: event.clientX, y: event.clientY, id: event.pointerId };
    };

    const onPointerMove = (event) => {
        const state = drag.current;
        if (!state || state.id !== event.pointerId) return;
        if (!state.moved) {
            if (Math.hypot(event.clientX - state.x, event.clientY - state.y) < 5) return;
            state.moved = true;
            try {
                svgRef.current.setPointerCapture(event.pointerId);
            } catch {
                /* pointer already gone */
            }
        }
        let delta = pointerAngle(event) - state.start;
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        const next = state.from + delta;
        const now = performance.now();
        state.velocity = (next - state.last) / Math.max(1, now - state.time);
        state.last = next;
        state.time = now;
        apply(next);
    };

    const onPointerUp = (event) => {
        const state = drag.current;
        if (!state || state.id !== event.pointerId) return;
        drag.current = null;
        if (!state.moved) return;
        swallow.current = true;
        // momentum, eased to a stop (Full)
        if (tier === "full" && Math.abs(state.velocity) > 0.02) {
            let velocity = state.velocity * 16;
            const glide = () => {
                velocity *= 0.94;
                apply(turn.current + velocity);
                if (Math.abs(velocity) > 0.05) spin.current = requestAnimationFrame(glide);
            };
            spin.current = requestAnimationFrame(glide);
        }
    };

    const onKeyDown = (event) => {
        const step = { ArrowLeft: -10, ArrowUp: -10, ArrowRight: 10, ArrowDown: 10 }[event.key];
        if (step === undefined) return;
        event.preventDefault();
        apply(turn.current + step);
    };

    const hotStar = stars.find((star) => star.project.id === hot);
    const related = hotStar ? stars.filter((star) => star !== hotStar && sharedTechs(hotStar.project, star.project).length > 0) : [];
    const lit = new Set([hot, ...related.map((star) => star.project.id)]);

    return (
        <svg
            ref={svgRef}
            className={`sc-wheel-svg${hot ? " has-hot" : ""}`}
            viewBox="0 0 1000 1000"
            role="group"
            aria-label="The star wheel. Drag it, or use the arrow keys, to turn it."
            tabIndex={0}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
                drag.current = null;
            }}
            onClickCapture={(event) => {
                if (swallow.current) {
                    swallow.current = false;
                    event.stopPropagation();
                    event.preventDefault();
                }
            }}
            onKeyDown={onKeyDown}
        >
            <defs>
                <radialGradient id="sc-glow">
                    <stop offset="0" stopColor="#FFF6DF" stopOpacity="0.9" />
                    <stop offset="0.35" stopColor="#D8B46A" stopOpacity="0.35" />
                    <stop offset="1" stopColor="#D8B46A" stopOpacity="0" />
                </radialGradient>
            </defs>
            <g className="sc-disc">
                <circle cx="500" cy="500" r="470" className="sc-disc-face" />
                <circle cx="500" cy="500" r="300" className="sc-grid-line" />
                <circle cx="500" cy="500" r="160" className="sc-grid-line" />
                {Array.from({ length: 12 }, (_, i) => (
                    <line key={i} x1="500" y1="500" x2={500 + 410 * Math.sin((i * Math.PI) / 6)} y2={500 - 410 * Math.cos((i * Math.PI) / 6)} className="sc-grid-line" />
                ))}
                <CalendarRing />
                {hotStar &&
                    related.map((star) => (
                        <line key={star.project.id} x1={hotStar.x} y1={hotStar.y} x2={star.x} y2={star.y} className="sc-constellation" />
                    ))}
                {stars.map((star) => {
                    const r = SIZE[star.magnitude];
                    const on = !hot || lit.has(star.project.id);
                    return (
                        <g
                            key={star.project.id}
                            className={`sc-star is-mag-${star.magnitude}${on ? "" : " is-dim"}`}
                            role="button"
                            tabIndex={0}
                            aria-label={`${star.project.name}, ${STATE[projectFacts(star.project).statusKey]}. Open its entry`}
                            onMouseEnter={() => setHot(star.project.id)}
                            onMouseLeave={() => setHot(null)}
                            onFocus={() => setHot(star.project.id)}
                            onBlur={() => setHot(null)}
                            onClick={() => onOpen(star.project)}
                            onKeyDown={(event) => {
                                if (event.key === "Enter" || event.key === " ") {
                                    event.preventDefault();
                                    onOpen(star.project);
                                }
                            }}
                        >
                            <circle cx={star.x} cy={star.y} r={r * 3.4} fill="url(#sc-glow)" className="sc-star-glow" />
                            {star.magnitude === 1 && (
                                <path d={`M${star.x - r * 2.6} ${star.y}H${star.x + r * 2.6}M${star.x} ${star.y - r * 2.6}V${star.y + r * 2.6}`} className="sc-spike" />
                            )}
                            <circle cx={star.x} cy={star.y} r={r} className="sc-star-dot" />
                            <circle cx={star.x} cy={star.y} r={r + 12} className="sc-star-focus" />
                            <g className="sc-label" style={{ transformOrigin: `${star.x}px ${star.y}px` }}>
                                <text x={star.x} y={star.index % 3 === 1 ? star.y - r - 18 : star.y + r + 30} className="sc-star-name">
                                    {star.project.name}
                                </text>
                            </g>
                        </g>
                    );
                })}
            </g>
            <circle cx="500" cy="500" r="486" className="sc-rim" />
        </svg>
    );
}


/* ---------- the catalogue entry ---------- */

function Entry({ project, number, onClose }) {
    const facts = projectFacts(project);
    return (
        <div className="sc-entry">
            <header className="sc-entry-head">
                <h2 className="sc-engraved">{project.name}</h2>
                <p className="sc-muted">
                    <span className="sc-entry-no">{catalogueNo(number)}</span> · {project.type} · {STATE[facts.statusKey]}
                </p>
            </header>
            <p className="sc-lede">{facts.summary}</p>
            {facts.shots.length > 0 && (
                <ul className="sc-plates" aria-label={`${project.name}, plates`}>
                    {facts.shots.map((shot, index) => (
                        <li key={shot}>
                            <ShapedImg src={sizedImage(shot, 900)} alt={`${project.name}, plate ${index + 1}`} loading="lazy" />
                        </li>
                    ))}
                </ul>
            )}
            <div className="sc-entry-text">
                {facts.sections.flatMap((section) => section.texts).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                ))}
                {Object.entries(NOTE_TITLES).map(
                    ([kind, title]) =>
                        facts.notes[kind].length > 0 && (
                            <section key={kind}>
                                <h3>{title}</h3>
                                {facts.notes[kind].map((note, index) => (
                                    <p key={index}>{note}</p>
                                ))}
                            </section>
                        ),
                )}
            </div>
            {facts.techs.length > 0 && (
                <p className="sc-small">
                    <b>Composition:</b> {facts.techs.join(", ")}
                </p>
            )}
            {facts.links.length > 0 && (
                <p className="sc-links">
                    {facts.links.map((link) => (
                        <a key={link.kind} href={link.href} target="_blank" rel="noreferrer">
                            {link.label} ↗
                        </a>
                    ))}
                </p>
            )}
            <button type="button" className="sc-close" onClick={onClose}>
                Close the entry
            </button>
        </div>
    );
}


/* ---------- pages ---------- */

// the journey, as dated entries in the observer's log
function Entries({ journey }) {
    return (
        <ol className="sc-entries">
            {journey.map((entry) => (
                <li key={entry.id}>
                    <span className="sc-entry-year">{entry.year}</span>
                    <span>
                        <b>{entry.title}.</b> {entry.description}
                    </span>
                </li>
            ))}
        </ol>
    );
}

// the skills, as the observatory's instruments
function Instruments({ skills }) {
    return (
        <dl className="sc-instruments">
            {skills.map((skill) => (
                <div key={skill.id}>
                    <dt>{skill.name}</dt>
                    <dd>{skill.items.join(", ")}</dd>
                </div>
            ))}
        </dl>
    );
}

function Observatory() {
    const { content, tier } = usePlay();
    const href = usePageHref();
    const ringRef = useRef(null);
    const [held, setHeld] = useState(false);
    useScrollTurn(ringRef, tier === "full");
    const { hero, bio, featured, skills, journey, contacts } = content;
    const bright = [featured.feature, featured.side, ...featured.row].filter(Boolean);
    const faint = featured.also.filter(Boolean);
    const email = contacts.find((link) => String(link.href).startsWith("mailto:"));
    const numbers = new Map(content.projects.map((project, index) => [project.id, index]));

    return (
        <>
            <section className="sc-hero" aria-labelledby="sc-name">
                <div className="sc-hero-text">
                    <h1 id="sc-name" className="sc-engraved sc-name">
                        {hero.name}
                    </h1>
                    <p className="sc-role">{hero.role}</p>
                    <p className="sc-lede">{hero.description}</p>
                    {bio && <p className="sc-muted">{bio}</p>}
                    <p>
                        <PageLink to="projects" className="sc-cta">
                            Consult the star chart →
                        </PageLink>
                    </p>
                </div>
                <div className="sc-window">
                    <Sky held={held} />
                    <svg ref={ringRef} className="sc-window-ring" viewBox="0 0 1000 1000" aria-hidden="true">
                        <g className="sc-turning">
                            <CalendarRing />
                        </g>
                        <circle cx="500" cy="500" r="486" className="sc-rim" />
                    </svg>
                    {tier === "full" && (
                        <button type="button" className="sc-hold" aria-pressed={held} onClick={() => setHeld((value) => !value)}>
                            {held ? "Turn the sky" : "Hold the sky"}
                        </button>
                    )}
                </div>
            </section>
            <section className="sc-section" aria-labelledby="sc-bright">
                <h2 id="sc-bright" className="sc-engraved">
                    The brightest stars
                </h2>
                <ol className="sc-bright">
                    {bright.map((project) => {
                        const facts = projectFacts(project);
                        return (
                            <li key={project.id}>
                                <Link to={href("projects", { p: project.slug })}>
                                    <span className="sc-bright-no">{catalogueNo(numbers.get(project.id) ?? 0)}</span>
                                    <span className="sc-bright-name">{project.name}</span>
                                    <span className="sc-muted">{project.type}</span>
                                    <span className={`sc-mag is-mag-${MAGNITUDE[facts.statusKey]}`}>{STATE[facts.statusKey]}</span>
                                </Link>
                            </li>
                        );
                    })}
                </ol>
                {faint.length > 0 && (
                    <p className="sc-faint">
                        <b>Fainter stars</b>
                        {faint.map((project) => (
                            <Link key={project.id} to={href("projects", { p: project.slug })}>
                                <span className="sc-faint-no">{catalogueNo(numbers.get(project.id) ?? 0)}</span> {project.name}
                            </Link>
                        ))}
                    </p>
                )}
            </section>

            <div className="sc-pair">
                {skills.length > 0 && (
                    <section className="sc-section" aria-labelledby="sc-instr-h">
                        <h2 id="sc-instr-h" className="sc-engraved">
                            Instruments
                        </h2>
                        <Instruments skills={skills} />
                    </section>
                )}
                {journey.length > 0 && (
                    <section className="sc-section" aria-labelledby="sc-obs-h">
                        <h2 id="sc-obs-h" className="sc-engraved">
                            The observer's log
                        </h2>
                        <Entries journey={journey} />
                    </section>
                )}
            </div>

            <section className="sc-section sc-signal" aria-labelledby="sc-tx-h">
                <h2 id="sc-tx-h" className="sc-engraved">
                    Transmit to the observatory
                </h2>
                <p className="sc-muted">Send a message up to the dome. The reply comes back by email.</p>
                <p className="sc-signal-ways">
                    <PageLink to="contact" className="sc-cta">
                        Transmit →
                    </PageLink>
                    {email && <a href={email.href}>{email.value || email.label}</a>}
                </p>
            </section>
        </>
    );
}

function Chart({ onOpen }) {
    const { content } = usePlay();
    const [hot, setHot] = useState(null);
    const stars = placeStars(content.projects);
    const hotStar = stars.find((star) => star.project.id === hot);
    const related = hotStar ? stars.filter((star) => star !== hotStar && sharedTechs(hotStar.project, star.project).length > 0) : [];

    return (
        <>
            <header className="sc-head">
                <h1 className="sc-engraved">The star chart</h1>
                <p className="sc-muted">
                    Every project is a star. Drag the wheel to turn it; point at a star and its constellation joins the projects that share its technologies. Brightness
                    follows the work: magnitude 1 is finished, 2 in progress, 3 planned.
                </p>
            </header>
            <div className="sc-chart-layout">
                <figure className="sc-chart">
                    <Planisphere stars={stars} hot={hot} setHot={setHot} onOpen={onOpen} />
                    <figcaption aria-live="polite">
                        {hotStar
                            ? related.length
                                ? `${hotStar.project.name} joins ${related.length} ${related.length === 1 ? "star" : "stars"}: ${related
                                      .map((star) => `${star.project.name} (${sharedTechs(hotStar.project, star.project).slice(0, 2).join(", ")})`)
                                      .join("; ")}.`
                                : `${hotStar.project.name} stands alone: no technology shared with another star.`
                            : "Point at a star to draw its constellation."}
                    </figcaption>
                </figure>
                <table className="sc-catalogue">
                    <caption className="sc-engraved">Star catalogue</caption>
                    <thead>
                        <tr>
                            <th scope="col">No.</th>
                            <th scope="col">Star</th>
                            <th scope="col">Mag.</th>
                        </tr>
                    </thead>
                    <tbody>
                        {stars.map((star) => (
                            <tr key={star.project.id} className={hot === star.project.id ? "is-hot" : undefined} onMouseEnter={() => setHot(star.project.id)} onMouseLeave={() => setHot(null)}>
                                <td className="sc-cat-no">{catalogueNo(star.index)}</td>
                                <td>
                                    <button type="button" onClick={() => onOpen(star.project)} onFocus={() => setHot(star.project.id)} onBlur={() => setHot(null)}>
                                        {star.project.name}
                                    </button>
                                    <span className="sc-muted">{star.project.type}</span>
                                </td>
                                <td className="sc-cat-mag">{star.magnitude}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}

function Charted() {
    const { content } = usePlay();
    return (
        <>
            <header className="sc-head">
                <h1 className="sc-engraved">Charted objects</h1>
                <p className="sc-muted">Certificates, catalogued like objects in the sky. Each can be checked where it was issued.</p>
            </header>
            <ul className="sc-objects">
                {content.certificates.map((certificate, index) => (
                    <li key={certificate.id} className="sc-object">
                        <p className="sc-object-no" aria-hidden="true">
                            {roman(index + 1)}
                        </p>
                        {certificate.src && <img src={certificate.src} alt={`${certificate.title} certificate`} loading="lazy" />}
                        <h2>{certificate.title}</h2>
                        <p className="sc-muted">
                            Object {roman(index + 1)} · issued by {certificate.issuer}
                        </p>
                        {certificate.verifyUrl && (
                            <a href={certificate.verifyUrl} target="_blank" rel="noreferrer">
                                Verify ↗
                            </a>
                        )}
                    </li>
                ))}
            </ul>
        </>
    );
}

function ObserversLog() {
    const { content } = usePlay();
    const { hero, about, journey, skills, awards, hobbies, photos } = content;
    return (
        <section className="sc-log" aria-labelledby="sc-log-h">
            <figure className="sc-observer">
                <img src={photos.portrait} alt={`Portrait of ${hero.name}`} />
                <figcaption>{hero.name}</figcaption>
            </figure>
            <div className="sc-log-text">
                <h1 id="sc-log-h" className="sc-engraved">
                    The observer's log
                </h1>
                <p className="sc-lede">{about.title}</p>
                <p>{about.description}</p>
                {journey.length > 0 && <Entries journey={journey} />}
                {skills.length > 0 && (
                    <>
                        <h2 className="sc-engraved">Instruments</h2>
                        <Instruments skills={skills} />
                    </>
                )}
                {(awards.length > 0 || hobbies.length > 0) && (
                    <p className="sc-small">
                        {awards.length > 0 && (
                            <>
                                <b>Recognitions:</b> {awards.map((award) => award.title).join("; ")}.{" "}
                            </>
                        )}
                        {hobbies.length > 0 && (
                            <>
                                <b>On cloudy nights:</b> {hobbies.map((hobby) => hobby.title).join(", ")}.
                            </>
                        )}
                    </p>
                )}
            </div>
        </section>
    );
}

function Transmit() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-spatial");
    return (
        <>
            <header className="sc-head">
                <h1 className="sc-engraved">Transmit to the observatory</h1>
                <p className="sc-muted">Send a message up to the dome. The reply comes back by email.</p>
            </header>
            <div className="sc-transmit">
                <form className="sc-form" onSubmit={submit}>
                    <input {...trap} />
                    {[
                        ["name", "Your name", "name", "text"],
                        ["email", "Your email", "email", "email"],
                        ["subject", "Subject", "off", "text"],
                    ].map(([key, label, auto, type]) => (
                        <label key={key}>
                            <span>{label}</span>
                            <input name={key} type={type} autoComplete={auto} required maxLength={key === "email" ? 320 : 300} value={form[key]} onChange={set(key)} />
                        </label>
                    ))}
                    <label>
                        <span>Message</span>
                        <textarea name="message" required maxLength={8000} rows={6} value={form.message} onChange={set("message")} />
                    </label>
                    <div className="sc-send">
                        <button type="submit" disabled={sending}>
                            {sending ? "Transmitting…" : "Transmit"}
                        </button>
                        <p role="status" aria-live="polite">
                            {status.text}
                        </p>
                    </div>
                </form>
                <div className="sc-channels">
                    <h2 className="sc-engraved">Channels</h2>
                    <ul>
                        {content.contacts.map((link) => (
                            <li key={link.id}>
                                <span>{link.label}</span>
                                <a href={link.href} {...(String(link.href).startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })}>
                                    {link.value || link.label}
                                </a>
                            </li>
                        ))}
                        <li>
                            <span>Résumé</span>
                            <a href={content.resumeHref} download>
                                Download the PDF
                            </a>
                        </li>
                    </ul>
                    {content.photos.contact && (
                        <figure className="sc-field">
                            <img src={content.photos.contact} alt={`${content.hero.name} on a mountain summit`} loading="lazy" />
                            <figcaption>In the field</figcaption>
                        </figure>
                    )}
                </div>
            </div>
        </>
    );
}


const PAGES = { home: Observatory, projects: Chart, certificates: Charted, about: ObserversLog, contact: Transmit };

function StarChart({ page }) {
    const { content } = usePlay();
    const [params] = useSearchParams();
    const [open, setOpen] = useState(() => (page === "projects" ? content.projects.find((project) => project.slug === params.get("p")) || null : null));
    const close = useCallback(() => setOpen(null), []);
    const Page = PAGES[page] || Observatory;
    const number = open ? content.projects.findIndex((project) => project.id === open.id) : 0;

    return (
        <div className="sc">
            <header className="sc-top">
                <PageLink to="home" className="sc-logo">
                    <span className="sc-logo-star" aria-hidden="true">
                        ✦
                    </span>
                    {content.hero.name}
                </PageLink>
                <nav className="sc-nav" aria-label="Pages">
                    {NAV.map((item) => (
                        <PageLink key={item.id} to={item.id}>
                            {item.label}
                        </PageLink>
                    ))}
                </nav>
            </header>
            <main className="sc-main">
                <Page onOpen={setOpen} />
            </main>
            <footer className="sc-foot">
                <p>Charted by {content.hero.name}. Clear skies.</p>
            </footer>
            <PlayDialog open={Boolean(open)} onClose={close} label={open ? `${open.name}, catalogue entry` : "Catalogue entry"} className="sc-dialog">
                {open && <Entry project={open} number={number} onClose={close} />}
            </PlayDialog>
        </div>
    );
}

export default StarChart;
