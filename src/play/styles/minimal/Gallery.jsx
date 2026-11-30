import { useCallback, useMemo, useRef, useState } from "react";

import { usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import PlayDialog from "../../kit/PlayDialog";
import { projectFacts, sizedImage } from "../../kit/facts";
import { hangWidth } from "../../kit/shape";
import { useContactForm } from "../../kit/useContactForm";

import "@fontsource-variable/schibsted-grotesk/index.css";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./gallery.css";

// ============================================================
// GALLERY (`minimal`): Ivhel Nales, Works 2022–2026
// ============================================================
//
// A white-cube exhibition. The lobby has the title wall, the
// works on view and the floor plan (every room is a link, and
// every page's footer carries the plan with "You are here").
// Works hang with tombstone labels: title in italic, type,
// medium (the technologies), and where the work stands.
//
// Signature: point at a work (or focus it) and the room dims
// around it, the wall falls into shadow and the work stays lit.
// On touch, the first tap lights a work and the second opens its
// wall text.
// ============================================================

const ROOMS = [
    { id: "home", no: "", label: "Lobby", area: "lobby" },
    { id: "projects", no: "1", label: "Works", area: "works" },
    { id: "certificates", no: "2", label: "Works on paper", area: "paper" },
    { id: "about", no: "3", label: "Statement", area: "stmt" },
    { id: "contact", no: "", label: "Information", area: "info" },
];

const CREDIT = {
    complete: "Finished. On view",
    incomplete: "In progress. In the studio",
    planned: "Planned. Not yet on view",
};

const NOTE_TITLES = { reflection: "Reflection", learned: "What was learned", challenges: "Challenges", technical: "How it works" };

const pad = (n) => String(n).padStart(2, "0");
const medium = (techs) => (techs.length > 6 ? `${techs.slice(0, 6).join(", ")}, and ${techs.length - 6} more` : techs.join(", "));
const external = { target: "_blank", rel: "noreferrer" };


/* ---------- pieces ---------- */

// A framed work. The frame takes the picture's own shape once it
// loads, and on the wall every work hangs at the same area, so a
// wide screen is never dwarfed by a tall phone capture.
function Artwork({ src, alt = "", width = 900, empty = "Work in preparation" }) {
    const [ratio, setRatio] = useState(null);

    return (
        <span className={`gl-art${src ? "" : " is-empty"}`} style={ratio ? { "--ratio": ratio, "--w": `${hangWidth(ratio)}px` } : undefined}>
            {src ? (
                <img
                    src={sizedImage(src, width)}
                    alt={alt}
                    loading="lazy"
                    onLoad={(event) => {
                        const { naturalWidth, naturalHeight } = event.currentTarget;
                        if (naturalWidth && naturalHeight) setRatio(naturalWidth / naturalHeight);
                    }}
                />
            ) : (
                <span className="gl-art-empty">{empty}</span>
            )}
        </span>
    );
}

function Label({ project, facts, number }) {
    return (
        <div className="gl-label">
            <p className="gl-label-artist">Ivhel Nales</p>
            <p className="gl-label-title">
                <i>{project.name}</i>
            </p>
            <p>{project.type}</p>
            {facts.techs.length > 0 && <p className="gl-label-medium">{medium(facts.techs)}</p>}
            <p className="gl-label-credit">
                {CREDIT[facts.statusKey]} · No. {pad(number)}
            </p>
        </div>
    );
}

function Work({ project, number, lit, onLight, onOpen }) {
    const facts = projectFacts(project);
    const pointer = useRef("mouse");

    return (
        <li className={`gl-work${lit ? " is-lit" : ""}`}>
            <button
                type="button"
                className="gl-piece"
                aria-label={`${project.name}. Read the wall text`}
                onPointerDown={(event) => {
                    pointer.current = event.pointerType;
                }}
                onClick={() => {
                    // on touch, the first tap lights the work, the second opens it
                    if (pointer.current === "touch" && !lit) {
                        onLight(project.id);
                        return;
                    }
                    onOpen(project);
                }}
            >
                <Artwork src={facts.cover} />
            </button>
            <Label project={project} facts={facts} number={number} />
        </li>
    );
}

function Hang({ id, title, note, works, numbers, lit, onLight, onOpen }) {
    if (!works.length) return null;
    return (
        <section className="gl-hang" aria-labelledby={id}>
            <header className="gl-hang-head">
                <h2 id={id}>{title}</h2>
                {note && <p>{note}</p>}
            </header>
            <ul className="gl-works">
                {works.map((project) => (
                    <Work
                        key={project.id}
                        project={project}
                        number={numbers.get(project.id)}
                        lit={lit === project.id}
                        onLight={onLight}
                        onOpen={onOpen}
                    />
                ))}
            </ul>
        </section>
    );
}

// Room signage: the number stands beside the title, never above it.
function RoomHead({ no, title, children }) {
    return (
        <header className="gl-room-head">
            {no ? <span className="gl-room-no" aria-hidden="true">{no}</span> : <span className="gl-room-no is-blank" aria-hidden="true" />}
            <div>
                <h1>
                    {no && <span className="sr">Room {no}: </span>}
                    {title}
                </h1>
                {children && <div className="gl-walltext">{children}</div>}
            </div>
        </header>
    );
}

function FloorPlan({ big = false }) {
    return (
        <nav className={`gl-plan${big ? " is-big" : ""}`} aria-label="Floor plan">
            {ROOMS.map((room) => (
                <PageLink key={room.id} to={room.id} className={`gl-plan-room gl-plan-${room.area}`}>
                    <span className="gl-plan-name">
                        {room.no && <b>{room.no}</b>} {room.label}
                    </span>
                    <span className="gl-plan-here">You are here</span>
                </PageLink>
            ))}
            <span className="gl-plan-entrance" aria-hidden="true">Entrance</span>
        </nav>
    );
}

function WallText({ project, onClose }) {
    const facts = projectFacts(project);
    const [view, setView] = useState(0);
    const shots = facts.shots;
    const total = shots.length;

    return (
        <div className="gl-wt">
            <div className="gl-wt-art">
                <Artwork key={shots[view] || "empty"} src={shots[view]} alt={total ? `${project.name}, view ${view + 1} of ${total}` : ""} width={1400} />
                {total > 1 && (
                    <div className="gl-wt-views">
                        <button type="button" onClick={() => setView((view - 1 + total) % total)} aria-label="Previous view">←</button>
                        <span>
                            View {view + 1} of {total}
                        </span>
                        <button type="button" onClick={() => setView((view + 1) % total)} aria-label="Next view">→</button>
                    </div>
                )}
            </div>

            <div className="gl-wt-text">
                <h2>
                    <i>{project.name}</i>
                </h2>
                <p className="gl-wt-type">{project.type}</p>
                <p className="gl-wt-lede">{facts.summary}</p>
                {facts.sections.flatMap((section) => section.texts).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                ))}

                {facts.noteCount > 0 &&
                    Object.entries(NOTE_TITLES).map(
                        ([kind, title]) =>
                            facts.notes[kind].length > 0 && (
                                <section key={kind} className="gl-wt-notes">
                                    <h3>{title}</h3>
                                    {facts.notes[kind].map((note, index) => (
                                        <p key={index}>{note}</p>
                                    ))}
                                </section>
                            ),
                    )}

                <dl className="gl-wt-facts">
                    <div>
                        <dt>Status</dt>
                        <dd>{CREDIT[facts.statusKey]}</dd>
                    </div>
                    {facts.techs.length > 0 && (
                        <div>
                            <dt>Medium</dt>
                            <dd>{facts.techs.join(", ")}</dd>
                        </div>
                    )}
                </dl>

                {facts.links.length > 0 && (
                    <p className="gl-wt-links">
                        {facts.links.map((link) => (
                            <a key={link.kind} href={link.href} {...external}>
                                {link.label} <span aria-hidden="true">↗</span>
                            </a>
                        ))}
                    </p>
                )}
            </div>

            <button type="button" className="gl-wt-close" onClick={onClose}>
                Close
            </button>
        </div>
    );
}


/* ---------- rooms ---------- */

function Lobby({ hang, numbers, onOpen }) {
    const { content } = usePlay();
    const { hero, bio, years, featured, skills, journey, contacts } = content;
    const highlights = [featured.feature, featured.side, ...featured.row].filter(Boolean);
    const rest = featured.also.filter(Boolean);
    const email = contacts.find((link) => String(link.href).startsWith("mailto:"));

    return (
        <>
            <section className="gl-title-wall">
                <h1 className="gl-ex">
                    <span className="gl-ex-name">{hero.name}</span>
                    <span className="gl-ex-sub">Works{years ? `, ${years.first}–${years.last}` : ""}</span>
                </h1>
                <div className="gl-walltext gl-intro">
                    <p>
                        {hero.name} is a {String(hero.role).toLowerCase()}. {bio}
                    </p>
                    <blockquote>
                        <p>“{hero.description}”</p>
                        <footer>{hero.name}</footer>
                    </blockquote>
                </div>
            </section>

            {hang({ id: "gl-highlights", title: "Highlights", note: `${highlights.length} works from the collection. Point at one to light it.`, works: highlights })}

            {rest.length > 0 && (
                <section className="gl-hang" aria-labelledby="gl-checklist">
                    <header className="gl-hang-head">
                        <h2 id="gl-checklist">Checklist</h2>
                        <p>The rest of the collection, by catalogue number. Each opens into its wall text.</p>
                    </header>
                    <ol className="gl-checklist">
                        {rest.map((project) => {
                            const facts = projectFacts(project);
                            return (
                                <li key={project.id}>
                                    <button type="button" className="gl-check" onClick={() => onOpen(project)}>
                                        <span className="gl-check-no">No. {pad(numbers.get(project.id))}</span>
                                        <i className="gl-check-title">{project.name}</i>
                                        <span className="gl-check-type">{project.type}</span>
                                        <span className="gl-check-credit">{CREDIT[facts.statusKey]}</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                </section>
            )}

            <Materials skills={skills} />

            <Chronology journey={journey} />

            <section className="gl-lobby-plan" aria-labelledby="gl-plan-title">
                <header className="gl-hang-head">
                    <h2 id="gl-plan-title">Floor plan</h2>
                    <p>Every room is a door. Choose one.</p>
                </header>
                <FloorPlan big />
            </section>

            <section className="gl-block gl-desk" aria-labelledby="gl-desk-title">
                <h2 id="gl-desk-title">Information desk</h2>
                <p>Questions about a work? Write to the artist, or leave a comment card.</p>
                <p className="gl-desk-ways">
                    {email && <a href={email.href}>{email.value || email.label}</a>}
                    <PageLink to="contact">Leave a comment card →</PageLink>
                </p>
            </section>
        </>
    );
}

function Works({ hang }) {
    const { content } = usePlay();
    const groups = { complete: [], incomplete: [], planned: [] };
    for (const project of content.projects) groups[projectFacts(project).statusKey].push(project);

    return (
        <>
            <RoomHead no="1" title="Works">
                <p>
                    {content.projects.length} works: {groups.complete.length} finished and on view, {groups.incomplete.length} still in the studio,{" "}
                    {groups.planned.length} planned. Every one opens into its wall text.
                </p>
            </RoomHead>
            {hang({ id: "gl-view", title: "On view", works: groups.complete })}
            {hang({ id: "gl-studio", title: "In the studio", note: "Works in progress.", works: groups.incomplete })}
            {hang({ id: "gl-planned", title: "Planned", note: "Not yet on view.", works: groups.planned })}
        </>
    );
}

function Paper() {
    const { content } = usePlay();

    return (
        <>
            <RoomHead no="2" title="Works on paper">
                <p>{content.certificates.length} certificates, hung salon style. Each label links to where the credential can be checked.</p>
            </RoomHead>
            <ul className="gl-salon">
                {content.certificates.map((certificate) => (
                    <li key={certificate.id} className="gl-work gl-paper">
                        <a
                            className="gl-piece"
                            href={certificate.verifyUrl || certificate.src}
                            {...external}
                            aria-label={`${certificate.title}. Verify the credential (opens a new tab)`}
                        >
                            <Artwork src={certificate.src} width={1000} />
                        </a>
                        <div className="gl-label">
                            <p className="gl-label-title">
                                <i>{certificate.title}</i>
                            </p>
                            <p>Issued by {certificate.issuer}</p>
                            <p className="gl-label-credit">Certificate. Verify ↗</p>
                        </div>
                    </li>
                ))}
            </ul>
        </>
    );
}

// the journey, as a museum's chronology wall
function Chronology({ journey }) {
    if (!journey.length) return null;
    return (
        <section className="gl-block" aria-labelledby="gl-chrono">
            <h2 id="gl-chrono">Chronology</h2>
            <ol className="gl-chrono">
                {journey.map((entry) => (
                    <li key={entry.id}>
                        <span className="gl-year">{entry.year}</span>
                        <b>{entry.title}</b>
                        <p>{entry.description}</p>
                    </li>
                ))}
            </ol>
        </section>
    );
}

// the skills, as the media a body of work is made in
function Materials({ skills }) {
    if (!skills.length) return null;
    return (
        <section className="gl-block" aria-labelledby="gl-materials">
            <h2 id="gl-materials">Materials</h2>
            <dl className="gl-materials">
                {skills.map((skill) => (
                    <div key={skill.id}>
                        <dt>{skill.name}</dt>
                        <dd>{skill.items.join(", ")}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

function Statement() {
    const { content } = usePlay();
    const { about, journey, skills, awards, strengths, hobbies, photos } = content;

    return (
        <>
            <RoomHead no="3" title="Statement" />

            <section className="gl-statement">
                <p className="gl-big">{about.title}</p>
                {about.description && (
                    <div className="gl-walltext gl-cols">
                        <p>{about.description}</p>
                    </div>
                )}
            </section>

            <ul className="gl-photos">
                <li className="gl-work">
                    <span className="gl-piece">
                        <Artwork src={photos.portrait} alt="Portrait of Ivhel Nales" width={900} />
                    </span>
                    <div className="gl-label">
                        <p className="gl-label-title">
                            <i>Portrait of the developer</i>
                        </p>
                        <p className="gl-label-credit">Photograph</p>
                    </div>
                </li>
                {photos.hobbies && (
                    <li className="gl-work">
                        <span className="gl-piece">
                            <Artwork src={photos.hobbies} alt="Ivhel Nales playing the ukulele" width={900} />
                        </span>
                        <div className="gl-label">
                            <p className="gl-label-title">
                                <i>Off the clock</i>
                            </p>
                            <p className="gl-label-credit">Photograph</p>
                        </div>
                    </li>
                )}
            </ul>

            <Chronology journey={journey} />

            <Materials skills={skills} />

            {awards.length > 0 && (
                <section className="gl-block" aria-labelledby="gl-honours">
                    <h2 id="gl-honours">Selected honours</h2>
                    <ul className="gl-list">
                        {awards.map((award) => (
                            <li key={award.id}>
                                <b>{award.title}</b>
                                <span>{award.category}</span>
                                <p>{award.description}</p>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <section className="gl-block" aria-labelledby="gl-practice">
                <h2 id="gl-practice">Practice</h2>
                <ul className="gl-list gl-list-3">
                    {strengths.map((strength) => (
                        <li key={strength.id}>
                            <b>{strength.title}</b>
                            <p>{strength.description}</p>
                        </li>
                    ))}
                </ul>
                {hobbies.length > 0 && (
                    <p className="gl-studio">
                        <b>In the studio, otherwise: </b>
                        {hobbies.map((hobby) => hobby.title).join(", ")}.
                    </p>
                )}
            </section>
        </>
    );
}

function Information() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-minimal");

    return (
        <>
            <RoomHead title="Information">
                <p>Questions about the works, a project, or a role? Leave a comment card at the desk. Replies come by email.</p>
            </RoomHead>

            <div className="gl-info">
                <section className="gl-card" aria-labelledby="gl-card-title">
                    <h2 id="gl-card-title">Comment card</h2>
                    <form onSubmit={submit}>
                        <input {...trap} />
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
                            <span>Your comment</span>
                            <textarea name="message" required maxLength={8000} rows={6} value={form.message} onChange={set("message")} />
                        </label>
                        <div className="gl-card-send">
                            <button type="submit" disabled={sending}>
                                {sending ? "Leaving it…" : "Leave at the desk"}
                            </button>
                            <p role="status" aria-live="polite" className={status.type === "error" ? "is-error" : undefined}>
                                {status.text}
                            </p>
                        </div>
                    </form>
                </section>

                <div className="gl-info-side">
                    <section aria-labelledby="gl-find">
                        <h2 id="gl-find">Find the artist</h2>
                        <ul className="gl-ways">
                            {content.contacts.map((link) => (
                                <li key={link.id}>
                                    <span>{link.label}</span>
                                    <a href={link.href} {...(String(link.href).startsWith("mailto:") ? {} : external)}>
                                        {link.value || link.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section aria-labelledby="gl-catalogue">
                        <h2 id="gl-catalogue">Catalogue</h2>
                        <p>
                            <a href={content.resumeHref} download>
                                Download the catalogue
                            </a>{" "}
                            (résumé, PDF).
                        </p>
                    </section>

                    {content.photos.contact && (
                        <div className="gl-work gl-info-photo">
                            <span className="gl-piece">
                                <Artwork src={content.photos.contact} alt="Ivhel Nales on a mountain summit" width={900} />
                            </span>
                            <div className="gl-label">
                                <p className="gl-label-title">
                                    <i>On location</i>
                                </p>
                                <p className="gl-label-credit">Photograph</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}


/* ---------- the exhibition ---------- */

const PAGES = { home: Lobby, projects: Works, certificates: Paper, about: Statement, contact: Information };

function Gallery({ page }) {
    const { content } = usePlay();
    const [open, setOpen] = useState(null);
    const [lit, setLit] = useState(null);
    const Room = PAGES[page] || Lobby;

    // every work keeps its catalogue number wherever it hangs
    const numbers = useMemo(() => new Map(content.projects.map((project, index) => [project.id, index + 1])), [content.projects]);

    const close = useCallback(() => setOpen(null), []);

    const hang = (props) => <Hang key={props.id} {...props} numbers={numbers} lit={lit} onLight={setLit} onOpen={setOpen} />;

    return (
        <div
            className="gl"
            data-dim={lit ? "" : undefined}
            onPointerDown={(event) => {
                if (lit && !event.target.closest(".gl-work")) setLit(null);
            }}
        >
            <header className="gl-head">
                <PageLink to="home" className="gl-mark">
                    <span>{content.hero.name}</span>
                    <span className="gl-mark-sub">Works{content.years ? `, ${content.years.first}–${content.years.last}` : ""}</span>
                </PageLink>
                <nav className="gl-nav" aria-label="Rooms">
                    {ROOMS.map((room) => (
                        <PageLink key={room.id} to={room.id}>
                            {room.no && <span className="gl-nav-no">{room.no}</span>}
                            {room.label}
                        </PageLink>
                    ))}
                </nav>
            </header>

            <main className="gl-main">
                <Room hang={hang} numbers={numbers} onOpen={setOpen} />
            </main>

            <footer className="gl-foot">
                <div>
                    <p className="gl-foot-title">
                        {content.hero.name}: Works{content.years ? `, ${content.years.first}–${content.years.last}` : ""}
                    </p>
                    <p>{content.hero.role}</p>
                </div>
                <FloorPlan />
            </footer>

            <PlayDialog open={Boolean(open)} onClose={close} label={open ? `${open.name}, wall text` : "Wall text"} className="gl-dialog">
                {open && <WallText project={open} onClose={close} />}
            </PlayDialog>
        </div>
    );
}

export default Gallery;
