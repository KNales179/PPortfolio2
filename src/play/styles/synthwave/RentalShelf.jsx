import { useCallback, useEffect, useState } from "react";

import { usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import PlayDialog from "../../kit/PlayDialog";
import { projectFacts, sizedImage, splitSentences } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";
import ShapedImg from "../../kit/ShapedImg";

import "@fontsource/barlow-condensed/400.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource/vt323/400.css";
import "@fontsource/permanent-marker/400.css";
import "@fontsource/monoton/400.css";
import "./rental.css";

// ============================================================
// RENTAL SHELF (`synthwave`): IVHEL VIDEO, open late
// ============================================================
//
// A 90s video rental store. Projects are VHS tapes, spine out,
// with handwritten labels and rental stickers; the shelves are
// New releases (finished), Coming soon (in progress) and
// Pre-order (planned). Certificates are the Educational shelf.
// Dark is the store at night under its neon sign; light is the
// same store by day under fluorescent tubes.
//
// Signature: pull a tape and it plays on the TV: the CRT powers
// on, the VCR's on-screen display counts, tracking lines roll,
// the screens play as footage and the write-up runs as subtitles.
// FF, REW, pause, and STOP ejects.
// ============================================================

const AISLES = [
    { id: "home", label: "Front" },
    { id: "projects", label: "Shelves" },
    { id: "certificates", label: "Educational" },
    { id: "about", label: "Staff pick" },
    { id: "contact", label: "Counter" },
];

const SECTIONS = [
    { status: "complete", sign: "New releases", sticker: "NEW" },
    { status: "incomplete", sign: "Coming soon", sticker: "SOON" },
    { status: "planned", sign: "Pre-order", sticker: "PRE" },
];

const LABELS = ["#f6f1e3", "#ffe8a3", "#c9f2ff", "#ffd6e7", "#d9f7c4", "#efe0ff"];
const BANDS = ["#ff4fa3", "#3be7ff", "#ffb020", "#9b6bff", "#4be38a", "#ff6b3d"];

const hash = (text) => [...String(text)].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
const clock = (seconds) => `${Math.floor(seconds / 3600)}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;


/* ---------- tapes ---------- */

function Spine({ title, slug, sticker, onPull, label }) {
    const colours = hash(slug);
    return (
        <li className="rs-slot">
            <button
                type="button"
                className="rs-tape"
                style={{ "--label": LABELS[colours % LABELS.length], "--band": BANDS[(colours >> 3) % BANDS.length] }}
                onClick={onPull}
                aria-label={label}
            >
                <span className="rs-tape-band" aria-hidden="true">
                    VHS
                </span>
                <span className="rs-tape-label" aria-hidden="true">
                    {title}
                </span>
                <span className="rs-tape-sticker" aria-hidden="true">
                    {sticker}
                </span>
                <span className="rs-tape-code" aria-hidden="true" />
            </button>
        </li>
    );
}

function Box({ project, onPull, tag, rewind = false }) {
    const facts = projectFacts(project);
    return (
        <li className="rs-box-slot">
            <button type="button" className="rs-box" onClick={() => onPull({ kind: "project", item: project })} aria-label={`${project.name}: play the tape`}>
                <span className="rs-box-art" style={facts.cover ? { "--art": `url("${sizedImage(facts.cover, 600)}")` } : undefined}>
                    {facts.cover ? (
                        facts.shots.slice(0, 5).map((shot, index) => <ShapedImg key={shot} className={index ? "rs-still" : undefined} src={sizedImage(shot, 600)} alt="" loading="lazy" />)
                    ) : (
                        <span className="rs-box-blank" />
                    )}
                </span>
                <span className="rs-box-title">{project.name}</span>
                <span className="rs-box-tag">{tag}</span>
                {rewind && <span className="rs-sticker is-rewind">Be kind, rewind</span>}
            </button>
        </li>
    );
}


/* ---------- the TV ---------- */

function TV({ tape, onEject }) {
    const { tier, content } = usePlay();
    const isProject = tape.kind === "project";
    const item = tape.item;
    const facts = isProject ? projectFacts(item) : null;
    const footage = isProject ? facts.shots : [item.src].filter(Boolean);
    const lines = isProject ? [facts.summary, ...facts.sections.flatMap((section) => section.texts)].flatMap(splitSentences) : [];
    const subtitles = isProject ? (lines.length ? lines : [item.type]) : [`${item.issuer} presents: ${item.title}.`];

    const [frame, setFrame] = useState(0);
    const [line, setLine] = useState(0);
    const [seconds, setSeconds] = useState(0);
    const [playing, setPlaying] = useState(true);
    const moving = tier !== "none";

    // the counter runs while playing
    useEffect(() => {
        if (!playing) return undefined;
        const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
        return () => window.clearInterval(timer);
    }, [playing]);

    // footage and subtitles advance on their own (not with reduced motion)
    useEffect(() => {
        if (!playing || !moving) return undefined;
        const timer = window.setInterval(() => {
            setFrame((value) => (footage.length ? (value + 1) % footage.length : 0));
            setLine((value) => (value + 1) % subtitles.length);
        }, tier === "full" ? 3400 : 4600);
        return () => window.clearInterval(timer);
    }, [playing, moving, footage.length, subtitles.length, tier]);

    const step = (by) => {
        setFrame((value) => (footage.length ? (value + by + footage.length) % footage.length : 0));
        setLine((value) => (value + by + subtitles.length) % subtitles.length);
    };

    const title = isProject ? item.name : item.title;

    return (
        <div className="rs-tv">
            <div className="rs-set">
                <div className="rs-screen">
                    {footage.length ? (
                        <img key={footage[frame]} className="rs-footage" src={sizedImage(footage[frame], 1200)} alt={`${title}, scene ${frame + 1} of ${footage.length}`} />
                    ) : (
                        <span className="rs-blue" role="img" aria-label="Blue screen: nothing recorded yet" />
                    )}
                    <span className="rs-scanlines" aria-hidden="true" />
                    <span className="rs-tracking" aria-hidden="true" />
                    <p className="rs-osd is-left" aria-hidden="true">
                        {playing ? "▶ PLAY" : "❚❚ PAUSE"}
                    </p>
                    <p className="rs-osd is-right" aria-hidden="true">
                        SP {clock(seconds)}
                    </p>
                    <p className="rs-sub" aria-live="polite">
                        {subtitles[line]}
                    </p>
                </div>
                <div className="rs-deck">
                    <span className="rs-brand" aria-hidden="true">
                        IVHEL · HQ STEREO
                    </span>
                    <div className="rs-keys">
                        <button type="button" onClick={() => step(-1)} aria-label="Rewind">
                            ◀◀
                        </button>
                        <button type="button" onClick={() => setPlaying((value) => !value)} aria-label={playing ? "Pause" : "Play"}>
                            {playing ? "❚❚" : "▶"}
                        </button>
                        <button type="button" onClick={() => step(1)} aria-label="Fast forward">
                            ▶▶
                        </button>
                        <button type="button" className="is-eject" onClick={onEject}>
                            ■ Eject
                        </button>
                    </div>
                </div>
            </div>

            <aside className="rs-back" aria-label="The back of the box">
                <h2>{title}</h2>
                {isProject ? (
                    <>
                        <p className="rs-back-tag">
                            {item.type} · {facts.statusLabel}
                        </p>
                        <p>{facts.summary}</p>
                        {facts.techs.length > 0 && (
                            <p>
                                <b>Starring</b> {facts.techs.join(", ")}.
                            </p>
                        )}
                        <p>
                            <b>Directed by</b> {content.hero.name}.
                        </p>
                        {facts.noteCount > 0 && (
                            <p>
                                <b>From the commentary track:</b> “{facts.notes.reflection[0] || facts.notes.learned[0] || facts.notes.challenges[0]}”
                            </p>
                        )}
                        {facts.links.length > 0 && (
                            <p className="rs-back-links">
                                {facts.links.map((link) => (
                                    <a key={link.kind} href={link.href} target="_blank" rel="noreferrer">
                                        {link.label} ↗
                                    </a>
                                ))}
                            </p>
                        )}
                    </>
                ) : (
                    <>
                        <p className="rs-back-tag">Educational · {item.issuer}</p>
                        {item.verifyUrl && (
                            <p className="rs-back-links">
                                <a href={item.verifyUrl} target="_blank" rel="noreferrer">
                                    Check the certificate ↗
                                </a>
                            </p>
                        )}
                    </>
                )}
            </aside>
        </div>
    );
}


/* ---------- aisles ---------- */

// the journey, printed on the member's rental receipt
function RentalHistory({ journey }) {
    return (
        <div className="rs-receipt" aria-label="Rental history">
            <p className="rs-receipt-head">
                IVHEL VIDEO
                <br />
                RENTAL HISTORY
            </p>
            <ol>
                {journey.map((entry) => (
                    <li key={entry.id}>
                        <span>{entry.year}</span>
                        <span>{entry.title.toUpperCase()}</span>
                        <span className="rs-receipt-note">{entry.description}</span>
                    </li>
                ))}
            </ol>
            <p className="rs-receipt-foot">*** NO LATE FEES ***</p>
        </div>
    );
}

// the skills, as the genres the store keeps in stock
function Genres({ skills, hobbies = [] }) {
    return (
        <div className="rs-board">
            <p className="rs-board-title">Genres in stock</p>
            <dl>
                {skills.map((skill) => (
                    <div key={skill.id}>
                        <dt>{skill.name}</dt>
                        <dd>{skill.items.join(" · ")}</dd>
                    </div>
                ))}
            </dl>
            {hobbies.length > 0 && (
                <p>
                    <b>Also rents:</b> {hobbies.map((hobby) => hobby.title).join(", ")}.
                </p>
            )}
        </div>
    );
}

function Front({ onPull }) {
    const { content } = usePlay();
    const { hero, bio, featured, years, contacts, journey, skills } = content;
    const picks = [featured.feature, featured.side, ...featured.row].filter(Boolean);
    const rest = featured.also.filter(Boolean);
    const email = contacts.find((link) => String(link.href).startsWith("mailto:"));

    return (
        <>
            <section className="rs-front">
                <h1 className="rs-neon" aria-label={`${hero.name}'s video store`}>
                    <span aria-hidden="true">IVHEL</span>
                    <span aria-hidden="true" className="is-cyan">
                        VIDEO
                    </span>
                </h1>
                <p className="rs-hours">
                    <span>Open late</span>
                    <span>Rentals</span>
                    <span>Returns</span>
                </p>
                <p className="rs-tagline">{bio || hero.description}</p>
            </section>

            <section className="rs-aisle" aria-labelledby="rs-picks">
                <h2 id="rs-picks" className="rs-sign">
                    Staff picks
                </h2>
                <ul className="rs-boxes">
                    {picks.map((project, index) => (
                        <Box key={project.id} project={project} onPull={onPull} rewind={index === 1} tag={index === 0 ? "Staff pick" : projectFacts(project).statusKey === "complete" ? "New release" : "Coming soon"} />
                    ))}
                </ul>
                {rest.length > 0 && (
                    <>
                        <h3 className="rs-shelf-sign">Also on the shelf</h3>
                        <ul className="rs-shelf is-short">
                            {rest.map((project) => {
                                const section = SECTIONS.find((entry) => entry.status === projectFacts(project).statusKey) || SECTIONS[0];
                                return (
                                    <Spine
                                        key={project.id}
                                        title={project.name}
                                        slug={project.slug}
                                        sticker={section.sticker}
                                        onPull={() => onPull({ kind: "project", item: project })}
                                        label={`${project.name}, ${section.sign.toLowerCase()}: play the tape`}
                                    />
                                );
                            })}
                        </ul>
                    </>
                )}
                <p className="rs-more">
                    <PageLink to="projects">Browse the shelves →</PageLink>
                </p>
            </section>

            {(journey.length > 0 || skills.length > 0) && (
                <section className="rs-aisle" aria-labelledby="rs-records">
                    <h2 id="rs-records" className="rs-sign">
                        Behind the counter
                    </h2>
                    <div className="rs-records">
                        {journey.length > 0 && <RentalHistory journey={journey} />}
                        {skills.length > 0 && <Genres skills={skills} />}
                    </div>
                </section>
            )}

            <section className="rs-aisle rs-counter-teaser" aria-labelledby="rs-member">
                <div className="rs-card">
                    <p className="rs-card-store">IVHEL VIDEO</p>
                    <p id="rs-member" className="rs-card-name">
                        {hero.name}
                    </p>
                    <p className="rs-card-meta">
                        {hero.role} · member since {years ? years.first : "day one"}
                    </p>
                    <span className="rs-card-strip" aria-hidden="true" />
                </div>
                <div className="rs-board">
                    <p className="rs-board-title">At the counter</p>
                    <p>{hero.description}</p>
                    {email && (
                        <p>
                            Ask the clerk: <a href={email.href}>{email.value}</a>
                        </p>
                    )}
                    <p className="rs-more">
                        <PageLink to="contact">Leave a note at the counter →</PageLink>
                    </p>
                </div>
            </section>
        </>
    );
}

function Shelves({ onPull }) {
    const { content } = usePlay();
    return (
        <>
            <header className="rs-head">
                <h1>The shelves</h1>
                <p>Every tape here is a project. Pull one to play it.</p>
            </header>
            {SECTIONS.map(({ status, sign, sticker }) => {
                const tapes = content.projects.filter((project) => projectFacts(project).statusKey === status);
                if (!tapes.length) return null;
                return (
                    <section key={status} className="rs-aisle" aria-labelledby={`rs-${status}`}>
                        <h2 id={`rs-${status}`} className="rs-sign">
                            {sign}
                        </h2>
                        <ul className="rs-shelf">
                            {tapes.map((project) => (
                                <Spine
                                    key={project.id}
                                    title={project.name}
                                    slug={project.slug}
                                    sticker={sticker}
                                    onPull={() => onPull({ kind: "project", item: project })}
                                    label={`${project.name}, ${sign.toLowerCase()}: play the tape`}
                                />
                            ))}
                        </ul>
                    </section>
                );
            })}
        </>
    );
}

function Educational({ onPull }) {
    const { content } = usePlay();
    return (
        <>
            <header className="rs-head">
                <h1>Educational</h1>
                <p>{content.certificates.length} tapes from the learning shelf. Pull one to watch the certificate, then check it at the source.</p>
            </header>
            <section className="rs-aisle" aria-labelledby="rs-edu">
                <h2 id="rs-edu" className="rs-sign">
                    Educational
                </h2>
                <ul className="rs-shelf">
                    {content.certificates.map((certificate) => (
                        <Spine
                            key={certificate.id}
                            title={`${certificate.issuer} presents: ${certificate.title}`}
                            slug={certificate.title}
                            sticker="EDU"
                            onPull={() => onPull({ kind: "certificate", item: certificate })}
                            label={`${certificate.title} by ${certificate.issuer}: play the tape`}
                        />
                    ))}
                </ul>
            </section>
            {content.awards.length > 0 && (
                <section className="rs-aisle" aria-labelledby="rs-awards">
                    <h2 id="rs-awards" className="rs-sign">
                        Award winners
                    </h2>
                    <ul className="rs-awards">
                        {content.awards.map((award) => (
                            <li key={award.id}>
                                <span className="rs-sticker is-award">Winner</span>
                                <b>{award.title}</b>
                                <span>{award.category}</span>
                                <p>{award.description}</p>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
}

function StaffPick() {
    const { content } = usePlay();
    const { hero, about, journey, skills, hobbies, strengths, photos, years } = content;

    return (
        <>
            <header className="rs-head">
                <h1>Staff pick</h1>
                <p>The clerk, recommended.</p>
            </header>
            <div className="rs-staff">
                <div className="rs-card is-big">
                    <p className="rs-card-store">IVHEL VIDEO · MEMBER</p>
                    <img className="rs-card-photo" src={photos.portrait} alt={`Portrait of ${hero.name}`} loading="lazy" />
                    <p className="rs-card-name">{hero.name}</p>
                    <p className="rs-card-meta">
                        {hero.role} · since {years ? years.first : "day one"}
                    </p>
                    <span className="rs-card-strip" aria-hidden="true" />
                </div>

                <div className="rs-rec">
                    <p className="rs-rec-head">Staff recommends:</p>
                    <p className="rs-rec-title">{about.title}</p>
                    <p>{about.description}</p>
                    <ul className="rs-genres">
                        {strengths.map((strength) => (
                            <li key={strength.id}>
                                <b>{strength.title}.</b> {strength.description}
                            </li>
                        ))}
                    </ul>
                </div>

                <RentalHistory journey={journey} />

                <Genres skills={skills} hobbies={hobbies} />
            </div>
        </>
    );
}

function Counter() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-synthwave");

    return (
        <>
            <header className="rs-head">
                <h1>The counter</h1>
                <p>Leave a slip in the drop box. The clerk answers by email.</p>
            </header>
            <div className="rs-desk">
                <form className="rs-slip" onSubmit={submit}>
                    <input {...trap} />
                    <p className="rs-slip-head">Drop box slip</p>
                    <label>
                        <span>Name</span>
                        <input name="name" autoComplete="name" required maxLength={200} value={form.name} onChange={set("name")} />
                    </label>
                    <label>
                        <span>Email</span>
                        <input name="email" type="email" autoComplete="email" required maxLength={320} value={form.email} onChange={set("email")} />
                    </label>
                    <label>
                        <span>Title</span>
                        <input name="subject" required maxLength={300} value={form.subject} onChange={set("subject")} />
                    </label>
                    <label>
                        <span>Notes for the clerk</span>
                        <textarea name="message" required maxLength={8000} rows={5} value={form.message} onChange={set("message")} />
                    </label>
                    <div className="rs-slip-send">
                        <button type="submit" disabled={sending}>
                            {sending ? "Dropping…" : "Drop it in"}
                        </button>
                        <p role="status" aria-live="polite" className={status.type === "error" ? "is-error" : undefined}>
                            {status.text}
                        </p>
                    </div>
                </form>

                <div className="rs-board">
                    <p className="rs-board-title">Store numbers</p>
                    <dl>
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
                            <dt>Flyer</dt>
                            <dd>
                                <a href={content.resumeHref} download>
                                    Take the résumé (PDF)
                                </a>
                            </dd>
                        </div>
                    </dl>
                    {content.photos.contact && (
                        <figure className="rs-polaroid">
                            <img src={content.photos.contact} alt={`${content.hero.name} on a mountain summit`} loading="lazy" />
                            <figcaption>On location!</figcaption>
                        </figure>
                    )}
                </div>
            </div>
        </>
    );
}


/* ---------- the store ---------- */

const PAGES = { home: Front, projects: Shelves, certificates: Educational, about: StaffPick, contact: Counter };

function RentalShelf({ page }) {
    const [tape, setTape] = useState(null);
    const Page = PAGES[page] || Front;
    const eject = useCallback(() => setTape(null), []);

    return (
        <div className="rs">
            <header className="rs-top">
                <PageLink to="home" className="rs-logo">
                    IVHEL <span>VIDEO</span>
                </PageLink>
                <nav aria-label="Aisles">
                    {AISLES.map((aisle) => (
                        <PageLink key={aisle.id} to={aisle.id}>
                            {aisle.label}
                        </PageLink>
                    ))}
                </nav>
            </header>
            <main className="rs-main">
                <Page onPull={setTape} />
            </main>
            <footer className="rs-foot">
                <p>Please be kind and rewind.</p>
                <nav aria-label="Aisles, again">
                    {AISLES.map((aisle) => (
                        <PageLink key={aisle.id} to={aisle.id}>
                            {aisle.label}
                        </PageLink>
                    ))}
                </nav>
            </footer>
            <PlayDialog
                open={Boolean(tape)}
                onClose={eject}
                label={tape ? `Now playing: ${tape.kind === "project" ? tape.item.name : tape.item.title}` : "Now playing"}
                className="rs-dialog"
            >
                {tape && <TV tape={tape} onEject={eject} />}
            </PlayDialog>
        </div>
    );
}

export default RentalShelf;
