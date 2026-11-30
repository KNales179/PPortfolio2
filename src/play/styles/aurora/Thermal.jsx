import { useCallback, useEffect, useRef, useState } from "react";

import { usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import PlayDialog from "../../kit/PlayDialog";
import { projectFacts, sizedImage } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";
import { useIsLight } from "../../kit/luminance";

import "@fontsource/b612/400.css";
import "@fontsource/b612/700.css";
import "@fontsource/b612-mono/400.css";
import "./thermal.css";

// ============================================================
// THERMAL (`aurora`): a heat camera
// ============================================================
//
// The site seen through a thermal camera, so the gradients have
// a reason. Dark is the ironbow false-colour palette; light is
// the camera's real black-hot greyscale mode. Screens are run
// through an SVG gradient map; B612 (made for cockpit displays)
// sets the on-screen readouts.
//
// Status is temperature: finished work runs hot, work in
// progress is warm, plans are cold.
//
// Signature: the cursor gives off heat (a bloom follows it, and
// a spot meter reads what's under it), and a frame warms up while
// you point at it or focus it, its readout climbing.
// ============================================================

const BASE = { complete: 36.6, incomplete: 31.2, planned: 24.4 };
const WORD = { complete: "hot", incomplete: "warm", planned: "cold" };
const RANGE = { min: 18, max: 40 };
const AMBIENT = 21.5;

const IRONBOW = [[0, 0, 4], [32, 12, 74], [107, 31, 122], [182, 49, 106], [232, 88, 46], [251, 155, 30], [252, 211, 77], [255, 251, 230]];

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const heat01 = (temp) => clamp((temp - RANGE.min) / (RANGE.max - RANGE.min));

const ironbow = (x) => {
    const at = clamp(x) * (IRONBOW.length - 1);
    const i = Math.min(IRONBOW.length - 2, Math.floor(at));
    const t = at - i;
    const [a, b] = [IRONBOW[i], IRONBOW[i + 1]];
    return `rgb(${a.map((channel, k) => Math.round(channel + (b[k] - channel) * t)).join(" ")})`;
};

// black-hot: hotter is darker
const blackhot = (x) => {
    const grey = Math.round(232 - clamp(x) * 214);
    return `rgb(${grey} ${grey} ${grey})`;
};

const SECTIONS = [
    { id: "home", label: "Live" },
    { id: "projects", label: "Frames" },
    { id: "certificates", label: "Calibration" },
    { id: "about", label: "Subject" },
    { id: "contact", label: "Report" },
];


/* ---------- heat ---------- */

// A frame's temperature: it climbs while pointed at or focused and
// settles back after. Paints its own colours into CSS variables.
function useWarmth(base, mode, tier) {
    const ref = useRef(null);
    const [temp, setTemp] = useState(base);
    const target = useRef(base);
    const current = useRef(base);
    const frame = useRef(0);

    const paint = useCallback(
        (value) => {
            const element = ref.current;
            if (!element) return;
            const x = heat01(value);
            const colour = mode === "dark" ? ironbow : blackhot;
            element.style.setProperty("--core", colour(x));
            element.style.setProperty("--mid", colour(x - 0.22));
            element.style.setProperty("--edge", colour(x - 0.5));
        },
        [mode],
    );

    useEffect(() => {
        paint(current.current);
    }, [paint]);

    useEffect(() => () => cancelAnimationFrame(frame.current), []);

    const settle = useCallback(() => {
        cancelAnimationFrame(frame.current);
        if (tier === "none") {
            current.current = target.current;
            setTemp(target.current);
            paint(target.current);
            return;
        }
        const step = () => {
            const gap = target.current - current.current;
            current.current = Math.abs(gap) < 0.05 ? target.current : current.current + gap * 0.09;
            setTemp(current.current);
            paint(current.current);
            if (current.current !== target.current) frame.current = requestAnimationFrame(step);
        };
        frame.current = requestAnimationFrame(step);
    }, [paint, tier]);

    const warm = useCallback(() => {
        target.current = base + 2.8;
        settle();
    }, [base, settle]);

    const cool = useCallback(() => {
        target.current = base;
        settle();
    }, [base, settle]);

    return { ref, temp, warm, cool };
}

const fmt = (temp) => `${temp.toFixed(1)}°C`;


/* ---------- pieces ---------- */

function Frame({ project, onOpen, compact = false }) {
    const { mode, tier } = usePlay();
    const facts = projectFacts(project);
    const base = BASE[facts.statusKey];
    const { ref, temp, warm, cool } = useWarmth(base, mode, tier);
    const [light, onLoad] = useIsLight();

    return (
        <article className={`th-item${compact ? " is-compact" : ""}`}>
            <button
                ref={ref}
                type="button"
                className="th-frame"
                data-temp={temp.toFixed(1)}
                onPointerEnter={warm}
                onPointerLeave={cool}
                onFocus={warm}
                onBlur={cool}
                onClick={() => onOpen(project)}
                aria-label={`${project.name}, ${WORD[facts.statusKey]} at ${fmt(base)}. Hold the frame`}
            >
                {facts.cover ? (
                    <img
                        className="th-img"
                        src={sizedImage(facts.cover, 900)}
                        alt=""
                        loading="lazy"
                        crossOrigin="anonymous"
                        onLoad={onLoad}
                        data-invert={light ? "" : undefined}
                    />
                ) : (
                    <span className="th-img th-blank" aria-hidden="true" />
                )}
                <span className="th-glow" aria-hidden="true" />
                <span className="th-osd" aria-hidden="true">
                    <span>Sp1</span>
                    <b>{fmt(temp)}</b>
                </span>
                <span className="th-cross" aria-hidden="true" />
            </button>
            <div className="th-cap">
                <h3>{project.name}</h3>
                <p>{project.type}</p>
                <p className="th-cap-heat">
                    <span className={`th-dot is-${facts.statusKey}`} aria-hidden="true" />
                    {WORD[facts.statusKey]}, {fmt(base)} · {facts.statusLabel.toLowerCase()}
                </p>
            </div>
        </article>
    );
}

function ScaleBar() {
    return (
        <div className="th-scale" aria-hidden="true">
            <span>{RANGE.max.toFixed(1)}</span>
            <i />
            <span>{RANGE.min.toFixed(1)}</span>
        </div>
    );
}

// The viewfinder furniture, plus the cursor's heat and spot meter.
function Viewfinder({ page }) {
    const { mode, tier } = usePlay();
    const bloomRef = useRef(null);
    const spotRef = useRef(null);
    const readRef = useRef(null);
    const [clock, setClock] = useState(() => new Date());
    const live = tier === "full";

    useEffect(() => {
        const timer = window.setInterval(() => setClock(new Date()), 15000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!live) return undefined;
        let frame = 0;
        let last = null;
        const paint = () => {
            frame = 0;
            if (!last) return;
            const { clientX: x, clientY: y } = last;
            if (bloomRef.current) bloomRef.current.style.transform = `translate(${x}px, ${y}px)`;
            if (spotRef.current) spotRef.current.style.transform = `translate(${x}px, ${y}px)`;
            const under = document.elementFromPoint(x, y)?.closest?.("[data-temp]");
            const reading = under ? Number(under.dataset.temp) : AMBIENT + Math.sin(x * 0.013 + y * 0.007) * 0.6;
            if (readRef.current) readRef.current.textContent = fmt(reading);
        };
        const move = (event) => {
            if (event.pointerType !== "mouse") return;
            last = event;
            document.documentElement.dataset.thPointer = "on";
            if (!frame) frame = requestAnimationFrame(paint);
        };
        const leave = () => {
            delete document.documentElement.dataset.thPointer;
        };
        // a resting pointer keeps reading, so a warming frame shows its climb
        const tick = window.setInterval(() => {
            if (last && !frame) frame = requestAnimationFrame(paint);
        }, 120);
        window.addEventListener("pointermove", move, { passive: true });
        document.addEventListener("pointerleave", leave);
        return () => {
            window.clearInterval(tick);
            cancelAnimationFrame(frame);
            window.removeEventListener("pointermove", move);
            document.removeEventListener("pointerleave", leave);
            delete document.documentElement.dataset.thPointer;
        };
    }, [live]);

    const label = SECTIONS.find((section) => section.id === page)?.label || "Live";

    return (
        <div className="th-vf" aria-hidden="true">
            <span className="th-corner is-tl" />
            <span className="th-corner is-tr" />
            <span className="th-corner is-bl" />
            <span className="th-corner is-br" />
            <p className="th-vf-top">
                <span>IR</span>
                <span>ε 0.95</span>
                <span>{mode === "dark" ? "IRONBOW" : "BLACK-HOT"}</span>
            </p>
            <p className="th-vf-right">
                <span>{clock.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>
                <span className="th-battery">
                    <i />
                </span>
            </p>
            <p className="th-vf-bottom">MODE: {label.toUpperCase()}</p>
            <ScaleBar />
            {live && (
                <>
                    <span ref={bloomRef} className="th-bloom" />
                    <span ref={spotRef} className="th-spot">
                        <span className="th-spot-cross" />
                        <span className="th-spot-read">
                            Sp1 <b ref={readRef}>{fmt(AMBIENT)}</b>
                        </span>
                    </span>
                </>
            )}
        </div>
    );
}


/* ---------- hold (a frame, frozen) ---------- */

function Hold({ project, onClose }) {
    const facts = projectFacts(project);
    const [view, setView] = useState(0);
    const [light, onLoad] = useIsLight();
    const shots = facts.shots;
    const base = BASE[facts.statusKey];

    return (
        <div className="th-hold">
            <div className="th-hold-art">
                <p className="th-hold-badge">
                    <span aria-hidden="true">▮▮</span> HOLD
                </p>
                {shots.length > 0 ? (
                    <img className="th-img" crossOrigin="anonymous" onLoad={onLoad} data-invert={light ? "" : undefined} src={sizedImage(shots[view], 1400)} alt={`${project.name}, frame ${view + 1} of ${shots.length}, in false colour`} />
                ) : (
                    <span className="th-img th-blank" role="img" aria-label="No frame yet: the work is still cold" />
                )}
                <div className="th-hold-osd">
                    <span>Sp1 {fmt(base)}</span>
                    <span>
                        Max {fmt(base + 1.9)} · Min {fmt(AMBIENT)}
                    </span>
                    {shots.length > 1 && (
                        <span className="th-hold-nav">
                            <button type="button" onClick={() => setView((view - 1 + shots.length) % shots.length)} aria-label="Previous frame">
                                ◀
                            </button>
                            {view + 1}/{shots.length}
                            <button type="button" onClick={() => setView((view + 1) % shots.length)} aria-label="Next frame">
                                ▶
                            </button>
                        </span>
                    )}
                </div>
            </div>
            <div className="th-hold-text">
                <h2>{project.name}</h2>
                <p className="th-hold-type">
                    {project.type} · {WORD[facts.statusKey]}, {fmt(base)}
                </p>
                <p className="th-lede">{facts.summary}</p>
                {facts.sections.flatMap((section) => section.texts).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                ))}
                {Object.entries({ learned: "Learned", challenges: "Hot spots", technical: "How it runs", reflection: "Reflection" }).map(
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
                {facts.techs.length > 0 && <p className="th-mono">{facts.techs.join(" · ")}</p>}
                {facts.links.length > 0 && (
                    <p className="th-links">
                        {facts.links.map((link) => (
                            <a key={link.kind} href={link.href} target="_blank" rel="noreferrer">
                                {link.label} ↗
                            </a>
                        ))}
                    </p>
                )}
            </div>
            <button type="button" className="th-close" onClick={onClose}>
                Release
            </button>
        </div>
    );
}


/* ---------- pages ---------- */

function Live({ onOpen }) {
    const { content } = usePlay();
    const { hero, bio, featured, projects, skills, journey, contacts } = content;
    const lead = [featured.feature, featured.side, ...featured.row].filter(Boolean);
    const rest = featured.also.filter(Boolean);
    const email = contacts.find((link) => String(link.href).startsWith("mailto:"));
    const counts = { complete: 0, incomplete: 0, planned: 0 };
    for (const project of projects) counts[projectFacts(project).statusKey] += 1;

    return (
        <>
            <section className="th-hero">
                <div className="th-scene">
                    <h1 className="th-name">
                        <span>{hero.name}</span>
                    </h1>
                    <p className="th-role">{hero.role}</p>
                    <span className="th-hero-spot" aria-hidden="true">
                        <span className="th-spot-cross" />
                        <span className="th-spot-read">
                            Sp1 <b>36.6°C</b>
                        </span>
                    </span>
                </div>
                <div className="th-intro">
                    <p>{hero.description}</p>
                    {bio && <p className="th-muted">{bio}</p>}
                </div>
            </section>

            <section className="th-block" aria-labelledby="th-inframe">
                <header className="th-block-head">
                    <h2 id="th-inframe">In frame</h2>
                    <PageLink to="projects">All frames →</PageLink>
                </header>
                <div className="th-grid is-three">
                    {lead.map((project) => (
                        <Frame key={project.id} project={project} onOpen={onOpen} compact />
                    ))}
                </div>
            </section>

            <section className="th-block th-legend" aria-labelledby="th-legend">
                <h2 id="th-legend">Reading the heat</h2>
                <ul>
                    {["complete", "incomplete", "planned"].map((status) => (
                        <li key={status}>
                            <span className={`th-swatch is-${status}`} aria-hidden="true" />
                            <b>{fmt(BASE[status])}</b> {WORD[status]}: {counts[status]} {status === "complete" ? "finished" : status === "incomplete" ? "in progress" : "planned"}
                        </li>
                    ))}
                </ul>
                <p className="th-muted">Finished work runs hot. Work in progress is warming up. Plans are still cold. Point at a frame and it warms.</p>
            </section>

            {rest.length > 0 && (
                <section className="th-block" aria-labelledby="th-range">
                    <h2 id="th-range">Also in range</h2>
                    <ul className="th-range">
                        {rest.map((project) => (
                            <li key={project.id}>
                                <button type="button" onClick={() => onOpen(project)}>
                                    <span className={`th-swatch is-${projectFacts(project).statusKey}`} aria-hidden="true" />
                                    <b>{project.name}</b>
                                    <span className="th-muted">{project.type}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <div className="th-pair">
                {skills.length > 0 && (
                    <section className="th-block" aria-labelledby="th-cal-h">
                        <h2 id="th-cal-h">Calibrated range</h2>
                        <dl className="th-record">
                            {skills.map((skill) => (
                                <div key={skill.id}>
                                    <dt>{skill.name}</dt>
                                    <dd>{skill.items.join(", ")}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                )}
                {journey.length > 0 && (
                    <section className="th-block" aria-labelledby="th-log-h">
                        <h2 id="th-log-h">Log</h2>
                        <ol className="th-log">
                            {journey.map((entry) => (
                                <li key={entry.id}>
                                    <span className="th-mono">{entry.year}</span>
                                    <b>{entry.title}</b>
                                    <p>{entry.description}</p>
                                </li>
                            ))}
                        </ol>
                    </section>
                )}
            </div>

            <section className="th-block" aria-labelledby="th-report-h">
                <h2 id="th-report-h">File a report</h2>
                <p className="th-muted">Send a message to the operator; the reply comes by email.</p>
                <p className="th-report-ways">
                    <PageLink to="contact">Write a report →</PageLink>
                    {email && <a href={email.href}>{email.value || email.label}</a>}
                </p>
            </section>
        </>
    );
}

function Frames({ onOpen }) {
    const { content } = usePlay();
    const order = { complete: 0, incomplete: 1, planned: 2 };
    const sorted = [...content.projects].sort((a, b) => order[projectFacts(a).statusKey] - order[projectFacts(b).statusKey]);

    return (
        <>
            <header className="th-page-head">
                <h1>Frames</h1>
                <p>{content.projects.length} captures, hottest first. Select one to hold the frame and read it.</p>
            </header>
            <div className="th-grid">
                {sorted.map((project) => (
                    <Frame key={project.id} project={project} onOpen={onOpen} />
                ))}
            </div>
        </>
    );
}

function Calibration() {
    const { content } = usePlay();
    return (
        <>
            <header className="th-page-head">
                <h1>Calibration</h1>
                <p>Certificates on file. Each one traces back to its issuer.</p>
            </header>
            <ul className="th-certs">
                {content.certificates.map((certificate, index) => (
                    <li key={certificate.id}>
                        {certificate.src && <img className="th-img" src={certificate.src} alt={`${certificate.title} certificate, in false colour`} loading="lazy" />}
                        <dl className="th-record">
                            <div>
                                <dt>Record</dt>
                                <dd className="th-mono">CAL-{String(index + 1).padStart(3, "0")}</dd>
                            </div>
                            <div>
                                <dt>Certificate</dt>
                                <dd>{certificate.title}</dd>
                            </div>
                            <div>
                                <dt>Issued by</dt>
                                <dd>{certificate.issuer}</dd>
                            </div>
                            {certificate.verifyUrl && (
                                <div>
                                    <dt>Traceable to</dt>
                                    <dd>
                                        <a href={certificate.verifyUrl} target="_blank" rel="noreferrer">
                                            the issuer's record ↗
                                        </a>
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </li>
                ))}
            </ul>
        </>
    );
}

function Subject() {
    const { content } = usePlay();
    const { hero, about, journey, skills, awards, hobbies, strengths, photos } = content;

    return (
        <>
            <header className="th-page-head">
                <h1>Subject</h1>
            </header>
            <div className="th-subject">
                <figure className="th-portrait">
                    <img className="th-img" src={photos.portrait} alt={`Portrait of ${hero.name}, in false colour`} />
                    <figcaption className="th-mono">
                        {hero.name.toUpperCase()} · ε 0.98 · Sp1 36.6°C
                    </figcaption>
                </figure>
                <div className="th-subject-text">
                    <p className="th-lede">{about.title}</p>
                    <p>{about.description}</p>

                    <h2>Log</h2>
                    <ol className="th-log">
                        {journey.map((entry) => (
                            <li key={entry.id}>
                                <span className="th-mono">{entry.year}</span>
                                <b>{entry.title}</b>
                                <p>{entry.description}</p>
                            </li>
                        ))}
                    </ol>

                    <h2>Strengths</h2>
                    <ul className="th-list">
                        {strengths.map((strength) => (
                            <li key={strength.id}>
                                <b>{strength.title}.</b> {strength.description}
                            </li>
                        ))}
                    </ul>

                    <h2>Calibrated range</h2>
                    <dl className="th-record">
                        {skills.map((skill) => (
                            <div key={skill.id}>
                                <dt>{skill.name}</dt>
                                <dd>{skill.items.join(", ")}</dd>
                            </div>
                        ))}
                    </dl>

                    {awards.length > 0 && (
                        <>
                            <h2>Recognised</h2>
                            <ul className="th-list">
                                {awards.map((award) => (
                                    <li key={award.id}>
                                        <b>{award.title}</b> ({award.category}). {award.description}
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}

                    {hobbies.length > 0 && (
                        <p className="th-muted">
                            <b>Off the clock:</b> {hobbies.map((hobby) => hobby.title).join(", ")}.
                        </p>
                    )}
                </div>
            </div>
        </>
    );
}

function Report() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-aurora");

    return (
        <>
            <header className="th-page-head">
                <h1>Report</h1>
                <p>Send a reading. It goes straight to {content.hero.name.split(" ")[0]}, and the reply comes by email.</p>
            </header>
            <div className="th-report">
                <form className="th-form" onSubmit={submit}>
                    <input {...trap} />
                    <label>
                        <span>Operator</span>
                        <input name="name" autoComplete="name" required maxLength={200} value={form.name} onChange={set("name")} />
                    </label>
                    <label>
                        <span>Return channel (email)</span>
                        <input name="email" type="email" autoComplete="email" required maxLength={320} value={form.email} onChange={set("email")} />
                    </label>
                    <label>
                        <span>Subject</span>
                        <input name="subject" required maxLength={300} value={form.subject} onChange={set("subject")} />
                    </label>
                    <label>
                        <span>Reading</span>
                        <textarea name="message" required maxLength={8000} rows={6} value={form.message} onChange={set("message")} />
                    </label>
                    <div className="th-send">
                        <button type="submit" disabled={sending}>
                            {sending ? "Transmitting…" : "Transmit"}
                        </button>
                        <p role="status" aria-live="polite" className={status.type === "error" ? "is-error" : undefined}>
                            {status.text}
                        </p>
                    </div>
                </form>
                <div className="th-uplinks">
                    <h2>Uplinks</h2>
                    <dl className="th-record">
                        {content.contacts.map((link) => (
                            <div key={link.id}>
                                <dt>{link.label}</dt>
                                <dd>
                                    <a href={link.href} {...(String(link.href).startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })}>
                                        {link.value || link.label}
                                    </a>
                                </dd>
                            </div>
                        ))}
                        <div>
                            <dt>Spec sheet</dt>
                            <dd>
                                <a href={content.resumeHref} download>
                                    Résumé (PDF)
                                </a>
                            </dd>
                        </div>
                    </dl>
                    {content.photos.contact && (
                        <figure className="th-field-photo">
                            <img className="th-img" src={content.photos.contact} alt={`${content.hero.name} on a mountain summit, in false colour`} loading="lazy" />
                            <figcaption className="th-mono">FIELD CAPTURE · AMBIENT 19.0°C</figcaption>
                        </figure>
                    )}
                </div>
            </div>
        </>
    );
}


/* ---------- the camera ---------- */

const PAGES = { home: Live, projects: Frames, certificates: Calibration, about: Subject, contact: Report };

// The gradient maps every image runs through: ironbow and black-hot.
function Filters() {
    return (
        <svg className="th-defs" aria-hidden="true" focusable="false">
            <filter id="th-ironbow" colorInterpolationFilters="sRGB">
                <feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0" />
                <feComponentTransfer>
                    <feFuncR type="table" tableValues="0 0.125 0.42 0.714 0.91 0.984 0.988 1" />
                    <feFuncG type="table" tableValues="0 0.047 0.12 0.192 0.345 0.608 0.827 0.984" />
                    <feFuncB type="table" tableValues="0.016 0.29 0.478 0.416 0.18 0.118 0.302 0.902" />
                </feComponentTransfer>
            </filter>
            <filter id="th-ironbow-inv" colorInterpolationFilters="sRGB">
                <feColorMatrix type="matrix" values="-0.2126 -0.7152 -0.0722 0 1 -0.2126 -0.7152 -0.0722 0 1 -0.2126 -0.7152 -0.0722 0 1 0 0 0 1 0" />
                <feComponentTransfer>
                    <feFuncR type="table" tableValues="0 0.125 0.42 0.714 0.91 0.984 0.988 1" />
                    <feFuncG type="table" tableValues="0 0.047 0.12 0.192 0.345 0.608 0.827 0.984" />
                    <feFuncB type="table" tableValues="0.016 0.29 0.478 0.416 0.18 0.118 0.302 0.902" />
                </feComponentTransfer>
            </filter>
            <filter id="th-blackhot" colorInterpolationFilters="sRGB">
                <feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0" />
                <feComponentTransfer>
                    <feFuncR type="table" tableValues="0.93 0.07" />
                    <feFuncG type="table" tableValues="0.93 0.07" />
                    <feFuncB type="table" tableValues="0.93 0.07" />
                </feComponentTransfer>
            </filter>
        </svg>
    );
}

function Thermal({ page }) {
    const [hold, setHold] = useState(null);
    const Page = PAGES[page] || Live;
    const close = useCallback(() => setHold(null), []);

    return (
        <div className="th">
            <Filters />
            <header className="th-head">
                <PageLink to="home" className="th-brand">
                    <span className="th-brand-dot" aria-hidden="true" />
                    THERMAL / IVHEL NALES
                </PageLink>
                <nav aria-label="Camera modes">
                    {SECTIONS.map((section) => (
                        <PageLink key={section.id} to={section.id}>
                            {section.label}
                        </PageLink>
                    ))}
                </nav>
            </header>
            <main className="th-main">
                <Page onOpen={setHold} />
            </main>
            <footer className="th-foot">
                <p className="th-mono">
                    RANGE {RANGE.min.toFixed(1)}–{RANGE.max.toFixed(1)}°C · ε 0.95 · REFL 25.0°C
                </p>
                <nav aria-label="Camera modes, again">
                    {SECTIONS.map((section) => (
                        <PageLink key={section.id} to={section.id}>
                            {section.label}
                        </PageLink>
                    ))}
                </nav>
            </footer>
            <Viewfinder page={page} />
            <PlayDialog open={Boolean(hold)} onClose={close} label={hold ? `${hold.name}, held frame` : "Held frame"} className="th-dialog">
                {hold && <Hold project={hold} onClose={close} />}
            </PlayDialog>
        </div>
    );
}

export default Thermal;
