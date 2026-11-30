import { useCallback, useEffect, useRef, useState } from "react";

import { usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import PlayDialog from "../../kit/PlayDialog";
import { projectFacts, sizedImage } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";
import ShapedImg from "../../kit/ShapedImg";

import "@fontsource-variable/big-shoulders-display";
import "@fontsource-variable/archivo/index.css";
import "./concrete.css";

// ============================================================
// CONCRETE (`brutalist`): a building, not a web trend
// ============================================================
//
// Board-marked concrete with tie-rod holes, deep window recesses,
// lettering cast into the wall, bronze plaques, an intercom at
// the door. Pages are floors: G the facade, 1 the works, 2 the
// plaques, 3 the statement, 4 the intercom. A project is a
// storey: a recessed window and a cast plaque, and its status
// reads as a building's: occupied, under construction, or a plot
// reserved.
//
// Signature: the nav is a lift indicator. Arriving on a floor,
// the doors part while the display ticks floor by floor.
// ============================================================

const FLOORS = [
    { id: "contact", floor: "4", label: "Intercom" },
    { id: "about", floor: "3", label: "Statement" },
    { id: "certificates", floor: "2", label: "Plaques" },
    { id: "projects", floor: "1", label: "Works" },
    { id: "home", floor: "G", label: "Facade" },
];

const ORDER = ["home", "projects", "certificates", "about", "contact"];
const FLOOR_OF = { home: "G", projects: "1", certificates: "2", about: "3", contact: "4" };

const OCCUPANCY = { complete: "Occupied", incomplete: "Under construction", planned: "Plot reserved" };


/* ---------- the lift ---------- */

// The floor display ticks one floor at a time toward the new page;
// the doors open as the lift arrives.
function useArrival(page, tier) {
    const [shown, setShown] = useState(FLOOR_OF[page] || "G");
    const [direction, setDirection] = useState(0);
    const [arriving, setArriving] = useState(false);
    const last = useRef(page);

    useEffect(() => {
        const from = ORDER.indexOf(last.current);
        const to = ORDER.indexOf(page);
        last.current = page;
        if (from === to || from < 0 || to < 0) return undefined;

        const step = to > from ? 1 : -1;
        const timers = [];
        timers.push(window.setTimeout(() => setDirection(step), 0));
        if (tier !== "none") timers.push(window.setTimeout(() => setArriving(true), 0));
        const gap = tier === "full" ? 170 : 90;
        for (let i = from + step, k = 1; step > 0 ? i <= to : i >= to; i += step, k += 1) {
            const floor = FLOOR_OF[ORDER[i]];
            timers.push(window.setTimeout(() => setShown(floor), tier === "none" ? 0 : k * gap));
        }
        const total = tier === "none" ? 0 : Math.abs(to - from) * gap + 420;
        timers.push(
            window.setTimeout(() => {
                setArriving(false);
                setDirection(0);
            }, total),
        );
        return () => timers.forEach((timer) => window.clearTimeout(timer));
    }, [page, tier]);

    return { shown, direction, arriving };
}

function LiftPanel({ page, shown, direction }) {
    return (
        <nav className="cn-lift" aria-label="Floors">
            <div className="cn-lift-display" aria-hidden="true">
                <span className={`cn-lift-arrow${direction > 0 ? " is-up" : direction < 0 ? " is-down" : ""}`}>{direction < 0 ? "▼" : "▲"}</span>
                <span className="cn-lift-floor">{shown}</span>
            </div>
            <ol>
                {FLOORS.map((item) => (
                    <li key={item.id}>
                        <PageLink to={item.id} className="cn-lamp">
                            <span className="cn-lamp-button" aria-hidden="true">
                                {item.floor}
                            </span>
                            <span className="cn-lamp-label">
                                <span className="sr">Floor {item.floor}: </span>
                                {item.label}
                            </span>
                        </PageLink>
                    </li>
                ))}
            </ol>
            <p className="cn-lift-now" aria-live="polite">
                <span className="sr">You are on floor {FLOOR_OF[page]}</span>
            </p>
        </nav>
    );
}


/* ---------- building parts ---------- */

// a deep window recess with a picture inside
function Recess({ src, alt = "", width = 900, className = "" }) {
    return (
        <span className={`cn-recess ${className}`.trim()}>
            {src ? <ShapedImg src={sizedImage(src, width)} alt={alt} loading="lazy" /> : <span className="cn-recess-empty" aria-hidden="true" />}
        </span>
    );
}

function Cast({ as: Tag = "p", className = "", children }) {
    return <Tag className={`cn-cast ${className}`.trim()}>{children}</Tag>;
}

function Plans({ project, onClose }) {
    const facts = projectFacts(project);
    const [view, setView] = useState(0);
    const shots = facts.shots;

    return (
        <div className="cn-plans">
            <header className="cn-plans-head">
                <p className="cn-plans-sheet">Sheet {String(view + 1).padStart(2, "0")} of {String(Math.max(shots.length, 1)).padStart(2, "0")}</p>
                <h2>{project.name}</h2>
                <p>
                    {project.type} · {OCCUPANCY[facts.statusKey]}
                </p>
                <button type="button" onClick={onClose}>
                    Close the plans
                </button>
            </header>
            <div className="cn-plans-body">
                <div className="cn-plans-drawing">
                    {shots.length > 0 ? (
                        <img src={sizedImage(shots[view], 1300)} alt={`${project.name}, sheet ${view + 1}`} />
                    ) : (
                        <p className="cn-plans-blank">Drawings to follow.</p>
                    )}
                    {shots.length > 1 && (
                        <div className="cn-plans-nav">
                            <button type="button" onClick={() => setView((view - 1 + shots.length) % shots.length)} aria-label="Previous sheet">
                                ◀
                            </button>
                            <button type="button" onClick={() => setView((view + 1) % shots.length)} aria-label="Next sheet">
                                ▶
                            </button>
                        </div>
                    )}
                </div>
                <div className="cn-plans-text">
                    <p className="cn-lede">{facts.summary}</p>
                    {facts.sections.flatMap((section) => section.texts).map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                    ))}
                    {Object.entries({ technical: "Structure", challenges: "Site conditions", learned: "Lessons", reflection: "Reflection" }).map(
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
                    {facts.techs.length > 0 && (
                        <p className="cn-spec">
                            <b>Materials schedule</b> {facts.techs.join(" / ")}
                        </p>
                    )}
                    {facts.links.length > 0 && (
                        <p className="cn-links">
                            {facts.links.map((link) => (
                                <a key={link.kind} href={link.href} target="_blank" rel="noreferrer">
                                    {link.label} ↗
                                </a>
                            ))}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}


/* ---------- floors ---------- */

// the journey as a section cut through the building, newest floor on top
function Levels({ journey }) {
    return (
        <ol className="cn-levels">
            {[...journey].reverse().map((entry) => (
                <li key={entry.id}>
                    <span className="cn-level-year">{entry.year}</span>
                    <div>
                        <b>{entry.title}</b>
                        <p>{entry.description}</p>
                    </div>
                </li>
            ))}
        </ol>
    );
}

// the skills, as the building's schedule of materials
function Materials({ skills }) {
    return (
        <dl className="cn-materials">
            {skills.map((skill) => (
                <div key={skill.id}>
                    <dt>{skill.name}</dt>
                    <dd>{skill.items.join(" / ")}</dd>
                </div>
            ))}
        </dl>
    );
}

function Facade({ onPlans }) {
    const { content } = usePlay();
    const { hero, bio, years, featured, skills, journey, contacts, projects } = content;
    const windows = [featured.feature, featured.side, ...featured.row].filter(Boolean);
    const tenants = featured.also.filter(Boolean);
    const email = contacts.find((link) => String(link.href).startsWith("mailto:"));
    const floorOf = (project) => `1.${String(projects.indexOf(project) + 1).padStart(2, "0")}`;

    return (
        <>
            <section className="cn-facade">
                <Cast as="h1" className="cn-name">
                    {hero.name}
                </Cast>
                <p className="cn-role">{hero.role}</p>
                <p className="cn-intro">{hero.description}</p>
            </section>

            <section className="cn-floor" aria-labelledby="cn-windows">
                <h2 id="cn-windows" className="cn-floor-title">
                    <span className="cn-level">G.01</span> Windows on the street
                </h2>
                <ul className="cn-windows">
                    {windows.map((project) => (
                        <li key={project.id}>
                            <button type="button" className="cn-window" onClick={() => onPlans(project)} aria-label={`${project.name}: open the plans`}>
                                <Recess src={projectFacts(project).cover} />
                                <Cast className="cn-window-name">{project.name}</Cast>
                            </button>
                        </li>
                    ))}
                </ul>
            </section>

            {tenants.length > 0 && (
                <section className="cn-floor" aria-labelledby="cn-directory">
                    <h2 id="cn-directory" className="cn-floor-title">
                        <span className="cn-level">G.02</span> Building directory
                    </h2>
                    <ol className="cn-directory">
                        {tenants.map((project) => (
                            <li key={project.id}>
                                <button type="button" onClick={() => onPlans(project)} aria-label={`${project.name}, level ${floorOf(project)}: open the plans`}>
                                    <span className="cn-dir-level">{floorOf(project)}</span>
                                    <span className="cn-dir-name">{project.name}</span>
                                    <span className="cn-dir-type">{project.type}</span>
                                </button>
                            </li>
                        ))}
                    </ol>
                </section>
            )}

            {skills.length > 0 && (
                <section className="cn-floor" aria-labelledby="cn-facade-materials">
                    <h2 id="cn-facade-materials" className="cn-floor-title">
                        <span className="cn-level">G.03</span> Materials
                    </h2>
                    <Materials skills={skills} />
                </section>
            )}

            {journey.length > 0 && (
                <section className="cn-floor" aria-labelledby="cn-facade-section">
                    <h2 id="cn-facade-section" className="cn-floor-title">
                        <span className="cn-level">G.04</span> Section through the years
                    </h2>
                    <Levels journey={journey} />
                </section>
            )}

            <section className="cn-floor cn-stone-row" aria-label="Foundation stone">
                <div className="cn-stone">
                    <p className="cn-stone-small">This foundation stone was laid</p>
                    <p className="cn-stone-year">{years ? years.first : "MMXXII"}</p>
                    <p className="cn-stone-small">{bio || hero.role}</p>
                </div>
            </section>

            <section className="cn-floor" aria-labelledby="cn-facade-call">
                <h2 id="cn-facade-call" className="cn-floor-title">
                    <span className="cn-level">G.05</span> Intercom
                </h2>
                <div className="cn-panel cn-panel-small">
                    <span className="cn-grille" aria-hidden="true" />
                    <ul className="cn-buzzers">
                        <li>
                            <PageLink to="contact">
                                <span className="cn-buzzer" aria-hidden="true" />
                                <span className="cn-strip">
                                    <b>{hero.name}</b>
                                    <span>Leave a message at the door</span>
                                </span>
                            </PageLink>
                        </li>
                        {email && (
                            <li>
                                <a href={email.href}>
                                    <span className="cn-buzzer" aria-hidden="true" />
                                    <span className="cn-strip">
                                        <b>{email.label}</b>
                                        <span>{email.value}</span>
                                    </span>
                                </a>
                            </li>
                        )}
                    </ul>
                </div>
            </section>
        </>
    );
}

function Works({ onPlans }) {
    const { content } = usePlay();
    return (
        <>
            <header className="cn-head">
                <Cast as="h1" className="cn-title">
                    Works
                </Cast>
                <p>One storey per project. Open a window for its plans.</p>
            </header>
            <ol className="cn-storeys">
                {content.projects.map((project, index) => {
                    const facts = projectFacts(project);
                    const level = `1.${String(index + 1).padStart(2, "0")}`;
                    return (
                        <li key={project.id} className={`cn-storey is-${facts.statusKey}`}>
                            <span className="cn-slab-number" aria-hidden="true">
                                {level}
                            </span>
                            <button type="button" className="cn-window is-wide" onClick={() => onPlans(project)} aria-label={`Level ${level}, ${project.name}: open the plans`}>
                                <Recess src={facts.cover} />
                            </button>
                            <div className="cn-plaque">
                                <Cast as="h2" className="cn-plaque-name">
                                    {project.name}
                                </Cast>
                                <p>{project.type}</p>
                                <p className="cn-occupancy">
                                    <span className={`cn-sign is-${facts.statusKey}`}>{OCCUPANCY[facts.statusKey]}</span>
                                </p>
                                {facts.techs.length > 0 && <p className="cn-spec">{facts.techs.slice(0, 6).join(" / ")}</p>}
                            </div>
                        </li>
                    );
                })}
            </ol>
        </>
    );
}

function Plaques() {
    const { content } = usePlay();
    return (
        <>
            <header className="cn-head">
                <Cast as="h1" className="cn-title">
                    Plaques
                </Cast>
                <p>Bolted to the wall: certificates, and where each can be checked.</p>
            </header>
            <ul className="cn-plaques">
                {content.certificates.map((certificate) => (
                    <li key={certificate.id}>
                        <div className="cn-bronze">
                            <span className="cn-screw is-tl" aria-hidden="true" />
                            <span className="cn-screw is-tr" aria-hidden="true" />
                            <span className="cn-screw is-bl" aria-hidden="true" />
                            <span className="cn-screw is-br" aria-hidden="true" />
                            <p className="cn-bronze-issuer">{certificate.issuer}</p>
                            <h2>{certificate.title}</h2>
                            {certificate.verifyUrl && (
                                <a href={certificate.verifyUrl} target="_blank" rel="noreferrer">
                                    Verify ↗
                                </a>
                            )}
                        </div>
                        {certificate.src && <Recess src={certificate.src} alt={`${certificate.title} certificate`} width={800} className="is-doc" />}
                    </li>
                ))}
            </ul>
            {content.awards.length > 0 && (
                <section className="cn-floor" aria-labelledby="cn-honours">
                    <h2 id="cn-honours" className="cn-floor-title">
                        <span className="cn-level">2.10</span> Honours board
                    </h2>
                    <ul className="cn-honours">
                        {content.awards.map((award) => (
                            <li key={award.id}>
                                <b>{award.title}</b>
                                <span>{award.category}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
}

function Statement() {
    const { content } = usePlay();
    const { hero, about, journey, skills, strengths, hobbies, photos } = content;

    return (
        <>
            <header className="cn-head">
                <Cast as="h1" className="cn-title is-long">
                    {about.title}
                </Cast>
            </header>
            <div className="cn-statement">
                <Recess src={photos.portrait} alt={`Portrait of ${hero.name}`} width={800} className="is-portrait" />
                <div className="cn-notice">
                    <p>{about.description}</p>
                    <ul className="cn-list">
                        {strengths.map((strength) => (
                            <li key={strength.id}>
                                <b>{strength.title}.</b> {strength.description}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            <section className="cn-floor" aria-labelledby="cn-section">
                <h2 id="cn-section" className="cn-floor-title">
                    <span className="cn-level">3.01</span> Section through the years
                </h2>
                <Levels journey={journey} />
            </section>

            <section className="cn-floor" aria-labelledby="cn-materials">
                <h2 id="cn-materials" className="cn-floor-title">
                    <span className="cn-level">3.02</span> Materials
                </h2>
                <Materials skills={skills} />
                {hobbies.length > 0 && (
                    <p className="cn-muted">
                        <b>After hours:</b> {hobbies.map((hobby) => hobby.title).join(", ")}.
                    </p>
                )}
            </section>
        </>
    );
}

function Intercom() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-brutalist");

    return (
        <>
            <header className="cn-head">
                <Cast as="h1" className="cn-title">
                    Intercom
                </Cast>
                <p>Press a buzzer, or leave a message at the door.</p>
            </header>
            <div className="cn-door">
                <div className="cn-panel">
                    <span className="cn-grille" aria-hidden="true" />
                    <ul className="cn-buzzers">
                        {content.contacts.map((link) => (
                            <li key={link.id}>
                                <a href={link.href} {...(String(link.href).startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })}>
                                    <span className="cn-buzzer" aria-hidden="true" />
                                    <span className="cn-strip">
                                        <b>{link.label}</b>
                                        <span>{link.value || link.label}</span>
                                    </span>
                                </a>
                            </li>
                        ))}
                        <li>
                            <a href={content.resumeHref} download>
                                <span className="cn-buzzer" aria-hidden="true" />
                                <span className="cn-strip">
                                    <b>Résumé</b>
                                    <span>Download (PDF)</span>
                                </span>
                            </a>
                        </li>
                    </ul>
                </div>

                <form className="cn-message" onSubmit={submit}>
                    <input {...trap} />
                    <p className="cn-message-head">Leave a message</p>
                    <label>
                        <span>Name</span>
                        <input name="name" autoComplete="name" required maxLength={200} value={form.name} onChange={set("name")} />
                    </label>
                    <label>
                        <span>Email</span>
                        <input name="email" type="email" autoComplete="email" required maxLength={320} value={form.email} onChange={set("email")} />
                    </label>
                    <label>
                        <span>Subject</span>
                        <input name="subject" required maxLength={300} value={form.subject} onChange={set("subject")} />
                    </label>
                    <label>
                        <span>Message</span>
                        <textarea name="message" required maxLength={8000} rows={5} value={form.message} onChange={set("message")} />
                    </label>
                    <div className="cn-send">
                        <button type="submit" disabled={sending}>
                            {sending ? "Calling…" : "Call up"}
                        </button>
                        <p role="status" aria-live="polite" className={status.type === "error" ? "is-error" : undefined}>
                            {status.text}
                        </p>
                    </div>
                </form>
            </div>
        </>
    );
}


/* ---------- the building ---------- */

const PAGES = { home: Facade, projects: Works, certificates: Plaques, about: Statement, contact: Intercom };

function Concrete({ page }) {
    const { tier } = usePlay();
    const [plans, setPlans] = useState(null);
    const { shown, direction, arriving } = useArrival(page, tier);
    const Page = PAGES[page] || Facade;
    const close = useCallback(() => setPlans(null), []);

    return (
        <div className="cn">
            <LiftPanel page={page} shown={shown} direction={direction} />
            <div className="cn-building">
                <main className="cn-main">
                    <Page onPlans={setPlans} />
                </main>
                <footer className="cn-foot">
                    <Cast>Ivhel Nales · built in concrete</Cast>
                </footer>
            </div>
            <div className={`cn-doors${arriving ? " is-opening" : ""}`} aria-hidden="true">
                <span />
                <span />
            </div>
            <PlayDialog open={Boolean(plans)} onClose={close} label={plans ? `${plans.name}, plans` : "Plans"} className="cn-dialog">
                {plans && <Plans project={plans} onClose={close} />}
            </PlayDialog>
        </div>
    );
}

export default Concrete;
