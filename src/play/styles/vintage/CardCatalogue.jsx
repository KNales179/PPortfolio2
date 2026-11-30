import { createContext, useCallback, useContext, useMemo, useState } from "react";

import { usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import PlayDialog from "../../kit/PlayDialog";
import { projectFacts, sizedImage } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";
import Drawer from "./Drawer";

import "@fontsource/special-elite/400.css";
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";
import "@fontsource/reenie-beanie/400.css";
import "./catalogue.css";

// ============================================================
// CARD CATALOGUE (`vintage`): the library's oak cabinet
// ============================================================
//
// Typed 3×5 cards in real catalogue form: call number (005.1 is
// computer programming in Dewey), heading, title / statement,
// "[S.l.]" where the place is unknown, physical description,
// summary, numbered tracings, and library circulation words for
// status: On shelf, In process, On order.
//
// Signature: flick through a drawer (Drawer.jsx) and stamp a
// card CHECKED OUT; its date-due slip keeps the date
// (localStorage play_catalogue_out).
// ============================================================

const DRAWERS = [
    { id: "home", word: "Catalogue", term: "main entry" },
    { id: "projects", word: "Works", term: "005.1 NAL" },
    { id: "certificates", word: "Certificates", term: "shelf list" },
    { id: "about", word: "Author", term: "authority file" },
    { id: "contact", word: "Contact", term: "interlibrary loan" },
];

const CIRCULATION = { complete: "On shelf", incomplete: "In process", planned: "On order" };
const GUIDE_NOTE = { complete: "finished works", incomplete: "works in progress", planned: "planned works" };

const OUT_KEY = "play_catalogue_out";
const ROMAN = ["I", "II", "III", "IV", "V"];

const stampDate = (iso) =>
    new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }).toUpperCase().replace(",", "");

// today on the visitor's own calendar, the way a date stamp reads it
const today = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const trim = (text, max) => (text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, "")} …` : text);
const tracings = (subjects, added = ["Title"]) =>
    [...subjects.map((subject, index) => `${index + 1}. ${subject}.`), ...added.map((entry, index) => `${ROMAN[index]}. ${entry}.`)].join(" ");


/* ---------- check-outs, remembered ---------- */

const readOut = () => {
    try {
        const parsed = JSON.parse(localStorage.getItem(OUT_KEY) || "{}");
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
        return {};
    }
};

const Desk = createContext(null);

function useDesk() {
    return useContext(Desk);
}


/* ---------- cards ---------- */

function Stamp({ children, fresh, tone = "red", className = "" }) {
    return (
        <span className={`cc-stamp is-${tone}${fresh ? " is-fresh" : ""} ${className}`.trim()} aria-hidden="true">
            {children}
        </span>
    );
}

function Card({ className = "", children, hole = true, label }) {
    return (
        <article className={`cc-card ${className}`.trim()} aria-label={label}>
            {children}
            {hole && <span className="cc-hole" aria-hidden="true" />}
        </article>
    );
}

function CallNumber({ lines }) {
    return (
        <p className="cc-call">
            {lines.map((line) => (
                <span key={line}>{line}</span>
            ))}
        </p>
    );
}

function WorkCard({ project, number, live = true }) {
    const { out, fresh, stamp, unstamp, openPlates } = useDesk();
    const facts = projectFacts(project);
    const date = out[project.slug];
    const initial = project.slug.charAt(0);

    return (
        <Card className="cc-work" label={`${project.name}, catalogue card`}>
            <div className="cc-entry">
                <CallNumber lines={["005.1", `NAL ${initial}`, `c.${number}`]} />
                <div className="cc-body">
                    <h3 className="cc-heading">{project.name}.</h3>
                    <p>
                        {project.type} / Ivhel Nales. -- [S.l.] : I-Bell.
                        {facts.shots.length > 0 && ` -- ${facts.shots.length} screens : ill.`}
                    </p>
                    <p className="cc-summary">{trim(facts.summary, 300)}</p>
                    <p>
                        <b>Status:</b> {CIRCULATION[facts.statusKey]}.
                    </p>
                    {facts.techs.length > 0 && <p className="cc-tracings">{tracings(facts.techs.slice(0, 6))}</p>}
                    {live && (
                        <p className="cc-actions">
                            {(facts.shots.length > 0 || facts.sections.length > 0) && (
                                <button type="button" onClick={() => openPlates(project)}>
                                    Pull the file{facts.shots.length ? ` (${facts.shots.length} ill.)` : ""}
                                </button>
                            )}
                            {date ? (
                                <button type="button" onClick={() => unstamp(project.slug)}>
                                    Return it
                                </button>
                            ) : (
                                <button type="button" className="is-primary" onClick={() => stamp(project.slug)}>
                                    Check out
                                </button>
                            )}
                        </p>
                    )}
                </div>
                <aside className="cc-slip" aria-label="Date due slip">
                    <p className="cc-slip-head">DATE DUE</p>
                    <ol>
                        <li>{date && <Stamp fresh={fresh === project.slug} tone="violet" className="cc-slip-date">{stampDate(date)}</Stamp>}</li>
                        <li />
                        <li />
                        <li />
                    </ol>
                    <span className="sr">{date ? `Checked out ${stampDate(date)}` : "Not checked out"}</span>
                </aside>
            </div>
            {date && (
                <Stamp fresh={fresh === project.slug} className="cc-out">
                    CHECKED OUT
                </Stamp>
            )}
        </Card>
    );
}

function GuideCard({ status, count }) {
    return (
        <Card className="cc-guide" hole={false} label={`${CIRCULATION[status]}, guide card`}>
            <span className="cc-guide-tab">{CIRCULATION[status]}</span>
            <p className="cc-guide-body">
                {CIRCULATION[status].toUpperCase()} -- {count} card{count === 1 ? "" : "s"} for {GUIDE_NOTE[status]}.
            </p>
        </Card>
    );
}

const workItems = (projects, numbers, withGuides) => {
    const groups = { complete: [], incomplete: [], planned: [] };
    for (const project of projects) groups[projectFacts(project).statusKey].push(project);
    const items = [];
    for (const status of ["complete", "incomplete", "planned"]) {
        if (!groups[status].length) continue;
        if (withGuides) items.push({ key: `guide-${status}`, kind: "guide", status, count: groups[status].length, title: `${CIRCULATION[status]} guide` });
        for (const project of groups[status]) items.push({ key: project.id, kind: "work", project, number: numbers.get(project.id), title: project.name });
    }
    return items;
};

const renderItem = (item) => (item.kind === "guide" ? <GuideCard status={item.status} count={item.count} /> : <WorkCard project={item.project} number={item.number} />);


/* ---------- the file (a project's plates and notes) ---------- */

function Plates({ project, onClose }) {
    const facts = projectFacts(project);
    const notes = Object.entries({ learned: "Learned", challenges: "Challenges", technical: "Technical notes", reflection: "Reflection" }).filter(
        ([kind]) => facts.notes[kind].length,
    );

    return (
        <div className="cc-file">
            <header className="cc-file-head">
                <h2>{project.name}</h2>
                <p>{project.type}</p>
                <button type="button" onClick={onClose}>
                    Back in the drawer
                </button>
            </header>
            <div className="cc-file-body">
                {facts.shots.length > 0 && (
                    <ol className="cc-plates">
                        {facts.shots.map((shot, index) => (
                            <li key={shot}>
                                <img src={sizedImage(shot, 900)} alt={`${project.name}, illustration ${index + 1}`} loading="lazy" />
                                <span>Ill. {index + 1}</span>
                            </li>
                        ))}
                    </ol>
                )}
                <div className="cc-file-text">
                    <p className="cc-file-lede">{facts.summary}</p>
                    {facts.sections.flatMap((section) => section.texts).map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                    ))}
                    {notes.map(([kind, title]) => (
                        <section key={kind}>
                            <h3>{title}</h3>
                            {facts.notes[kind].map((note, index) => (
                                <p key={index}>{note}</p>
                            ))}
                        </section>
                    ))}
                    {facts.links.length > 0 && (
                        <p className="cc-file-links">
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


/* ---------- pages ---------- */

function RoomHead({ title, children }) {
    return (
        <header className="cc-room">
            <h1>{title}</h1>
            {children && <p>{children}</p>}
        </header>
    );
}

function MainEntry() {
    const { content } = usePlay();
    const { hero, bio, projects, certificates, years } = content;

    // the subjects most often used across the works
    const subjects = useMemo(() => {
        const counts = new Map();
        for (const project of projects) for (const tech of projectFacts(project).techs) counts.set(tech, (counts.get(tech) || 0) + 1);
        return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([tech]) => tech);
    }, [projects]);

    return (
        <Card className="cc-main" label="Main entry card">
            <div className="cc-entry">
                <CallNumber lines={["005.1", "NAL"]} />
                <div className="cc-body">
                    <h2 className="cc-heading">Nales, Ivhel.</h2>
                    <p>
                        Works : {bio ? bio.replace(/\.$/, "").toLowerCase() : "apps"} / {hero.name}. -- [S.l.] : I-Bell, {years ? `${years.first}-${years.last}` : "n.d."}.
                    </p>
                    <p>
                        {projects.length} works : ill. ; {certificates.length} certificates.
                    </p>
                    <p className="cc-summary">Summary: {hero.description}</p>
                    <p className="cc-tracings">{tracings(subjects, ["Title"])}</p>
                </div>
            </div>
        </Card>
    );
}

function Home() {
    const { content } = usePlay();
    const { numbers } = useDesk();
    const lead = [content.featured.feature, content.featured.side, ...content.featured.row, ...content.featured.also].filter(Boolean);
    const items = lead.map((project) => ({ key: project.id, kind: "work", project, number: numbers.get(project.id), title: project.name }));
    const { skills, journey, contacts } = content;
    const email = contacts.find((link) => String(link.href).startsWith("mailto:"));

    return (
        <>
            <RoomHead title="The card catalogue">
                The works of {content.hero.name}, filed on typed cards. Flick through a drawer, or stamp a card to check it out.
            </RoomHead>
            <div className="cc-desk">
                <section aria-labelledby="cc-main-h" className="cc-desk-main">
                    <h2 id="cc-main-h" className="sr">
                        Main entry
                    </h2>
                    <MainEntry />
                </section>
                <section aria-labelledby="cc-feat-h" className="cc-desk-drawer">
                    <h2 id="cc-feat-h" className="cc-desk-title">
                        A drawer of featured works
                    </h2>
                    <Drawer items={items} label="Featured works" renderCard={renderItem} />
                    <p className="cc-more">
                        <PageLink to="projects">Open the full Works drawer →</PageLink>
                    </p>
                </section>
            </div>

            <div className="cc-home-cards">
                {skills.length > 0 && (
                    <Card className="cc-subjects" label="Subject headings">
                        <p className="cc-record-title">SUBJECT HEADINGS</p>
                        {skills.map((skill) => (
                            <p key={skill.id}>
                                <b>{skill.name.toUpperCase()}</b> -- {skill.items.join(" ; ")}.
                            </p>
                        ))}
                    </Card>
                )}
                {journey.length > 0 && (
                    <Card className="cc-dates" label="Chronology slip" hole={false}>
                        <p className="cc-slip-head">CHRONOLOGY</p>
                        <ol>
                            {journey.map((entry) => (
                                <li key={entry.id}>
                                    <Stamp tone="violet" className="cc-year">
                                        {entry.year}
                                    </Stamp>
                                    <span>{entry.title}</span>
                                </li>
                            ))}
                        </ol>
                    </Card>
                )}
                <Card className="cc-subjects" label="Ask at the desk">
                    <p className="cc-record-title">ASK AT THE DESK</p>
                    <p>
                        Questions about a work? <PageLink to="contact">Fill in a request slip</PageLink>
                        {email && (
                            <>
                                {" "}or write to <a href={email.href}>{email.value}</a>
                            </>
                        )}
                        .
                    </p>
                </Card>
            </div>
        </>
    );
}

function Works() {
    const { content } = usePlay();
    const { numbers } = useDesk();
    const items = useMemo(() => workItems(content.projects, numbers, true), [content.projects, numbers]);

    return (
        <>
            <RoomHead title="Works">
                {content.projects.length} cards, filed behind guide cards: on shelf (finished), in process (being built), on order (planned).
            </RoomHead>
            <div className="cc-desk cc-desk-solo">
                <Drawer items={items} label="The Works drawer" renderCard={renderItem} renderTab={(item) => CIRCULATION[item.status]} />
            </div>
        </>
    );
}

function ShelfList() {
    const { content } = usePlay();

    return (
        <>
            <RoomHead title="Certificates">The shelf list: one card per certificate, each verified at its source.</RoomHead>
            <ul className="cc-spread">
                {content.certificates.map((certificate, index) => (
                    <li key={certificate.id}>
                        <Card className="cc-shelf" label={`${certificate.title}, shelf list card`}>
                            <div className="cc-entry">
                                <CallNumber lines={["CERT", `${index + 1}`]} />
                                <div className="cc-body">
                                    <h2 className="cc-heading">{certificate.title}.</h2>
                                    <p>
                                        {certificate.issuer}. -- Certificate. -- 1 leaf : ill.
                                    </p>
                                    {certificate.src && <img className="cc-clipped" src={certificate.src} alt={`${certificate.title} certificate`} loading="lazy" />}
                                    {certificate.verifyUrl && (
                                        <p className="cc-actions">
                                            <a href={certificate.verifyUrl} target="_blank" rel="noreferrer">
                                                Verify at the source ↗
                                            </a>
                                        </p>
                                    )}
                                </div>
                            </div>
                            <Stamp tone="blue" className="cc-verified">
                                VERIFIED
                            </Stamp>
                        </Card>
                    </li>
                ))}
            </ul>
        </>
    );
}

function Author() {
    const { content } = usePlay();
    const { hero, about, journey, skills, awards, hobbies, strengths, photos } = content;

    return (
        <>
            <RoomHead title="Author">The authority file: who the works are by.</RoomHead>
            <div className="cc-authority">
                <Card className="cc-record" label="Authority record">
                    <p className="cc-record-title">AUTHORITY RECORD</p>
                    <dl className="cc-marc">
                        <div>
                            <dt>100</dt>
                            <dd>
                                Nales, Ivhel. <span>Heading</span>
                            </dd>
                        </div>
                        <div>
                            <dt>374</dt>
                            <dd>
                                {hero.role}. <span>Occupation</span>
                            </dd>
                        </div>
                        <div>
                            <dt>372</dt>
                            <dd>
                                {strengths.map((strength) => strength.title).join(" ; ")}. <span>Field of activity</span>
                            </dd>
                        </div>
                        <div>
                            <dt>678</dt>
                            <dd>
                                {about.title} {about.description} <span>Biographical note</span>
                            </dd>
                        </div>
                    </dl>
                    {photos.portrait && (
                        <figure className="cc-photo">
                            <img src={photos.portrait} alt={`Portrait of ${hero.name}`} loading="lazy" />
                            <span className="cc-clip" aria-hidden="true" />
                        </figure>
                    )}
                </Card>

                <Card className="cc-dates" label="Chronology slip" hole={false}>
                    <p className="cc-slip-head">CHRONOLOGY</p>
                    <ol>
                        {journey.map((entry) => (
                            <li key={entry.id}>
                                <Stamp tone="violet" className="cc-year">
                                    {entry.year}
                                </Stamp>
                                <span>{entry.title}</span>
                            </li>
                        ))}
                    </ol>
                </Card>

                <Card className="cc-subjects" label="Subject headings">
                    <p className="cc-record-title">SUBJECT HEADINGS</p>
                    {skills.map((skill) => (
                        <p key={skill.id}>
                            <b>{skill.name.toUpperCase()}</b> -- {skill.items.join(" ; ")}.
                        </p>
                    ))}
                </Card>

                {(awards.length > 0 || hobbies.length > 0) && (
                    <Card className="cc-notes" label="Notes">
                        <p className="cc-record-title">NOTES</p>
                        {awards.map((award) => (
                            <p key={award.id}>
                                <b>{award.title}</b> ({award.category}). {award.description}
                            </p>
                        ))}
                        {hobbies.length > 0 && (
                            <p>
                                <b>Also catalogued under:</b> {hobbies.map((hobby) => hobby.title).join(" ; ")}.
                            </p>
                        )}
                    </Card>
                )}
            </div>
        </>
    );
}

function Loans() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-vintage");
    const [received, setReceived] = useState(false);

    const send = async (event) => {
        const ok = await submit(event);
        if (ok) setReceived(true);
    };

    return (
        <>
            <RoomHead title="Contact">Fill in an interlibrary loan request. It reaches the author by email.</RoomHead>
            <div className="cc-loans">
                <Card className="cc-request" hole={false} label="Interlibrary loan request">
                    <p className="cc-record-title">INTERLIBRARY LOAN REQUEST</p>
                    <form onSubmit={send}>
                        <input {...trap} />
                        <label>
                            <span>Requested by</span>
                            <input name="name" autoComplete="name" required maxLength={200} value={form.name} onChange={set("name")} />
                        </label>
                        <label>
                            <span>Email for the reply</span>
                            <input name="email" type="email" autoComplete="email" required maxLength={320} value={form.email} onChange={set("email")} />
                        </label>
                        <label>
                            <span>Title of request</span>
                            <input name="subject" required maxLength={300} value={form.subject} onChange={set("subject")} />
                        </label>
                        <label>
                            <span>Notes</span>
                            <textarea name="message" required maxLength={8000} rows={6} value={form.message} onChange={set("message")} />
                        </label>
                        <p className="cc-actions">
                            <button type="submit" className="is-primary" disabled={sending}>
                                {sending ? "Filing…" : "File the request"}
                            </button>
                        </p>
                        <p role="status" aria-live="polite" className={status.type === "error" ? "cc-status is-error" : "cc-status"}>
                            {status.text}
                        </p>
                    </form>
                    {received && (
                        <Stamp fresh className="cc-received">
                            RECEIVED
                        </Stamp>
                    )}
                </Card>

                <Card className="cc-holdings" label="Where else to reach the author">
                    <p className="cc-record-title">HOLDINGS</p>
                    <ul>
                        {content.contacts.map((link) => (
                            <li key={link.id}>
                                <b>{link.label}:</b>{" "}
                                <a href={link.href} {...(String(link.href).startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })}>
                                    {link.value || link.label}
                                </a>
                            </li>
                        ))}
                        <li>
                            <b>Copy on request:</b>{" "}
                            <a href={content.resumeHref} download>
                                résumé (PDF)
                            </a>
                        </li>
                    </ul>
                    {content.photos.contact && (
                        <figure className="cc-photo is-wide">
                            <img src={content.photos.contact} alt={`${content.hero.name} on a mountain summit`} loading="lazy" />
                            <span className="cc-clip" aria-hidden="true" />
                        </figure>
                    )}
                </Card>
            </div>
        </>
    );
}


/* ---------- the cabinet ---------- */

const PAGES = { home: Home, projects: Works, certificates: ShelfList, about: Author, contact: Loans };

function CardCatalogue({ page }) {
    const { content } = usePlay();
    const Page = PAGES[page] || Home;
    const [out, setOut] = useState(readOut);
    const [fresh, setFresh] = useState(null);
    const [plates, setPlates] = useState(null);

    const numbers = useMemo(() => new Map(content.projects.map((project, index) => [project.id, index + 1])), [content.projects]);

    const save = (next) => {
        try {
            localStorage.setItem(OUT_KEY, JSON.stringify(next));
        } catch {
            // storage off: the stamp lasts this visit
        }
        return next;
    };

    const stamp = useCallback((slug) => {
        setFresh(slug);
        setOut((current) => save({ ...current, [slug]: today() }));
    }, []);

    const unstamp = useCallback((slug) => {
        setOut((current) => {
            const next = { ...current };
            delete next[slug];
            return save(next);
        });
    }, []);

    const closePlates = useCallback(() => setPlates(null), []);

    const desk = useMemo(() => ({ out, fresh, stamp, unstamp, numbers, openPlates: setPlates }), [out, fresh, stamp, unstamp, numbers]);
    const checkedOut = Object.keys(out).filter((slug) => content.projects.some((project) => project.slug === slug)).length;

    return (
        <Desk.Provider value={desk}>
            <div className="cc">
                <nav className="cc-cabinet" aria-label="Catalogue drawers">
                    {DRAWERS.map((drawer) => (
                        <PageLink key={drawer.id} to={drawer.id} className="cc-front">
                            <span className="cc-label">
                                <b>{drawer.word}</b>
                                <span>{drawer.term}</span>
                            </span>
                            <span className="cc-pull" aria-hidden="true" />
                        </PageLink>
                    ))}
                </nav>

                <main className="cc-main-area">
                    <Page />
                </main>

                <footer className="cc-foot">
                    <p>
                        Catalogue of the works of {content.hero.name}
                        {content.years ? `, ${content.years.first}-${content.years.last}` : ""}. Compiled by I-Bell.
                    </p>
                    <p>
                        {checkedOut ? `You have ${checkedOut} card${checkedOut === 1 ? "" : "s"} checked out.` : "Nothing checked out yet."}
                    </p>
                </footer>

                <PlayDialog open={Boolean(plates)} onClose={closePlates} label={plates ? `${plates.name}, the file` : "The file"} className="cc-dialog">
                    {plates && <Plates project={plates} onClose={closePlates} />}
                </PlayDialog>
            </div>
        </Desk.Provider>
    );
}

export default CardCatalogue;
