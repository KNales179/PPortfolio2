import { useCallback, useEffect, useRef, useState } from "react";

import { usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import PlayDialog from "../../kit/PlayDialog";
import { projectFacts, sizedImage } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";
import { useInView } from "../../kit/hooks";
import ShapedImg from "../../kit/ShapedImg";

import "@fontsource/anton/400.css";
import "@fontsource/bungee/400.css";
import "@fontsource/space-mono/400.css";
import "@fontsource/space-mono/700.css";
import "./posters.css";

// ============================================================
// FLY-POSTING (`maximalism`): a city wall of pasted-up posters
// ============================================================
//
// Loud on purpose: fluoro paper, torn edges, staples, wheatpaste
// wrinkles, screenshots photocopied in halftone onto the paper.
// Home is a gig poster with the projects as tour dates and
// tear-off tabs for the contact links; Work is a poster per
// project; About is a festival line-up.
//
// Signature: scrolling pastes the next poster over the last. Each
// one sticks, the next slaps on top, crooked and wet, and the
// gloss dries off. With reduced motion the posters simply hang
// in order on the wall.
// ============================================================

const PAPERS = ["#ff4fa3", "#ffe53b", "#6cff7a", "#ff8a3d", "#47e5ff", "#f7f3ea"];
const TILTS = [-2.2, 1.6, -1.1, 2.4, -1.8, 0.9, -2.6, 1.3, -0.7];
const SHIFTS = [0, 18, -14, 10, -20, 6, 14, -8, 0];

const STAMP = { complete: "Out now", incomplete: "Coming soon", planned: "Planned" };

const SPOTS = [
    { id: "home", label: "Wall" },
    { id: "projects", label: "Work" },
    { id: "certificates", label: "Stickers" },
    { id: "about", label: "Bio" },
    { id: "contact", label: "Take one" },
];


/* ---------- posters ---------- */

function Poster({ index, paper, className = "", label, children }) {
    const ref = useRef(null);
    const pasted = useInView(ref, { margin: "0px 0px -40% 0px" });

    // A poster taller than the screen must be seen to its foot before it
    // sticks, or the next one would paste over its bottom unread. Sticky
    // top may go negative: then it sticks once its bottom is in view.
    useEffect(() => {
        const element = ref.current;
        if (!element) return undefined;
        const update = () => element.style.setProperty("--stick", `${Math.min(14, window.innerHeight - element.offsetHeight - 16)}px`);
        update();
        const observer = new ResizeObserver(update);
        observer.observe(element);
        window.addEventListener("resize", update);
        return () => {
            observer.disconnect();
            window.removeEventListener("resize", update);
        };
    }, []);

    return (
        <section
            ref={ref}
            className={`fp-poster ${className}`.trim()}
            aria-label={label}
            data-pasted={pasted ? "" : undefined}
            style={{
                "--paper": paper || PAPERS[index % PAPERS.length],
                "--tilt": `${TILTS[index % TILTS.length]}deg`,
                "--shift": `${SHIFTS[index % SHIFTS.length]}px`,
            }}
        >
            <div className="fp-sheet">
                <span className="fp-staple is-left" aria-hidden="true" />
                <span className="fp-staple is-right" aria-hidden="true" />
                {children}
            </div>
        </section>
    );
}

// a screenshot, photocopied onto the poster's paper
function Print({ src, alt = "", width = 900, className = "" }) {
    if (!src) return null;
    return (
        <span className={`fp-print ${className}`.trim()}>
            <ShapedImg src={sizedImage(src, width)} alt={alt} loading="lazy" />
        </span>
    );
}

function TearOffs({ links, resume }) {
    return (
        <ul className="fp-tabs" aria-label="Tear-off tabs">
            <li className="fp-tab-gone" aria-hidden="true" />
            {links.map((link) => (
                <li key={link.id}>
                    <a href={link.href} {...(String(link.href).startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })}>
                        <b>{link.label}</b>
                        <span>{link.value || link.label}</span>
                    </a>
                </li>
            ))}
            {resume && (
                <li>
                    <a href={resume} download>
                        <b>Résumé</b>
                        <span>PDF</span>
                    </a>
                </li>
            )}
        </ul>
    );
}


/* ---------- the flyer (project details) ---------- */

function Flyer({ project, onClose }) {
    const facts = projectFacts(project);
    return (
        <div className="fp-flyer">
            <div className="fp-flyer-paper">
                <h2>{project.name}</h2>
                <p className="fp-flyer-type">
                    {project.type} · <b>{STAMP[facts.statusKey]}</b>
                </p>
                {facts.shots.length > 0 && (
                    <div className="fp-flyer-shots">
                        {facts.shots.slice(0, 4).map((shot, index) => (
                            <Print key={shot} src={shot} alt={`${project.name}, screen ${index + 1}`} width={600} />
                        ))}
                    </div>
                )}
                <p className="fp-flyer-lede">{facts.summary}</p>
                {facts.sections.flatMap((section) => section.texts).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                ))}
                {facts.notes.reflection.length > 0 && <blockquote>“{facts.notes.reflection[0]}”</blockquote>}
                {facts.techs.length > 0 && (
                    <p className="fp-feat">
                        <b>Featuring</b> {facts.techs.join(" · ")}
                    </p>
                )}
                {facts.links.length > 0 && (
                    <p className="fp-flyer-links">
                        {facts.links.map((link) => (
                            <a key={link.kind} href={link.href} target="_blank" rel="noreferrer">
                                {link.label} ↗
                            </a>
                        ))}
                    </p>
                )}
                <button type="button" className="fp-flyer-close" onClick={onClose}>
                    Pocket the flyer
                </button>
            </div>
        </div>
    );
}


/* ---------- walls ---------- */

function Wall() {
    const { content } = usePlay();
    const { hero, featured, years, contacts, projects, certificates, resumeHref, skills, journey, strengths } = content;
    const dates = [featured.feature, featured.side, ...featured.row, ...featured.also].filter(Boolean);
    const soon = projects.filter((project) => projectFacts(project).statusKey === "incomplete");

    return (
        <div className="fp-stack">
            <Poster index={0} paper="#ff4fa3" className="is-gig" label="Gig poster">
                <span className="fp-burst" aria-hidden="true">
                    Live!
                </span>
                <h1 className="fp-head">{hero.name}</h1>
                <p className="fp-sub">{hero.role}</p>
                <ol className="fp-dates" aria-label="On tour">
                    {dates.map((project) => (
                        <li key={project.id}>
                            <b>{project.name}</b>
                            <span>{project.type}</span>
                            <i>{STAMP[projectFacts(project).statusKey]}</i>
                        </li>
                    ))}
                </ol>
                <p className="fp-small">
                    On tour {years ? `${years.first}–${years.last}` : ""} · all ages · free entry
                </p>
                <TearOffs links={contacts} resume={resumeHref} />
            </Poster>

            <Poster index={1} paper="#ffe53b" className="is-manifesto" label="Manifesto">
                <p className="fp-manifesto">“{hero.description}”</p>
                <p className="fp-small">– {hero.name}</p>
            </Poster>

            {soon.length > 0 && (
                <Poster index={2} paper="#47e5ff" className="is-soon" label="Coming soon">
                    <p className="fp-bungee">Coming soon</p>
                    {soon.map((project) => (
                        <div key={project.id} className="fp-soon">
                            <Print src={projectFacts(project).cover} alt={`${project.name}, a screen`} width={700} />
                            <h2 className="fp-head is-mid">{project.name}</h2>
                            <p>{project.type}</p>
                        </div>
                    ))}
                    <p className="fp-small">
                        <PageLink to="projects">See every poster →</PageLink>
                    </p>
                </Poster>
            )}

            {skills.length > 0 && (
                <Poster index={3} paper="#6cff7a" className="is-lineup" label="Line-up">
                    <p className="fp-bungee">The line-up</p>
                    {skills.map((skill, index) => (
                        <p key={skill.id} className={`fp-act is-${Math.min(index, 3)}`}>
                            <span>{skill.name}:</span> {skill.items.join(" · ")}
                        </p>
                    ))}
                    {strengths.length > 0 && <p className="fp-small">Also on the bill: {strengths.map((strength) => strength.title).join(", ")}.</p>}
                </Poster>
            )}

            {journey.length > 0 && (
                <Poster index={4} paper="#ff8a3d" className="is-history" label="Tour history">
                    <p className="fp-bungee">Tour history</p>
                    <ol className="fp-dates">
                        {journey.map((entry) => (
                            <li key={entry.id}>
                                <b>{entry.year}</b>
                                <span>{entry.title}</span>
                            </li>
                        ))}
                    </ol>
                    <p className="fp-small">
                        <PageLink to="about">The full story →</PageLink>
                    </p>
                </Poster>
            )}

            <Poster index={5} paper="#f7f3ea" className="is-stick" label="Stickers">
                <p className="fp-bungee">Stick with it</p>
                <p className="fp-manifesto is-small">
                    {projects.length} projects, {certificates.length} certificates, one wall.
                </p>
                <p className="fp-small">
                    <PageLink to="certificates">Read the stickers →</PageLink> · <PageLink to="contact">Need a developer? Take one →</PageLink>
                </p>
            </Poster>
        </div>
    );
}

function Work({ onFlyer }) {
    const { content } = usePlay();
    return (
        <div className="fp-stack">
            {content.projects.map((project, index) => {
                const facts = projectFacts(project);
                return (
                    <Poster key={project.id} index={index} className={`is-work ${index % 2 ? "is-alt" : ""}`} label={`${project.name} poster`}>
                        <span className="fp-stamp">{STAMP[facts.statusKey]}</span>
                        <h2 className={index % 2 ? "fp-bungee is-name" : "fp-head"}>{project.name}</h2>
                        <p className="fp-sub">{project.type}</p>
                        {facts.cover ? <Print src={facts.cover} alt={`${project.name}, a screen`} /> : <p className="fp-tba">Poster art to be announced</p>}
                        <p className="fp-body">{facts.summary}</p>
                        {facts.techs.length > 0 && (
                            <p className="fp-feat">
                                <b>Featuring</b> {facts.techs.slice(0, 6).join(" · ")}
                            </p>
                        )}
                        <button type="button" className="fp-grab" onClick={() => onFlyer(project)}>
                            Grab a flyer
                        </button>
                    </Poster>
                );
            })}
        </div>
    );
}

function Stickers() {
    const { content } = usePlay();
    return (
        <div className="fp-stack">
            <Poster index={4} paper="#ff8a3d" className="is-sticker-wall" label="Certificates, stuck on">
                <h1 className="fp-head">Stickers</h1>
                <p className="fp-sub">Certificates, slapped on. Each one says where to check it.</p>
                <ul className="fp-stickers">
                    {content.certificates.map((certificate, index) => (
                        <li key={certificate.id} style={{ "--r": `${[-6, 5, -3, 7][index % 4]}deg` }}>
                            <a href={certificate.verifyUrl || certificate.src} target="_blank" rel="noreferrer" aria-label={`${certificate.title}, by ${certificate.issuer}. Check it (opens a new tab)`}>
                                {certificate.src && <img src={certificate.src} alt="" loading="lazy" />}
                                <b>{certificate.title}</b>
                                <span>{certificate.issuer} · check it ↗</span>
                            </a>
                        </li>
                    ))}
                </ul>
                {content.awards.length > 0 && (
                    <ul className="fp-badges" aria-label="Awards">
                        {content.awards.map((award) => (
                            <li key={award.id}>
                                <b>{award.title}</b>
                                <span>{award.category}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </Poster>
        </div>
    );
}

function Bio() {
    const { content } = usePlay();
    const { hero, about, journey, skills, strengths, hobbies, photos } = content;

    return (
        <div className="fp-stack">
            <Poster index={5} paper="#f7f3ea" className="is-bio" label="Bio poster">
                <h1 className="fp-head">The developer</h1>
                <div className="fp-bio">
                    <Print src={photos.portrait} alt={`Portrait of ${hero.name}`} width={800} className="is-portrait" />
                    <div>
                        <p className="fp-manifesto is-small">{about.title}</p>
                        <p className="fp-body">{about.description}</p>
                    </div>
                </div>
            </Poster>

            <Poster index={6} paper="#6cff7a" className="is-lineup" label="Line-up">
                <p className="fp-bungee">The line-up</p>
                {skills.map((skill, index) => (
                    <p key={skill.id} className={`fp-act is-${Math.min(index, 3)}`}>
                        <span>{skill.name}:</span> {skill.items.join(" · ")}
                    </p>
                ))}
                <p className="fp-small">
                    Also on the bill: {strengths.map((strength) => strength.title).join(", ")}.
                </p>
            </Poster>

            <Poster index={7} paper="#ffe53b" className="is-history" label="Tour history">
                <p className="fp-bungee">Tour history</p>
                <ol className="fp-dates">
                    {journey.map((entry) => (
                        <li key={entry.id}>
                            <b>{entry.year}</b>
                            <span>{entry.title}</span>
                        </li>
                    ))}
                </ol>
                {hobbies.length > 0 && <p className="fp-small">Off stage: {hobbies.map((hobby) => hobby.title).join(", ")}.</p>}
            </Poster>
        </div>
    );
}

function TakeOne() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-maximalism");

    return (
        <div className="fp-stack">
            <Poster index={8} paper="#47e5ff" className="is-take" label="Need a developer? Take one">
                <h1 className="fp-head">Need a developer?</h1>
                <p className="fp-bungee">Take one</p>
                {content.photos.contact && <Print src={content.photos.contact} alt={`${content.hero.name} on a mountain summit`} width={900} />}
                <TearOffs links={content.contacts} resume={content.resumeHref} />
            </Poster>

            <Poster index={2} paper="#f7f3ea" className="is-note" label="Leave a note">
                <p className="fp-bungee">Leave a note</p>
                <form className="fp-form" onSubmit={submit}>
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
                        <span>The note</span>
                        <textarea name="message" required maxLength={8000} rows={5} value={form.message} onChange={set("message")} />
                    </label>
                    <div className="fp-send">
                        <button type="submit" disabled={sending}>
                            {sending ? "Pasting it up…" : "Paste it up"}
                        </button>
                        <p role="status" aria-live="polite" className={status.type === "error" ? "is-error" : undefined}>
                            {status.text}
                        </p>
                    </div>
                </form>
            </Poster>
        </div>
    );
}


/* ---------- the wall ---------- */

const PAGES = { home: Wall, projects: Work, certificates: Stickers, about: Bio, contact: TakeOne };

function FlyPosting({ page }) {
    const [flyer, setFlyer] = useState(null);
    const Page = PAGES[page] || Wall;
    const close = useCallback(() => setFlyer(null), []);

    return (
        <div className="fp">
            <header className="fp-bar">
                <PageLink to="home" className="fp-tag">
                    IVHEL<span>WAS HERE</span>
                </PageLink>
                <nav aria-label="Spots on the wall">
                    {SPOTS.map((spot, index) => (
                        <PageLink key={spot.id} to={spot.id} style={{ "--paper": PAPERS[index], "--r": `${TILTS[index] * 1.4}deg` }}>
                            {spot.label}
                        </PageLink>
                    ))}
                </nav>
            </header>
            <main className="fp-main">
                <Page onFlyer={setFlyer} />
            </main>
            <footer className="fp-foot">
                <p>Bill posters will be prosecuted. Kidding: paste away.</p>
            </footer>
            <PlayDialog open={Boolean(flyer)} onClose={close} label={flyer ? `${flyer.name} flyer` : "Flyer"} className="fp-dialog">
                {flyer && <Flyer project={flyer} onClose={close} />}
            </PlayDialog>
        </div>
    );
}

export default FlyPosting;
