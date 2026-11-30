import { useCallback, useRef, useState } from "react";

import { usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import PlayDialog from "../../kit/PlayDialog";
import { projectFacts, sizedImage } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";
import { usePointerVars } from "../../kit/hooks";

import "@fontsource-variable/cormorant-garamond";
import "@fontsource/cutive-mono/400.css";
import "./vitrine.css";

// ============================================================
// VITRINE (`glassmorphism`): a natural-history museum hall
// ============================================================
//
// Real glass, not frosted panels: display cases with edge
// highlights, reflections and a plinth; each project is a
// specimen on a mount with a typed tag on a string. Status reads
// as a collection's: catalogued, being prepared, or expected.
//
// Signature: the cursor is the gallery light (Full, mouse). A
// warm pool follows the pointer through the hall and the glass
// reflections slide as it moves.
// ============================================================

const HALLS = [
    { id: "home", label: "Main hall" },
    { id: "projects", label: "Specimens" },
    { id: "certificates", label: "Documents" },
    { id: "about", label: "The collector" },
    { id: "contact", label: "Ask a curator" },
];

const STATE = { complete: "Catalogued", incomplete: "Being prepared", planned: "Expected" };
const pad3 = (n) => String(n).padStart(3, "0");


function Case({ project, number, onOpen }) {
    const facts = projectFacts(project);
    return (
        <li className="vt-item">
            <button type="button" className="vt-case" onClick={() => onOpen(project)} aria-label={`Specimen ${number}, ${project.name}. Open the case`}>
                <span className="vt-specimen">
                    {facts.cover ? <img src={sizedImage(facts.cover, 800)} alt="" loading="lazy" /> : <span className="vt-empty">Specimen expected</span>}
                </span>
                <span className="vt-glass" aria-hidden="true" />
            </button>
            <p className="vt-tag">
                <span>No. {pad3(number)}</span>
                <b>{project.name}</b>
                <span>{project.type}</span>
                <span>{STATE[facts.statusKey]}</span>
            </p>
        </li>
    );
}

function OpenCase({ project, number, onClose }) {
    const facts = projectFacts(project);
    const [view, setView] = useState(0);
    const shots = facts.shots;
    return (
        <div className="vt-open">
            <div className="vt-open-art">
                {shots.length ? <img src={sizedImage(shots[view], 1300)} alt={`${project.name}, view ${view + 1} of ${shots.length}`} /> : <p className="vt-empty">Specimen expected</p>}
                {shots.length > 1 && (
                    <p className="vt-open-nav">
                        <button type="button" onClick={() => setView((view - 1 + shots.length) % shots.length)} aria-label="Previous view">
                            ←
                        </button>
                        {view + 1} / {shots.length}
                        <button type="button" onClick={() => setView((view + 1) % shots.length)} aria-label="Next view">
                            →
                        </button>
                    </p>
                )}
            </div>
            <div className="vt-open-text">
                <p className="vt-mono">
                    Specimen No. {pad3(number)} · {STATE[facts.statusKey]}
                </p>
                <h2>{project.name}</h2>
                <p className="vt-muted">{project.type}</p>
                <p className="vt-lede">{facts.summary}</p>
                {facts.sections.flatMap((section) => section.texts).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                ))}
                {Object.entries({ learned: "Observations", challenges: "Difficulties", technical: "Preparation", reflection: "Remarks" }).map(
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
                {facts.techs.length > 0 && <p className="vt-mono">Preserved in: {facts.techs.join(", ")}</p>}
                {facts.links.length > 0 && (
                    <p className="vt-links">
                        {facts.links.map((link) => (
                            <a key={link.kind} href={link.href} target="_blank" rel="noreferrer">
                                {link.label} ↗
                            </a>
                        ))}
                    </p>
                )}
            </div>
            <button type="button" className="vt-close" onClick={onClose}>
                Close the case
            </button>
        </div>
    );
}


// the journey, as the collector's dated field notes
function FieldNotes({ journey }) {
    return (
        <ol className="vt-log">
            {journey.map((entry) => (
                <li key={entry.id}>
                    <span className="vt-mono">{entry.year}</span> <b>{entry.title}.</b> {entry.description}
                </li>
            ))}
        </ol>
    );
}

// the skills, as the collections the museum holds
function Collections({ skills }) {
    return (
        <ul className="vt-log">
            {skills.map((skill) => (
                <li key={skill.id}>
                    <b>{skill.name}:</b> {skill.items.join(", ")}
                </li>
            ))}
        </ul>
    );
}

function Hall({ onOpen, numbers }) {
    const { content } = usePlay();
    const { hero, bio, featured, skills, journey, contacts } = content;
    const central = [featured.feature, featured.side, ...featured.row].filter(Boolean);
    const rest = featured.also.filter(Boolean);
    const email = contacts.find((link) => String(link.href).startsWith("mailto:"));
    return (
        <>
            <header className="vt-placard">
                <h1>{hero.name}</h1>
                <p className="vt-role">{hero.role}</p>
                <p>{hero.description}</p>
                {bio && <p className="vt-muted">{bio}</p>}
            </header>
            <section className="vt-room" aria-labelledby="vt-central">
                <h2 id="vt-central">The central hall</h2>
                <ul className="vt-cases">
                    {central.map((project) => (
                        <Case key={project.id} project={project} number={numbers.get(project.id)} onOpen={onOpen} />
                    ))}
                </ul>
            </section>

            {rest.length > 0 && (
                <section className="vt-room" aria-labelledby="vt-register">
                    <h2 id="vt-register">The accession register</h2>
                    <p className="vt-muted">Every other specimen in the collection. Each opens its case.</p>
                    <ol className="vt-register">
                        {rest.map((project) => (
                            <li key={project.id}>
                                <button type="button" onClick={() => onOpen(project)}>
                                    <span>No. {pad3(numbers.get(project.id))}</span>
                                    <b>{project.name}</b>
                                    <span>{project.type}</span>
                                    <span>{STATE[projectFacts(project).statusKey]}</span>
                                </button>
                            </li>
                        ))}
                    </ol>
                    <p className="vt-more">
                        <PageLink to="projects">Walk through every case →</PageLink>
                    </p>
                </section>
            )}

            <div className="vt-pair">
                {skills.length > 0 && (
                    <section className="vt-room" aria-labelledby="vt-held">
                        <h2 id="vt-held">Collections held</h2>
                        <Collections skills={skills} />
                    </section>
                )}
                {journey.length > 0 && (
                    <section className="vt-room" aria-labelledby="vt-notes-h">
                        <h2 id="vt-notes-h">Field notes</h2>
                        <FieldNotes journey={journey} />
                    </section>
                )}
            </div>

            <section className="vt-room" aria-labelledby="vt-desk-h">
                <div className="vt-desk-card">
                    <h2 id="vt-desk-h">Ask a curator</h2>
                    <p>Questions about a specimen? The desk answers by email.</p>
                    <p className="vt-desk-ways">
                        <PageLink to="contact">Leave an enquiry →</PageLink>
                        {email && <a href={email.href}>{email.value || email.label}</a>}
                    </p>
                </div>
            </section>
        </>
    );
}

function Specimens({ onOpen, numbers }) {
    const { content } = usePlay();
    return (
        <section className="vt-room" aria-labelledby="vt-specimens">
            <h1 id="vt-specimens">Specimens</h1>
            <p className="vt-muted">{content.projects.length} cases. Open one to read its tag in full.</p>
            <ul className="vt-cases">
                {content.projects.map((project) => (
                    <Case key={project.id} project={project} number={numbers.get(project.id)} onOpen={onOpen} />
                ))}
            </ul>
        </section>
    );
}

function Documents() {
    const { content } = usePlay();
    return (
        <section className="vt-room" aria-labelledby="vt-docs">
            <h1 id="vt-docs">Documents</h1>
            <p className="vt-muted">A flat case of papers, each with where it can be checked.</p>
            <ul className="vt-flat">
                {content.certificates.map((certificate, index) => (
                    <li key={certificate.id}>
                        {certificate.src && <img src={certificate.src} alt={`${certificate.title} certificate`} loading="lazy" />}
                        <p className="vt-tag">
                            <span>Doc. {pad3(index + 1)}</span>
                            <b>{certificate.title}</b>
                            <span>{certificate.issuer}</span>
                            {certificate.verifyUrl && (
                                <a href={certificate.verifyUrl} target="_blank" rel="noreferrer">
                                    Verify ↗
                                </a>
                            )}
                        </p>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function Collector() {
    const { content } = usePlay();
    const { hero, about, journey, skills, awards, hobbies, photos } = content;
    return (
        <section className="vt-room vt-notes" aria-labelledby="vt-collector">
            <div className="vt-portrait">
                <img src={photos.portrait} alt={`Portrait of ${hero.name}`} />
                <span className="vt-glass" aria-hidden="true" />
            </div>
            <div className="vt-notes-text">
                <h1 id="vt-collector">The collector</h1>
                <p className="vt-lede">{about.title}</p>
                <p>{about.description}</p>
                <h2>Field notes</h2>
                <FieldNotes journey={journey} />
                <h2>Collections held</h2>
                <Collections skills={skills} />
                {awards.length > 0 && (
                    <p className="vt-muted">
                        <b>Honours:</b> {awards.map((award) => award.title).join("; ")}.
                    </p>
                )}
                {hobbies.length > 0 && (
                    <p className="vt-muted">
                        <b>Also collects:</b> {hobbies.map((hobby) => hobby.title).join(", ")}.
                    </p>
                )}
            </div>
        </section>
    );
}

function Curator() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-glassmorphism");
    return (
        <section className="vt-room" aria-labelledby="vt-curator">
            <h1 id="vt-curator">Ask a curator</h1>
            <div className="vt-desk">
                <form className="vt-form" onSubmit={submit}>
                    <input {...trap} />
                    {[
                        ["name", "Your name", "name", "text"],
                        ["email", "Your email", "email", "email"],
                        ["subject", "Your enquiry", "off", "text"],
                    ].map(([key, label, auto, type]) => (
                        <label key={key}>
                            <span>{label}</span>
                            <input name={key} type={type} autoComplete={auto} required maxLength={key === "email" ? 320 : 300} value={form[key]} onChange={set(key)} />
                        </label>
                    ))}
                    <label>
                        <span>Details</span>
                        <textarea name="message" required maxLength={8000} rows={5} value={form.message} onChange={set("message")} />
                    </label>
                    <div className="vt-send">
                        <button type="submit" disabled={sending}>
                            {sending ? "Sending…" : "Send to the curator"}
                        </button>
                        <p role="status" aria-live="polite">
                            {status.text}
                        </p>
                    </div>
                </form>
                <ul className="vt-log">
                    {content.contacts.map((link) => (
                        <li key={link.id}>
                            <b>{link.label}:</b>{" "}
                            <a href={link.href} {...(String(link.href).startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })}>
                                {link.value || link.label}
                            </a>
                        </li>
                    ))}
                    <li>
                        <b>Catalogue:</b>{" "}
                        <a href={content.resumeHref} download>
                            résumé (PDF)
                        </a>
                    </li>
                </ul>
            </div>
        </section>
    );
}


const PAGES = { home: Hall, projects: Specimens, certificates: Documents, about: Collector, contact: Curator };

function Vitrine({ page }) {
    const { content, tier } = usePlay();
    const rootRef = useRef(null);
    const [open, setOpen] = useState(null);
    usePointerVars(rootRef, tier === "full");
    const Page = PAGES[page] || Hall;
    const numbers = new Map(content.projects.map((project, index) => [project.id, index + 1]));
    const close = useCallback(() => setOpen(null), []);

    return (
        <div ref={rootRef} className="vt">
            <nav className="vt-nav" aria-label="Halls">
                {HALLS.map((hall) => (
                    <PageLink key={hall.id} to={hall.id}>
                        {hall.label}
                    </PageLink>
                ))}
            </nav>
            <main className="vt-main">
                <Page onOpen={setOpen} numbers={numbers} />
            </main>
            <footer className="vt-foot">
                <p>The collection of {content.hero.name}. Please do not tap on the glass.</p>
            </footer>
            <PlayDialog open={Boolean(open)} onClose={close} label={open ? `${open.name}, open case` : "Case"} className="vt-dialog">
                {open && <OpenCase project={open} number={numbers.get(open.id)} onClose={close} />}
            </PlayDialog>
        </div>
    );
}

export default Vitrine;
