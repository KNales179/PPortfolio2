import { useCallback, useRef, useState } from "react";

import { usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import PlayDialog from "../../kit/PlayDialog";
import { projectFacts, sizedImage } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";
import { useInView } from "../../kit/hooks";
import { useIsLight } from "../../kit/luminance";

import "@fontsource/im-fell-english/400.css";
import "@fontsource/im-fell-english/400-italic.css";
import "@fontsource-variable/eb-garamond/index.css";
import "@fontsource-variable/eb-garamond/wght-italic.css";
import "./cyanotype.css";

// ============================================================
// CYANOTYPE (`blueprint`): Impressions of Everyday Apps
// ============================================================
//
// After Anna Atkins' photograms (1843): every project is a
// plate, a cream print with a brush-coated Prussian-blue field
// and the screenshot turned into a white impression on it,
// captioned in IM Fell. The home page is the title page; the
// about page is the photographer's notes; contact takes orders.
//
// Signature: a print develops as it comes into view. It starts
// as pale yellow-green sensitised paper and the blue washes in
// unevenly from two corners; the white image only appears as the
// blue develops around it, as it does in the wash.
// ============================================================

const SECTIONS = [
    { id: "home", label: "Title" },
    { id: "projects", label: "Plates" },
    { id: "certificates", label: "Certificates" },
    { id: "about", label: "Notes" },
    { id: "contact", label: "Orders" },
];

const ROMAN = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
const roman = (n) => {
    let left = n;
    let out = "";
    for (const [value, numeral] of ROMAN) {
        while (left >= value) {
            out += numeral;
            left -= value;
        }
    }
    return out;
};

// A photogram prints its marks white on blue. Screens and papers
// that are mostly light would print as a white slab, so those are
// inverted: their text and lines come out white on the blue field.
// Photographs (portraits) are printed as they are.
const useInvert = (adaptive) => useIsLight(adaptive);

const STATE = { complete: "printed and fixed", incomplete: "still in the wash", planned: "paper not yet exposed" };
const caseLower = (text) => String(text || "").toLowerCase();


/* ---------- a print ---------- */

// A cream print with a brushed blue field that develops in view.
// `children` are drawn in white on the field (titles, photograms).
function Print({ src, alt = "", children, caption, className = "", width = 1000, onOpen, label, adaptive = false }) {
    const ref = useRef(null);
    const developed = useInView(ref, { margin: "0px 0px -12% 0px" });
    const [invert, onLoad] = useInvert(adaptive);

    const field = (
        <span className="cy-field" data-invert={invert ? "" : undefined}>
            {src && <img className="cy-gram" src={sizedImage(src, width)} alt={alt} loading="lazy" crossOrigin={adaptive ? "anonymous" : undefined} onLoad={onLoad} />}
            {children}
        </span>
    );

    return (
        <figure ref={ref} className={`cy-print ${className}`.trim()} data-dev={developed ? "on" : undefined}>
            {onOpen ? (
                <button type="button" className="cy-print-open" onClick={onOpen} aria-label={label}>
                    {field}
                </button>
            ) : (
                field
            )}
            {caption && <figcaption>{caption}</figcaption>}
        </figure>
    );
}

function PlateCaption({ number, project }) {
    return (
        <>
            <span className="cy-plate-no">Plate {roman(number)}.</span> <i>{project.name}</i>, {caseLower(project.type)}.
        </>
    );
}


/* ---------- the plate, opened ---------- */

function PlateSheet({ project, number, onClose }) {
    const facts = projectFacts(project);
    const [view, setView] = useState(0);
    const [original, setOriginal] = useState(false);
    const [invert, onLoad] = useInvert(true);
    const shots = facts.shots;

    return (
        <div className="cy-sheet">
            <div className="cy-sheet-art">
                {shots.length > 0 ? (
                    <span className={`cy-field cy-sheet-field${original ? " is-original" : ""}`} data-invert={invert ? "" : undefined}>
                        <img className="cy-gram" crossOrigin="anonymous" onLoad={onLoad} src={sizedImage(shots[view], 1400)} alt={`${project.name}, ${original ? "original screen" : "impression"} ${view + 1} of ${shots.length}`} />
                    </span>
                ) : (
                    <span className="cy-field cy-sheet-field cy-unexposed">
                        <span className="cy-field-text">Paper not yet exposed</span>
                    </span>
                )}
                <div className="cy-sheet-tools">
                    {shots.length > 0 && (
                        <button type="button" aria-pressed={original} onClick={() => setOriginal((value) => !value)}>
                            {original ? "Show the impression" : "Show the original"}
                        </button>
                    )}
                    {shots.length > 1 && (
                        <>
                            <button type="button" onClick={() => setView((view - 1 + shots.length) % shots.length)} aria-label="Previous impression">
                                ←
                            </button>
                            <span>
                                {view + 1} / {shots.length}
                            </span>
                            <button type="button" onClick={() => setView((view + 1) % shots.length)} aria-label="Next impression">
                                →
                            </button>
                        </>
                    )}
                </div>
            </div>
            <div className="cy-sheet-text">
                <p className="cy-plate-no">Plate {roman(number)}.</p>
                <h2>{project.name}</h2>
                <p className="cy-sheet-type">
                    {project.type}; {STATE[facts.statusKey]}.
                </p>
                <p className="cy-lede">{facts.summary}</p>
                {facts.sections.flatMap((section) => section.texts).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                ))}
                {Object.entries({ learned: "What was learned", challenges: "Difficulties", technical: "Method", reflection: "Reflection" }).map(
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
                    <p className="cy-materials">
                        <i>Materials:</i> {facts.techs.join(", ")}.
                    </p>
                )}
                {facts.links.length > 0 && (
                    <p className="cy-links">
                        {facts.links.map((link) => (
                            <a key={link.kind} href={link.href} target="_blank" rel="noreferrer">
                                {link.label} ↗
                            </a>
                        ))}
                    </p>
                )}
            </div>
            <button type="button" className="cy-close" onClick={onClose}>
                Close the plate
            </button>
        </div>
    );
}


/* ---------- pages ---------- */

function Title({ onOpen, numbers }) {
    const { content } = usePlay();
    const { hero, bio, years, featured, projects, certificates, skills, journey, contacts } = content;
    const email = contacts.find((link) => String(link.href).startsWith("mailto:"));
    const lead = [featured.feature, featured.side, ...featured.row].filter((project) => project && projectFacts(project).cover).slice(0, 3);

    return (
        <>
            <section className="cy-title" aria-labelledby="cy-title-h">
                <Print className="cy-frontis" caption="Frontispiece, printed in sunlight.">
                    <span className="cy-title-type">
                        <span className="cy-title-small">Impressions</span>
                        <span className="cy-title-of">of</span>
                        <span id="cy-title-h" className="cy-title-big">
                            Things Built
                        </span>
                        <span className="cy-title-rule" aria-hidden="true" />
                        <span className="cy-title-small">in cyanotype</span>
                        <span className="cy-title-by">
                            by {hero.name.toUpperCase()}
                            <br />
                            {hero.role}
                            {years ? `, ${years.first}–${years.last}` : ""}
                        </span>
                    </span>
                </Print>
            </section>

            <section className="cy-preface" aria-labelledby="cy-preface-h">
                <h2 id="cy-preface-h">Preface</h2>
                <p className="cy-dropped">{hero.description}</p>
                {bio && <p>{bio}</p>}
            </section>

            {lead.length > 0 && (
                <section className="cy-feature" aria-labelledby="cy-feature-h">
                    <h2 id="cy-feature-h">Plates {roman(numbers.get(lead[0].id))}, and two others</h2>
                    <div className="cy-trio">
                        {lead.map((project) => (
                            <Print
                                key={project.id}
                                src={projectFacts(project).cover}
                                caption={<PlateCaption number={numbers.get(project.id)} project={project} />}
                                onOpen={() => onOpen(project)}
                                label={`Plate ${roman(numbers.get(project.id))}, ${project.name}. Open the plate`}
                                width={800}
                                adaptive
                            />
                        ))}
                    </div>
                </section>
            )}

            <section className="cy-preface" aria-labelledby="cy-list-h">
                <h2 id="cy-list-h">List of plates</h2>
                <ol className="cy-plate-list">
                    {projects.map((project) => (
                        <li key={project.id}>
                            <button type="button" onClick={() => onOpen(project)}>
                                <span className="cy-plate-no">{roman(numbers.get(project.id))}.</span>
                                <i>{project.name}</i>
                                <span>{project.type}</span>
                            </button>
                        </li>
                    ))}
                </ol>
            </section>

            {skills.length > 0 && (
                <section className="cy-preface" aria-labelledby="cy-mat-h">
                    <h2 id="cy-mat-h">Materials</h2>
                    <ul className="cy-list">
                        {skills.map((skill) => (
                            <li key={skill.id}>
                                <i>{skill.name}:</i> {skill.items.join(", ")}.
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {journey.length > 0 && (
                <section className="cy-preface" aria-labelledby="cy-chrono-h">
                    <h2 id="cy-chrono-h">Chronology</h2>
                    <dl className="cy-chrono">
                        {journey.map((entry) => (
                            <div key={entry.id}>
                                <dt>{entry.year}.</dt>
                                <dd>
                                    <i>{entry.title}.</i> {entry.description}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </section>
            )}

            <section className="cy-preface" aria-labelledby="cy-orders-h">
                <h2 id="cy-orders-h">Orders</h2>
                <p>
                    Prints and correspondence by post: <PageLink to="contact">write an order slip</PageLink>
                    {email && (
                        <>
                            , or write to <a href={email.href}>{email.value}</a>
                        </>
                    )}
                    .
                </p>
            </section>

            <nav className="cy-contents" aria-labelledby="cy-contents-h">
                <h2 id="cy-contents-h">Contents</h2>
                <ol>
                    <li>
                        <PageLink to="projects">
                            <span>Plates</span>
                            <i aria-hidden="true" />
                            <span>I–{roman(projects.length)}</span>
                        </PageLink>
                    </li>
                    <li>
                        <PageLink to="certificates">
                            <span>Plates of certificates</span>
                            <i aria-hidden="true" />
                            <span>{certificates.length}</span>
                        </PageLink>
                    </li>
                    <li>
                        <PageLink to="about">
                            <span>Notes of the photographer</span>
                            <i aria-hidden="true" />
                            <span>§</span>
                        </PageLink>
                    </li>
                    <li>
                        <PageLink to="contact">
                            <span>Orders and correspondence</span>
                            <i aria-hidden="true" />
                            <span>§</span>
                        </PageLink>
                    </li>
                </ol>
            </nav>
        </>
    );
}

function Plates({ onOpen, numbers }) {
    const { content } = usePlay();

    return (
        <>
            <header className="cy-head">
                <h1>Plates</h1>
                <p>
                    {content.projects.length} impressions, I to {roman(content.projects.length)}, each printed from a screen of the working app. Open a plate
                    to read its notes, or to see the original.
                </p>
            </header>
            <ol className="cy-plates">
                {content.projects.map((project) => {
                    const facts = projectFacts(project);
                    const number = numbers.get(project.id);
                    return (
                        <li key={project.id}>
                            <Print
                                src={facts.cover}
                                caption={<PlateCaption number={number} project={project} />}
                                onOpen={() => onOpen(project)}
                                label={`Plate ${roman(number)}, ${project.name}. Open the plate`}
                                adaptive
                            >
                                {!facts.cover && <span className="cy-field-text">Paper not yet exposed</span>}
                            </Print>
                            <div className="cy-plate-notes">
                                <p>{facts.summary}</p>
                                <p className="cy-state">
                                    <i>{STATE[facts.statusKey]}</i>
                                    {facts.techs.length > 0 && ` · ${facts.techs.slice(0, 4).join(", ")}${facts.techs.length > 4 ? "…" : ""}`}
                                </p>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </>
    );
}

function Certificates() {
    const { content } = usePlay();
    return (
        <>
            <header className="cy-head">
                <h1>Plates of certificates</h1>
                <p>{content.certificates.length} papers, printed from the originals. Each caption says where the original can be checked.</p>
            </header>
            <ul className="cy-certs">
                {content.certificates.map((certificate, index) => (
                    <li key={certificate.id}>
                        <Print
                            src={certificate.src}
                            alt={`${certificate.title} certificate, as a cyanotype`}
                            width={900}
                            adaptive
                            caption={
                                <>
                                    <span className="cy-plate-no">Fig. {index + 1}.</span> <i>{certificate.title}</i>, issued by {certificate.issuer}.{" "}
                                    {certificate.verifyUrl && (
                                        <a href={certificate.verifyUrl} target="_blank" rel="noreferrer">
                                            Check the original ↗
                                        </a>
                                    )}
                                </>
                            }
                        />
                    </li>
                ))}
            </ul>
        </>
    );
}

function Notes() {
    const { content } = usePlay();
    const { hero, about, journey, skills, awards, hobbies, strengths, photos } = content;

    return (
        <>
            <header className="cy-head">
                <h1>Notes of the photographer</h1>
            </header>
            <div className="cy-notes">
                <Print src={photos.portrait} alt={`Portrait of ${hero.name}, as a cyanotype`} width={900} className="cy-portrait" caption="The photographer." />
                <div className="cy-notes-text">
                    <p className="cy-notes-lede">
                        <i>{about.title}</i>
                    </p>
                    <p className="cy-dropped">{about.description}</p>

                    <h2>Chronology</h2>
                    <dl className="cy-chrono">
                        {journey.map((entry) => (
                            <div key={entry.id}>
                                <dt>{entry.year}.</dt>
                                <dd>
                                    <i>{entry.title}.</i> {entry.description}
                                </dd>
                            </div>
                        ))}
                    </dl>

                    <h2>Method</h2>
                    <ul className="cy-list">
                        {strengths.map((strength) => (
                            <li key={strength.id}>
                                <i>{strength.title}.</i> {strength.description}
                            </li>
                        ))}
                    </ul>

                    <h2>Materials</h2>
                    <ul className="cy-list">
                        {skills.map((skill) => (
                            <li key={skill.id}>
                                <i>{skill.name}:</i> {skill.items.join(", ")}.
                            </li>
                        ))}
                    </ul>

                    {awards.length > 0 && (
                        <>
                            <h2>Honours</h2>
                            <ul className="cy-list">
                                {awards.map((award) => (
                                    <li key={award.id}>
                                        <i>{award.title}</i> ({award.category}). {award.description}
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}

                    {hobbies.length > 0 && (
                        <p className="cy-pursuits">
                            <i>Other pursuits:</i> {hobbies.map((hobby) => hobby.title).join("; ")}.
                        </p>
                    )}
                </div>
            </div>
        </>
    );
}

function Orders() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-blueprint");

    return (
        <>
            <header className="cy-head">
                <h1>Orders and correspondence</h1>
                <p>Write for prints, for work, or just to say so. Every letter is answered by email.</p>
            </header>
            <div className="cy-orders">
                <form className="cy-slip" onSubmit={submit}>
                    <input {...trap} />
                    <p className="cy-slip-head">Order slip</p>
                    <label>
                        <span>Name</span>
                        <input name="name" autoComplete="name" required maxLength={200} value={form.name} onChange={set("name")} />
                    </label>
                    <label>
                        <span>Address for the reply (email)</span>
                        <input name="email" type="email" autoComplete="email" required maxLength={320} value={form.email} onChange={set("email")} />
                    </label>
                    <label>
                        <span>Prints wanted, or the subject</span>
                        <input name="subject" required maxLength={300} value={form.subject} onChange={set("subject")} />
                    </label>
                    <label>
                        <span>Particulars</span>
                        <textarea name="message" required maxLength={8000} rows={6} value={form.message} onChange={set("message")} />
                    </label>
                    <div className="cy-slip-send">
                        <button type="submit" disabled={sending}>
                            {sending ? "Sending…" : "Send the order"}
                        </button>
                        <p role="status" aria-live="polite" className={status.type === "error" ? "is-error" : undefined}>
                            {status.text}
                        </p>
                    </div>
                </form>

                <div className="cy-corr">
                    <h2>Correspondence</h2>
                    <ul className="cy-list">
                        {content.contacts.map((link) => (
                            <li key={link.id}>
                                <i>{link.label}:</i>{" "}
                                <a href={link.href} {...(String(link.href).startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })}>
                                    {link.value || link.label}
                                </a>
                            </li>
                        ))}
                        <li>
                            <i>A printed catalogue:</i>{" "}
                            <a href={content.resumeHref} download>
                                the résumé (PDF)
                            </a>
                        </li>
                    </ul>
                    {content.photos.contact && (
                        <Print src={content.photos.contact} alt={`${content.hero.name} on a mountain summit, as a cyanotype`} width={900} caption="In the field." />
                    )}
                </div>
            </div>
        </>
    );
}


/* ---------- the book ---------- */

const PAGES = { home: Title, projects: Plates, certificates: Certificates, about: Notes, contact: Orders };

function Cyanotype({ page }) {
    const { content } = usePlay();
    const [open, setOpen] = useState(null);
    const Page = PAGES[page] || Title;
    const numbers = new Map(content.projects.map((project, index) => [project.id, index + 1]));
    const close = useCallback(() => setOpen(null), []);

    return (
        <div className="cy">
            <header className="cy-running">
                <PageLink to="home" className="cy-running-title">
                    <i>Impressions of Everyday Apps</i>
                </PageLink>
                <nav aria-label="Sections">
                    {SECTIONS.map((section) => (
                        <PageLink key={section.id} to={section.id}>
                            {section.label}
                        </PageLink>
                    ))}
                </nav>
            </header>

            <main className="cy-main">
                <Page onOpen={setOpen} numbers={numbers} />
            </main>

            <footer className="cy-foot">
                <p>
                    <i>Printed in cyanotype:</i> sunlight, water, and {content.projects.length} plates by {content.hero.name}.
                </p>
                <nav aria-label="Sections, again">
                    {SECTIONS.map((section) => (
                        <PageLink key={section.id} to={section.id}>
                            {section.label}
                        </PageLink>
                    ))}
                </nav>
            </footer>

            <PlayDialog open={Boolean(open)} onClose={close} label={open ? `Plate ${roman(numbers.get(open.id))}, ${open.name}` : "Plate"} className="cy-dialog">
                {open && <PlateSheet project={open} number={numbers.get(open.id)} onClose={close} />}
            </PlayDialog>
        </div>
    );
}

export default Cyanotype;
