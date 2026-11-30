import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { usePageHref, usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import ShapedImg from "../../kit/ShapedImg";
import { projectFacts, sizedImage } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";

import "@fontsource/alfa-slab-one/400.css";
import "@fontsource/libre-caslon-text/400.css";
import "@fontsource/libre-caslon-text/400-italic.css";
import "@fontsource/libre-caslon-text/700.css";
import "./typecase.css";

// ============================================================
// TYPE CASE (`bento`): a letterpress printer's drawer
// ============================================================
//
// The home page is the drawer: oak compartments of different
// sizes holding the name in wood type, the featured work as cuts,
// the counts, the motto and the address. Pieces can be picked up
// and swapped between compartments, by pointer or keyboard, and
// the drawer remembers the arrangement. The proof beside it
// prints whatever order the drawer is in.
//
// Projects are sorts in a case: set one on the composing stick
// (drag it there, or click it) and its proof prints below.
//
// Motion tiers: Full tweens the lift and the swap; Light snaps;
// None is instant.
// ============================================================

const NAV = [
    { id: "home", label: "The drawer" },
    { id: "projects", label: "The case" },
    { id: "certificates", label: "Drying line" },
    { id: "about", label: "The proof" },
    { id: "contact", label: "The galley" },
];

const STORE = "play_typecase_drawer";
const STATE = { complete: "Printed", incomplete: "Composing", planned: "In the copy" };
const NOTE_TITLES = { learned: "What I learned", challenges: "Errata", technical: "How it works", reflection: "Colophon" };
const MOTION = { duration: 280, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" };

const sameSet = (a, b) => a.length === b.length && a.every((id) => b.includes(id));

const readDrawer = (ids) => {
    try {
        const saved = JSON.parse(window.localStorage.getItem(STORE) || "null");
        return Array.isArray(saved) && sameSet(saved, ids) ? saved : ids;
    } catch {
        return ids;
    }
};

const writeDrawer = (order) => {
    try {
        window.localStorage.setItem(STORE, JSON.stringify(order));
    } catch {
        /* private mode: the drawer just forgets */
    }
};


/* ---------- moving pieces ---------- */

// Animates every registered element from where it was to where it
// is now (Full tier), after the drawer re-renders.
function useFlip(enabled, deps) {
    const nodes = useRef(new Map());
    const before = useRef(null);
    const focusAfter = useRef(null);

    const register = useCallback(
        (id) => (node) => {
            if (node) nodes.current.set(id, node);
            else nodes.current.delete(id);
        },
        [],
    );

    const capture = () => {
        before.current = new Map([...nodes.current].map(([id, node]) => [id, node.getBoundingClientRect()]));
    };

    useLayoutEffect(() => {
        const previous = before.current;
        before.current = null;
        if (previous && enabled) {
            for (const [id, node] of nodes.current) {
                const from = previous.get(id);
                if (!from) continue;
                const to = node.getBoundingClientRect();
                const dx = from.left - to.left;
                const dy = from.top - to.top;
                if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
                    node.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], MOTION);
                }
            }
        }
        if (focusAfter.current) {
            nodes.current.get(focusAfter.current)?.querySelector(".ty-grip")?.focus();
            focusAfter.current = null;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);

    const focusLater = (id) => {
        focusAfter.current = id;
    };

    return { register, capture, focusLater };
}

// Pointer drag with a threshold, so a plain click still follows links.
// Touch starts only from the grip; a mouse can lift a piece anywhere.
function usePointerDrag({ findTarget, onDrop }) {
    const drag = useRef(null);
    const swallowClick = useRef(false);
    const [lifted, setLifted] = useState(null);
    const [over, setOver] = useState(null);

    const start = (event, id) => {
        if (event.button !== 0 || !event.isPrimary) return;
        const onGrip = Boolean(event.target.closest(".ty-grip"));
        if (event.pointerType !== "mouse" && !onGrip) return;
        if (!onGrip && event.target.closest("input, textarea")) return;
        drag.current = { id, x: event.clientX, y: event.clientY, node: event.currentTarget, pointerId: event.pointerId, moved: false, target: null };
    };

    const move = (event) => {
        const state = drag.current;
        if (!state || event.pointerId !== state.pointerId) return;
        const dx = event.clientX - state.x;
        const dy = event.clientY - state.y;
        if (!state.moved) {
            if (Math.hypot(dx, dy) < 6) return;
            state.moved = true;
            try {
                state.node.setPointerCapture(state.pointerId);
            } catch {
                /* the pointer is already gone; the drag still follows moves */
            }
            setLifted(state.id);
        }
        state.node.style.translate = `${dx}px ${dy}px`;
        const target = findTarget(document.elementFromPoint(event.clientX, event.clientY));
        if (target !== state.target) {
            state.target = target;
            setOver(target);
        }
    };

    const end = (event, commit) => {
        const state = drag.current;
        if (!state || event.pointerId !== state.pointerId) return;
        drag.current = null;
        if (state.moved) {
            swallowClick.current = true;
            if (commit && state.target !== null) onDrop(state.id, state.target);
            state.node.style.translate = "";
        }
        setLifted(null);
        setOver(null);
    };

    const handlers = (id) => ({
        onPointerDown: (event) => start(event, id),
        onPointerMove: move,
        onPointerUp: (event) => end(event, true),
        onPointerCancel: (event) => end(event, false),
        onClickCapture: (event) => {
            if (swallowClick.current) {
                swallowClick.current = false;
                event.preventDefault();
                event.stopPropagation();
            }
        },
        onDragStart: (event) => event.preventDefault(),
    });

    return { lifted, over, handlers };
}


/* ---------- the drawer's pieces ---------- */

function WoodType({ text, className = "" }) {
    return (
        <span className={`ty-wood ${className}`.trim()} aria-hidden="true">
            {String(text)
                .split(" ")
                .map((word, w) => (
                    <span key={w} className="ty-wood-line">
                        {[...word].map((letter, i) => (
                            <span key={i} className="ty-block">
                                {letter}
                            </span>
                        ))}
                    </span>
                ))}
        </span>
    );
}

function PieceBody({ id, content, href }) {
    const { hero, bio, featured, projects, certificates, years, contacts } = content;
    const works = [featured.feature, featured.side, ...featured.row].filter(Boolean).slice(0, 3);

    if (id === "name") {
        return (
            <div className="ty-p-name">
                <h1 className="ty-sr">{hero.name}</h1>
                <WoodType text={hero.name} />
            </div>
        );
    }
    if (id === "role") {
        return (
            <div className="ty-p-copy">
                <p className="ty-p-role">{hero.role}</p>
                <p>{hero.description}</p>
            </div>
        );
    }
    if (id === "count") {
        return (
            <dl className="ty-p-count">
                <div>
                    <dt>projects</dt>
                    <dd>{projects.length}</dd>
                </div>
                <div>
                    <dt>certificates</dt>
                    <dd>{certificates.length}</dd>
                </div>
                {years && (
                    <div>
                        <dt>since</dt>
                        <dd>{years.first}</dd>
                    </div>
                )}
            </dl>
        );
    }
    if (id === "motto") {
        return <p className="ty-p-motto">{bio || hero.role}</p>;
    }
    if (id === "contact") {
        const email = contacts.find((link) => String(link.href).startsWith("mailto:"));
        return (
            <div className="ty-p-contact">
                <p>Write to the shop</p>
                {email && <a href={email.href}>{email.value || email.label}</a>}
                <PageLink to="contact">Compose a letter →</PageLink>
            </div>
        );
    }
    const project = works[Number(id.slice(5))];
    if (!project) return null;
    const facts = projectFacts(project);
    return (
        <Link className="ty-p-cut" to={href("projects", { p: project.slug })} draggable={false}>
            <span className="ty-cut-face">{facts.cover ? <ShapedImg src={sizedImage(facts.cover, 700)} alt="" loading="lazy" draggable={false} /> : <span className="ty-cut-blank">No cut yet</span>}</span>
            <span className="ty-slug">{project.name}</span>
        </Link>
    );
}

const pieceLabel = (id, content) => {
    if (id === "name") return "the name in wood type";
    if (id === "role") return "the copy";
    if (id === "count") return "the numbers";
    if (id === "motto") return "the motto";
    if (id === "contact") return "the address";
    const works = [content.featured.feature, content.featured.side, ...content.featured.row].filter(Boolean);
    return `the cut of ${works[Number(id.slice(5))]?.name || "a project"}`;
};

// the proof prints the drawer in its current order
function ProofLine({ id, content }) {
    const { hero, bio, featured, projects, certificates, years, contacts } = content;
    const works = [featured.feature, featured.side, ...featured.row].filter(Boolean);
    if (id === "name") return <p className="ty-pr-name">{hero.name}</p>;
    if (id === "role")
        return (
            <p className="ty-pr-copy">
                <b>{hero.role}.</b> {hero.description}
            </p>
        );
    if (id === "count")
        return (
            <p className="ty-pr-count">
                {projects.length} projects · {certificates.length} certificates{years ? ` · since ${years.first}` : ""}
            </p>
        );
    if (id === "motto") return <p className="ty-pr-motto">{bio || hero.role}</p>;
    if (id === "contact") {
        const email = contacts.find((link) => String(link.href).startsWith("mailto:"));
        return <p className="ty-pr-small">{email ? email.value : "Write to the shop"}</p>;
    }
    const project = works[Number(id.slice(5))];
    return project ? (
        <p className="ty-pr-small">
            Plate: <i>{project.name}</i>, {String(project.type || "").toLowerCase()}
        </p>
    ) : null;
}


/* ---------- pages ---------- */

function Drawer() {
    const { content, tier } = usePlay();
    const href = usePageHref();
    const works = [content.featured.feature, content.featured.side, ...content.featured.row].filter(Boolean).slice(0, 3);
    const ids = ["name", "count", ...works.map((_, i) => `work-${i}`), "role", "motto", "contact"];
    const [saved, setSaved] = useState(() => readDrawer(ids));
    const order = sameSet(saved, ids) ? saved : ids;
    const [held, setHeld] = useState(null);
    const [said, setSaid] = useState("");
    const flip = useFlip(tier === "full", [order]);

    const swap = (from, to) => {
        if (from === to) return;
        flip.capture();
        const next = [...order];
        [next[from], next[to]] = [next[to], next[from]];
        setSaved(next);
        writeDrawer(next);
    };

    const drag = usePointerDrag({
        findTarget: (node) => {
            const cell = node?.closest("[data-cell]");
            return cell ? Number(cell.dataset.cell) : null;
        },
        onDrop: (id, target) => swap(order.indexOf(id), target),
    });

    const label = (id) => pieceLabel(id, content);

    // keyboard: Space picks up, arrows choose, Space drops, Escape cancels
    const onGripKey = (event, id) => {
        const index = order.indexOf(id);
        const key = event.key;
        if (key === " " || key === "Enter") {
            event.preventDefault();
            if (!held) {
                setHeld({ id, target: index });
                setSaid(`Picked up ${label(id)}. Arrow keys choose a compartment, Space drops it there, Escape puts it back.`);
            } else {
                flip.focusLater(held.id);
                swap(order.indexOf(held.id), held.target);
                setSaid(`Dropped ${label(held.id)} in compartment ${held.target + 1}.`);
                setHeld(null);
            }
        } else if (held && /^Arrow/.test(key)) {
            event.preventDefault();
            const step = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
            const target = (held.target + step + order.length) % order.length;
            setHeld({ ...held, target });
            setSaid(`Compartment ${target + 1} of ${order.length}, holding ${label(order[target])}.`);
        } else if (held && key === "Escape") {
            event.preventDefault();
            setHeld(null);
            setSaid(`Put ${label(held.id)} back.`);
        }
    };

    const reset = () => {
        flip.capture();
        setSaved(ids);
        writeDrawer(ids);
        setSaid("The drawer is back in its first order.");
    };

    const target = held ? held.target : drag.over;
    const lifted = held ? held.id : drag.lifted;

    return (
        <>
        <div className="ty-shop">
            <section className="ty-drawer-wrap" aria-label="The type drawer">
                <div className="ty-drawer">
                    <ol className="ty-cells">
                        {order.map((id, index) => (
                            <li key={index} className="ty-cell" data-cell={index} data-target={target === index && lifted !== id ? "" : undefined}>
                                <div
                                    key={id}
                                    ref={flip.register(id)}
                                    className={`ty-piece is-${id.replace(/-\d+$/, "")}`}
                                    data-lifted={lifted === id ? "" : undefined}
                                    {...drag.handlers(id)}
                                >
                                    <button
                                        type="button"
                                        className="ty-grip"
                                        aria-label={`Move ${label(id)}`}
                                        aria-pressed={held?.id === id}
                                        onKeyDown={(event) => onGripKey(event, id)}
                                        onBlur={() => {
                                            if (held?.id === id) setHeld(null);
                                        }}
                                    >
                                        <span aria-hidden="true">⠿</span>
                                    </button>
                                    <PieceBody id={id} content={content} href={href} />
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
                <p className="ty-drawer-note">
                    Pick up a piece by its handle (or drag it) and drop it in another compartment; the drawer remembers.{" "}
                    <button type="button" className="ty-text-button" onClick={reset}>
                        Put everything back
                    </button>
                </p>
                <p className="ty-sr" aria-live="assertive">
                    {said}
                </p>
            </section>
            <aside className="ty-proof is-beside" aria-hidden="true">
                <p className="ty-proof-mark">Proof</p>
                {order.map((id) => (
                    <ProofLine key={id} id={id} content={content} />
                ))}
            </aside>
        </div>
        <Press />
        </>
    );
}

// the journey, set line by line under its year
function SetByYear({ journey }) {
    return (
        <ol className="ty-years">
            {journey.map((entry) => (
                <li key={entry.id}>
                    <span className="ty-year">{entry.year}</span>
                    <span>
                        <b>{entry.title}.</b> {entry.description}
                    </span>
                </li>
            ))}
        </ol>
    );
}

// the skills, as the faces kept in the case
function Faces({ skills }) {
    return (
        <dl className="ty-faces">
            {skills.map((skill) => (
                <div key={skill.id}>
                    <dt>{skill.name}</dt>
                    <dd>{skill.items.join(", ")}</dd>
                </div>
            ))}
        </dl>
    );
}

// under the drawer: every job on the press, and a specimen proof
function Press() {
    const { content } = usePlay();
    const href = usePageHref();
    const { projects, skills, journey } = content;
    return (
        <div className="ty-more">
            <article className="ty-proof is-ticket" aria-labelledby="ty-ticket-h">
                <h2 id="ty-ticket-h">On the press</h2>
                <p className="ty-proof-type">Every job in the shop, and how far along it is.</p>
                <ol className="ty-ticket">
                    {projects.map((project, index) => {
                        const facts = projectFacts(project);
                        return (
                            <li key={project.id}>
                                <Link to={href("projects", { p: project.slug })}>
                                    <span className="ty-ticket-no">{String(index + 1).padStart(2, "0")}</span>
                                    <b>{project.name}</b>
                                    <span className="ty-ticket-type">{project.type}</span>
                                    <span className={`ty-state is-${facts.statusKey}`}>{STATE[facts.statusKey]}</span>
                                </Link>
                            </li>
                        );
                    })}
                </ol>
            </article>
            {(skills.length > 0 || journey.length > 0) && (
                <article className="ty-proof is-specimen" aria-label="Specimen">
                    {skills.length > 0 && (
                        <section className="ty-about-section">
                            <h2 className="ty-inked">In the case</h2>
                            <Faces skills={skills} />
                        </section>
                    )}
                    {journey.length > 0 && (
                        <section className="ty-about-section">
                            <h2 className="ty-inked">Set by year</h2>
                            <SetByYear journey={journey} />
                        </section>
                    )}
                </article>
            )}
        </div>
    );
}

function ProjectProof({ project, proofRef }) {
    const facts = projectFacts(project);
    return (
        <article className="ty-proof is-project" aria-labelledby="ty-proof-h">
            <h2 id="ty-proof-h" ref={proofRef} tabIndex={-1}>
                {project.name}
            </h2>
            <p className="ty-proof-type">
                {project.type} · <span className={`ty-state is-${facts.statusKey}`}>{STATE[facts.statusKey]}</span>
            </p>
            <p className="ty-proof-lede">{facts.summary}</p>
            {facts.shots.length > 0 && (
                <ul className="ty-cuts" aria-label={`${project.name}, screens`}>
                    {facts.shots.map((shot, index) => (
                        <li key={shot}>
                            <ShapedImg src={sizedImage(shot, 900)} alt={`${project.name}, screen ${index + 1}`} loading="lazy" />
                        </li>
                    ))}
                </ul>
            )}
            <div className="ty-proof-cols">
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
                <p className="ty-proof-small">
                    <b>Set in:</b> {facts.techs.join(", ")}
                </p>
            )}
            {facts.links.length > 0 && (
                <p className="ty-proof-links">
                    {facts.links.map((link) => (
                        <a key={link.kind} href={link.href} target="_blank" rel="noreferrer">
                            {link.label} ↗
                        </a>
                    ))}
                </p>
            )}
        </article>
    );
}

function TheCase() {
    const { content } = usePlay();
    const [params] = useSearchParams();
    const [setId, setSetId] = useState(() => content.projects.find((project) => project.slug === params.get("p"))?.id ?? null);
    const proofRef = useRef(null);
    const project = content.projects.find((item) => item.id === setId) || null;

    const setOnStick = (id) => {
        setSetId(id);
        requestAnimationFrame(() => proofRef.current?.focus());
    };

    const drag = usePointerDrag({
        findTarget: (node) => (node?.closest("[data-stick]") ? "stick" : null),
        onDrop: (id) => setOnStick(id),
    });

    return (
        <>
            <header className="ty-head">
                <h1>The case</h1>
                <p className="ty-muted">Every project is a sort in the case. Drag one onto the composing stick, or click it, and its proof prints below.</p>
                <p className="ty-legend">
                    <span className="ty-state is-complete">Printed</span> finished
                    <span className="ty-state is-incomplete">Composing</span> in progress
                    <span className="ty-state is-planned">In the copy</span> planned
                </p>
            </header>
            <div className="ty-stick" data-stick="" data-over={drag.over ? "" : undefined}>
                <span className="ty-stick-knee" aria-hidden="true" />
                <p className="ty-stick-line" aria-live="polite">
                    {project ? (
                        <>
                            Set: <b>{project.name}</b>
                        </>
                    ) : (
                        "The composing stick is empty."
                    )}
                </p>
            </div>
            <ul className="ty-sorts">
                {content.projects.map((item) => {
                    const facts = projectFacts(item);
                    return (
                        <li key={item.id}>
                            <button
                                type="button"
                                className={`ty-sort is-${facts.statusKey}`}
                                data-lifted={drag.lifted === item.id ? "" : undefined}
                                aria-pressed={setId === item.id}
                                onClick={() => setOnStick(item.id)}
                                {...drag.handlers(item.id)}
                            >
                                <span className="ty-sort-face" aria-hidden="true">
                                    <span>{item.name.charAt(0)}</span>
                                </span>
                                <span className="ty-sort-name">{item.name}</span>
                                <span className={`ty-state is-${facts.statusKey}`}>{STATE[facts.statusKey]}</span>
                            </button>
                        </li>
                    );
                })}
            </ul>
            {project ? (
                <ProjectProof project={project} proofRef={proofRef} />
            ) : (
                <p className="ty-proof is-empty">Nothing set yet. The proof prints here once a sort is on the stick.</p>
            )}
        </>
    );
}

function DryingLine() {
    const { content } = usePlay();
    return (
        <>
            <header className="ty-head">
                <h1>The drying line</h1>
                <p className="ty-muted">Certificates, pulled as proofs and pegged up to dry. Each can be checked where it was issued.</p>
            </header>
            <ul className="ty-line">
                {content.certificates.map((certificate) => (
                    <li key={certificate.id}>
                        <span className="ty-peg" aria-hidden="true" />
                        <article className="ty-sheet">
                            {certificate.src && <img src={certificate.src} alt={`${certificate.title} certificate`} loading="lazy" />}
                            <h2>{certificate.title}</h2>
                            <p className="ty-muted-ink">{certificate.issuer}</p>
                            {certificate.verifyUrl && (
                                <a href={certificate.verifyUrl} target="_blank" rel="noreferrer">
                                    Verify ↗
                                </a>
                            )}
                        </article>
                    </li>
                ))}
            </ul>
        </>
    );
}

function AboutProof() {
    const { content } = usePlay();
    const { hero, about, journey, skills, awards, hobbies, photos } = content;
    return (
        <article className="ty-proof is-about" aria-labelledby="ty-about-h">
            <p className="ty-proof-mark" aria-hidden="true">
                Proof
            </p>
            <h1 id="ty-about-h" className="ty-inked">
                {about.title}
            </h1>
            <div className="ty-about-grid">
                <figure className="ty-about-cut">
                    <img src={photos.portrait} alt={`Portrait of ${hero.name}`} />
                    <figcaption>{hero.name}</figcaption>
                </figure>
                <div className="ty-proof-cols">
                    <p className="ty-dropcap">{about.description}</p>
                </div>
            </div>
            {journey.length > 0 && (
                <section className="ty-about-section">
                    <h2 className="ty-inked">Set by year</h2>
                    <SetByYear journey={journey} />
                </section>
            )}
            {skills.length > 0 && (
                <section className="ty-about-section">
                    <h2 className="ty-inked">In the case</h2>
                    <Faces skills={skills} />
                </section>
            )}
            {(awards.length > 0 || hobbies.length > 0) && (
                <p className="ty-proof-small">
                    {awards.length > 0 && (
                        <>
                            <b>Awards:</b> {awards.map((award) => award.title).join("; ")}.{" "}
                        </>
                    )}
                    {hobbies.length > 0 && (
                        <>
                            <b>Away from the press:</b> {hobbies.map((hobby) => hobby.title).join(", ")}.
                        </>
                    )}
                </p>
            )}
        </article>
    );
}

function Galley() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-bento");
    return (
        <>
            <header className="ty-head">
                <h1>The galley</h1>
                <p className="ty-muted">Compose your message line by line, then print it. The reply comes back by email.</p>
            </header>
            <div className="ty-galley-wrap">
                <form className="ty-galley" onSubmit={submit}>
                    <input {...trap} />
                    {[
                        ["name", "Your name", "name", "text"],
                        ["email", "Your email", "email", "email"],
                        ["subject", "Headline", "off", "text"],
                    ].map(([key, label, auto, type]) => (
                        <label key={key} className="ty-galley-line">
                            <span>{label}</span>
                            <input name={key} type={type} autoComplete={auto} required maxLength={key === "email" ? 320 : 300} value={form[key]} onChange={set(key)} />
                        </label>
                    ))}
                    <label className="ty-galley-line">
                        <span>Body copy</span>
                        <textarea name="message" required maxLength={8000} rows={7} value={form.message} onChange={set("message")} />
                    </label>
                    <div className="ty-press">
                        <button type="submit" disabled={sending}>
                            {sending ? "Printing…" : "Print"}
                        </button>
                        <p role="status" aria-live="polite">
                            {status.text}
                        </p>
                    </div>
                </form>
                <aside className="ty-proof is-card">
                    <h2>Also by post</h2>
                    <ul className="ty-addresses">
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
                        <figure className="ty-snap">
                            <img src={content.photos.contact} alt={`${content.hero.name} on a mountain summit`} loading="lazy" />
                            <figcaption>Out of the shop</figcaption>
                        </figure>
                    )}
                </aside>
            </div>
        </>
    );
}


const PAGES = { home: Drawer, projects: TheCase, certificates: DryingLine, about: AboutProof, contact: Galley };

function TypeCase({ page }) {
    const { content } = usePlay();
    const Page = PAGES[page] || Drawer;
    return (
        <div className="ty">
            <svg className="ty-filters" aria-hidden="true" focusable="false">
                <filter id="ty-ink">
                    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="7" result="grain" />
                    <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.25" result="mask" />
                    <feComposite in="SourceGraphic" in2="mask" operator="in" />
                </filter>
            </svg>
            <header className="ty-top">
                <PageLink to="home" className="ty-logo">
                    {content.hero.name}
                    <span>{content.hero.role}</span>
                </PageLink>
                <nav className="ty-nav" aria-label="Pages">
                    {NAV.map((item) => (
                        <PageLink key={item.id} to={item.id}>
                            {item.label}
                        </PageLink>
                    ))}
                </nav>
            </header>
            <main className="ty-main">
                <Page />
            </main>
            <footer className="ty-foot">
                <p>Set by hand in Alfa Slab One and Libre Caslon. Pulled by {content.hero.name}.</p>
            </footer>
        </div>
    );
}

export default TypeCase;
