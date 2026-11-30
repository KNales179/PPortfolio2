import { useCallback, useState } from "react";

import { usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import PlayDialog from "../../kit/PlayDialog";
import ShapedImg from "../../kit/ShapedImg";
import { projectFacts, sizedImage } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";

import "@fontsource-variable/baloo-2";
import "@fontsource-variable/nunito";
import "./stopmotion.css";

// ============================================================
// STOP-MOTION (`claymorphism`): a plasticine set, shot at 12 fps
// ============================================================
//
// Matte clay with fingerprints pressed in. Everything moves in
// steps, twelve frames a second: plates squash and stretch, the
// clay bell (the I-Bell, an eye pressed into it) wobbles when it
// is rung, the journey is a film strip that advances frame by
// frame, and the post box swallows the letter you send.
//
// Motion tiers: Full adds a short "boil" to headings (the hand-
// made jitter of re-modelled clay, four seconds and done); Light
// keeps the stepped motion only; None is still.
// ============================================================

const NAV = [
    { id: "home", label: "The set" },
    { id: "projects", label: "Plates" },
    { id: "certificates", label: "Medals" },
    { id: "about", label: "Animator" },
    { id: "contact", label: "Post box" },
];

const CLAYS = ["terra", "mustard", "teal", "cream", "plum"];
const STATE = { complete: "In the can", incomplete: "Shooting", planned: "Storyboarded" };
const NOTE_TITLES = { learned: "What I learned", challenges: "Retakes", technical: "How it works", reflection: "Director's note" };
const tilt = (index) => ((index * 37) % 9) - 4;
const pad2 = (n) => String(n).padStart(2, "0");


/* ---------- clay pieces ---------- */

// letters modelled one by one, each its own lump of clay
function ClayWord({ text, as: Tag = "span", className = "", id }) {
    const value = String(text ?? "");
    let lump = 0;
    return (
        <Tag className={`cl-word ${className}`.trim()} id={id}>
            <span className="cl-sr">{value}</span>
            <span aria-hidden="true">
                {value.split(" ").map((word, w) => (
                    <span key={w} className="cl-word-part">
                        {[...word].map((letter) => {
                            lump += 1;
                            return (
                                <span key={lump} className={`cl-letter l-${lump % 3}`} style={{ "--r": `${tilt(lump)}deg` }}>
                                    {letter}
                                </span>
                            );
                        })}
                    </span>
                ))}
            </span>
        </Tag>
    );
}

// the I-Bell in clay: an eye pressed into a mustard bell
function Bell() {
    const [rings, setRings] = useState(0);
    return (
        <button type="button" className="cl-bell" onClick={() => setRings((n) => n + 1)} aria-label="Ring the clay bell">
            <svg key={rings} className="cl-bell-svg" viewBox="0 0 140 170" aria-hidden="true">
                <defs>
                    <radialGradient id="cl-bell-body" cx="0.36" cy="0.3" r="0.8">
                        <stop offset="0" stopColor="#F6D77E" />
                        <stop offset="0.55" stopColor="#E4B23A" />
                        <stop offset="1" stopColor="#B98714" />
                    </radialGradient>
                    <radialGradient id="cl-bell-ball" cx="0.35" cy="0.3" r="0.8">
                        <stop offset="0" stopColor="#F29A72" />
                        <stop offset="1" stopColor="#B84D27" />
                    </radialGradient>
                </defs>
                <path d="M70 10c-9 0-15 6-15 13" fill="none" stroke="#8A6A12" strokeWidth="9" strokeLinecap="round" />
                <path d="M70 10c9 0 15 6 15 13" fill="none" stroke="#9C7A1C" strokeWidth="9" strokeLinecap="round" />
                <circle cx="70" cy="150" r="12" fill="url(#cl-bell-ball)" />
                <path d="M26 128c0-38 6-92 44-96 38 4 44 58 44 96z" fill="url(#cl-bell-body)" />
                <rect x="16" y="122" width="108" height="20" rx="10" fill="#C9961F" />
                <rect x="20" y="124" width="100" height="7" rx="3.5" fill="#F3CF6C" opacity="0.7" />
                <ellipse cx="70" cy="78" rx="21" ry="14" fill="#FBF3E2" />
                <circle cx="70" cy="79" r="9" fill="#2F8F83" />
                <circle cx="70" cy="79" r="4.2" fill="#1C2B2A" />
                <circle cx="66.5" cy="75.5" r="2.2" fill="#FFFFFF" />
                <path d="M47 76c6-10 40-10 46 0" fill="none" stroke="#9C7414" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
                <path d="M44 52c4-8 10-12 16-14" fill="none" stroke="#FFF4C8" strokeWidth="5" strokeLinecap="round" opacity="0.55" />
            </svg>
        </button>
    );
}

function Plate({ project, index, onOpen }) {
    const facts = projectFacts(project);
    return (
        <li className="cl-shelf-slot">
            <button type="button" className={`cl-plate cl-clay is-${CLAYS[index % 4]}`} style={{ "--fp-x": `${20 + ((index * 29) % 60)}%`, "--fp-y": `${10 + ((index * 17) % 50)}%` }} onClick={() => onOpen(project)} aria-label={`${project.name}: open the set`}>
                <span className="cl-plate-photo">
                    {facts.cover ? <ShapedImg src={sizedImage(facts.cover, 700)} alt="" loading="lazy" /> : <span className="cl-plate-blank">Still to model</span>}
                </span>
                <span className="cl-plate-name">{project.name}</span>
                <span className={`cl-chip is-${facts.statusKey}`}>{STATE[facts.statusKey]}</span>
            </button>
        </li>
    );
}

function Shelf({ projects, onOpen, numbers }) {
    return (
        <ul className="cl-shelf">
            {projects.map((project) => (
                <Plate key={project.id} project={project} index={numbers.get(project.id) - 1} onOpen={onOpen} />
            ))}
        </ul>
    );
}

function Legend() {
    return (
        <p className="cl-legend">
            <span className="cl-chip is-complete">In the can</span> finished
            <span className="cl-chip is-incomplete">Shooting</span> in progress
            <span className="cl-chip is-planned">Storyboarded</span> planned
        </p>
    );
}


/* ---------- the detail set ---------- */

function DetailSet({ project, onClose }) {
    const facts = projectFacts(project);
    const [view, setView] = useState(0);
    const shots = facts.shots;
    return (
        <div className="cl-set">
            <div className="cl-set-stage">
                <div className="cl-set-frame cl-clay is-teal">
                    {shots.length ? <img src={sizedImage(shots[view], 1300)} alt={`${project.name}, frame ${view + 1} of ${shots.length}`} /> : <p className="cl-plate-blank">Still to model</p>}
                </div>
                {shots.length > 1 && (
                    <p className="cl-set-nav">
                        <button type="button" className="cl-button" onClick={() => setView((view - 1 + shots.length) % shots.length)} aria-label="Previous frame">
                            ◀
                        </button>
                        <span>
                            Frame {view + 1} of {shots.length}
                        </span>
                        <button type="button" className="cl-button" onClick={() => setView((view + 1) % shots.length)} aria-label="Next frame">
                            ▶
                        </button>
                    </p>
                )}
            </div>
            <div className="cl-set-text">
                <ClayWord as="h2" className="cl-boil" text={project.name} />
                <p className="cl-set-type">
                    {project.type} <span className={`cl-chip is-${facts.statusKey}`}>{STATE[facts.statusKey]}</span>
                </p>
                <p className="cl-lede">{facts.summary}</p>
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
                {facts.techs.length > 0 && (
                    <ul className="cl-lumps" aria-label="Built with">
                        {facts.techs.map((tech, index) => (
                            <li key={`${tech}-${index}`} className={`cl-lump cl-clay is-${CLAYS[index % 5]}`}>
                                {tech}
                            </li>
                        ))}
                    </ul>
                )}
                {facts.links.length > 0 && (
                    <p className="cl-links">
                        {facts.links.map((link) => (
                            <a key={link.kind} href={link.href} target="_blank" rel="noreferrer">
                                {link.label} ↗
                            </a>
                        ))}
                    </p>
                )}
            </div>
            <button type="button" className="cl-close cl-button" onClick={onClose}>
                Close the set
            </button>
        </div>
    );
}


/* ---------- pages ---------- */

function TheSet({ onOpen, numbers }) {
    const { content } = usePlay();
    const { hero, bio, featured, skills, journey, contacts } = content;
    const picks = [featured.feature, featured.side, ...featured.row].filter(Boolean);
    const rest = featured.also.filter(Boolean);
    const email = contacts.find((link) => String(link.href).startsWith("mailto:"));
    return (
        <>
            <section className="cl-hero" aria-labelledby="cl-name">
                <div className="cl-hero-text">
                    <ClayWord as="h1" id="cl-name" className="cl-name cl-boil" text={hero.name} />
                    <p className="cl-role">{hero.role}</p>
                    <p className="cl-lede">{hero.description}</p>
                    {bio && <p className="cl-muted">{bio}</p>}
                </div>
                <Bell />
            </section>
            <section className="cl-section" aria-labelledby="cl-picks">
                <h2 id="cl-picks" className="cl-boil">
                    On the shelf
                </h2>
                <Shelf projects={picks} onOpen={onOpen} numbers={numbers} />
                {rest.length > 0 && (
                    <div className="cl-more-plates">
                        <p>More plates</p>
                        <ul className="cl-lumps">
                            {rest.map((project, index) => (
                                <li key={project.id} className={`cl-lump cl-clay is-${CLAYS[(index + 2) % 5]}`}>
                                    <button type="button" onClick={() => onOpen(project)} aria-label={`${project.name}: open the set`}>
                                        {project.name}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
                <p className="cl-more">
                    <PageLink to="projects">Every plate →</PageLink>
                </p>
            </section>

            {skills.length > 0 && (
                <section className="cl-section" aria-labelledby="cl-bench">
                    <h2 id="cl-bench" className="cl-boil">
                        On the workbench
                    </h2>
                    <div className="cl-tools">
                        <Workbench skills={skills} />
                    </div>
                </section>
            )}

            <FilmStrip journey={journey} />

            <section className="cl-section" aria-labelledby="cl-write">
                <div className="cl-note cl-clay is-cream">
                    <h2 id="cl-write" className="cl-boil">
                        Post a letter
                    </h2>
                    <p>Write it out, post it, and the reply comes back by email.</p>
                    <p className="cl-note-ways">
                        <PageLink to="contact" className="cl-button is-big">
                            Write a letter
                        </PageLink>
                        {email && <a href={email.href}>{email.value || email.label}</a>}
                    </p>
                </div>
            </section>
        </>
    );
}

function Plates({ onOpen, numbers }) {
    const { content } = usePlay();
    return (
        <section className="cl-section is-first" aria-labelledby="cl-plates">
            <ClayWord as="h1" id="cl-plates" className="cl-boil" text="Plates" />
            <p className="cl-muted cl-intro">{content.projects.length} projects, each modelled on its own plate. Pick one up to see its set.</p>
            <Legend />
            <Shelf projects={content.projects} onOpen={onOpen} numbers={numbers} />
        </section>
    );
}

function Medals() {
    const { content } = usePlay();
    return (
        <section className="cl-section is-first" aria-labelledby="cl-medals">
            <ClayWord as="h1" id="cl-medals" className="cl-boil" text="Medals" />
            <p className="cl-muted cl-intro">Certificates, pressed into clay. Each one can be checked where it was issued.</p>
            <ul className="cl-medals">
                {content.certificates.map((certificate, index) => (
                    <li key={certificate.id} className="cl-medal-card">
                        <span className="cl-ribbon" aria-hidden="true" />
                        <span className="cl-medal cl-clay is-mustard" style={{ "--fp-x": `${30 + ((index * 23) % 40)}%` }} aria-hidden="true">
                            {String(certificate.issuer || "?").trim().charAt(0)}
                        </span>
                        <div className="cl-medal-text">
                            <h2>{certificate.title}</h2>
                            <p className="cl-muted">{certificate.issuer}</p>
                            {certificate.src && <img className="cl-medal-doc" src={certificate.src} alt={`${certificate.title} certificate`} loading="lazy" />}
                            {certificate.verifyUrl && (
                                <a className="cl-medal-verify" href={certificate.verifyUrl} target="_blank" rel="noreferrer">
                                    Verify ↗
                                </a>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}

// the skills, as lumps of clay laid out on the workbench
function Workbench({ skills }) {
    return skills.map((skill) => (
        <div key={skill.id} className="cl-tool-row">
            <h3>{skill.name}</h3>
            <ul className="cl-lumps">
                {skill.items.map((item, index) => (
                    <li key={`${item}-${index}`} className={`cl-lump cl-clay is-${CLAYS[(index + skill.name.length) % 5]}`}>
                        {item}
                    </li>
                ))}
            </ul>
        </div>
    ));
}

function FilmStrip({ journey }) {
    const [frame, setFrame] = useState(0);
    const count = journey.length;
    if (!count) return null;
    const go = (next) => setFrame(Math.max(0, Math.min(count - 1, next)));
    return (
        <section className="cl-section" aria-labelledby="cl-film">
            <h2 id="cl-film" className="cl-boil">
                The journey, frame by frame
            </h2>
            <div className="cl-film">
                <ol className="cl-film-strip" style={{ "--i": frame }}>
                    {journey.map((entry, index) => (
                        <li key={entry.id} className={`cl-film-frame is-${CLAYS[index % 5]}`} aria-current={index === frame ? "step" : undefined}>
                            <span className="cl-film-year">{entry.year}</span>
                            <h3>{entry.title}</h3>
                            <p>{entry.description}</p>
                        </li>
                    ))}
                </ol>
            </div>
            <p className="cl-film-nav">
                <button type="button" className="cl-button" onClick={() => go(frame - 1)} disabled={frame === 0}>
                    ◀ Back a frame
                </button>
                <span aria-live="polite">
                    Frame {pad2(frame + 1)} of {pad2(count)}
                </span>
                <button type="button" className="cl-button" onClick={() => go(frame + 1)} disabled={frame === count - 1}>
                    Next frame ▶
                </button>
            </p>
        </section>
    );
}

function Animator() {
    const { content } = usePlay();
    const { hero, about, journey, skills, awards, hobbies, photos } = content;
    return (
        <>
            <section className="cl-section is-first cl-animator" aria-labelledby="cl-about">
                <figure className="cl-portrait cl-clay is-terra">
                    <span className="cl-portrait-back">
                        <img src={photos.portrait} alt={`Portrait of ${hero.name}`} />
                    </span>
                </figure>
                <div className="cl-animator-text">
                    <ClayWord as="h1" id="cl-about" className="cl-boil" text="The animator" />
                    <p className="cl-lede">{about.title}</p>
                    <p>{about.description}</p>
                    {skills.length > 0 && (
                        <div className="cl-tools">
                            <h2>On the workbench</h2>
                            <Workbench skills={skills} />
                        </div>
                    )}
                    {awards.length > 0 && (
                        <p className="cl-muted">
                            <b>Awards:</b> {awards.map((award) => award.title).join("; ")}.
                        </p>
                    )}
                    {hobbies.length > 0 && (
                        <p className="cl-muted">
                            <b>Between shoots:</b> {hobbies.map((hobby) => hobby.title).join(", ")}.
                        </p>
                    )}
                </div>
            </section>
            <FilmStrip journey={journey} />
        </>
    );
}

function PostBox() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-claymorphism");
    const [posted, setPosted] = useState(0);

    const send = async (event) => {
        const ok = await submit(event);
        if (ok) setPosted((n) => n + 1);
    };

    return (
        <section className="cl-section is-first" aria-labelledby="cl-post">
            <ClayWord as="h1" id="cl-post" className="cl-boil" text="Post a letter" />
            <p className="cl-muted cl-intro">Write it out, post it, and the reply comes back by email.</p>
            <div className="cl-post">
                <form className="cl-mail" onSubmit={send}>
                    <input {...trap} />
                    <span className="cl-stamp cl-clay is-terra" aria-hidden="true" />
                    {[
                        ["name", "From", "name", "text"],
                        ["email", "Return address (email)", "email", "email"],
                        ["subject", "About", "off", "text"],
                    ].map(([key, label, auto, type]) => (
                        <label key={key}>
                            <span>{label}</span>
                            <input name={key} type={type} autoComplete={auto} required maxLength={key === "email" ? 320 : 300} value={form[key]} onChange={set(key)} />
                        </label>
                    ))}
                    <label>
                        <span>Your letter</span>
                        <textarea name="message" required maxLength={8000} rows={6} value={form.message} onChange={set("message")} />
                    </label>
                    <div className="cl-send">
                        <button type="submit" className="cl-button is-big" disabled={sending}>
                            {sending ? "Posting…" : "Post it"}
                        </button>
                        <p role="status" aria-live="polite">
                            {status.text}
                        </p>
                    </div>
                </form>
                <div className="cl-postbox" data-posted={posted ? "" : undefined}>
                    <svg key={posted} className="cl-postbox-svg" viewBox="0 0 200 300" aria-hidden="true">
                        <defs>
                            <linearGradient id="cl-box" x1="0" x2="1">
                                <stop offset="0" stopColor="#E0784F" />
                                <stop offset="0.45" stopColor="#D9653B" />
                                <stop offset="1" stopColor="#A9441F" />
                            </linearGradient>
                            <clipPath id="cl-slot-clip">
                                <rect x="0" y="0" width="200" height="104" />
                            </clipPath>
                        </defs>
                        <rect x="62" y="232" width="76" height="56" rx="10" fill="#7A3A1E" />
                        <path d="M40 240V92c0-38 26-64 60-64s60 26 60 64v148z" fill="url(#cl-box)" />
                        <path d="M30 96c0-46 30-76 70-76s70 30 70 76z" fill="#C2532D" />
                        <rect x="26" y="90" width="148" height="16" rx="8" fill="#B84A26" />
                        <rect x="62" y="122" width="76" height="12" rx="6" fill="#3B1B0E" />
                        <rect x="66" y="152" width="68" height="44" rx="10" fill="#F4E9D6" opacity="0.92" />
                        <path d="M76 164h48M76 174h40M76 184h30" stroke="#A9441F" strokeWidth="3" strokeLinecap="round" />
                        <path d="M52 70c6-16 18-26 30-30" fill="none" stroke="#F7B08F" strokeWidth="6" strokeLinecap="round" opacity="0.6" />
                        <g className="cl-envelope" clipPath="url(#cl-slot-clip)">
                            <g className="cl-envelope-move">
                                <rect x="70" y="96" width="60" height="38" rx="5" fill="#FBF3E2" stroke="#CDB89A" strokeWidth="2" />
                                <path d="M72 99l28 18 28-18" fill="none" stroke="#CDB89A" strokeWidth="2" />
                            </g>
                        </g>
                    </svg>
                    <p className="cl-postbox-note">{posted ? "Posted. It is on its way." : "The post box. Your letter goes in here."}</p>
                </div>
            </div>
            <div className="cl-section is-tight">
                <h2>Other ways in</h2>
                <ul className="cl-lumps is-links">
                    {content.contacts.map((link, index) => (
                        <li key={link.id} className={`cl-lump cl-clay is-${CLAYS[index % 5]}`}>
                            <a href={link.href} {...(String(link.href).startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })}>
                                {link.label}: {link.value || link.label}
                            </a>
                        </li>
                    ))}
                    <li className="cl-lump cl-clay is-cream">
                        <a href={content.resumeHref} download>
                            Résumé (PDF)
                        </a>
                    </li>
                </ul>
                {content.photos.contact && (
                    <figure className="cl-snapshot">
                        <span className="cl-blob cl-clay is-teal" aria-hidden="true" />
                        <img src={content.photos.contact} alt={`${content.hero.name} on a mountain summit`} loading="lazy" />
                        <figcaption>On location</figcaption>
                    </figure>
                )}
            </div>
        </section>
    );
}


const PAGES = { home: TheSet, projects: Plates, certificates: Medals, about: Animator, contact: PostBox };

function StopMotion({ page }) {
    const { content } = usePlay();
    const [open, setOpen] = useState(null);
    const close = useCallback(() => setOpen(null), []);
    const numbers = new Map(content.projects.map((project, index) => [project.id, index + 1]));
    const Page = PAGES[page] || TheSet;

    return (
        <div className="cl">
            <svg className="cl-filters" aria-hidden="true" focusable="false">
                {[1, 2, 3].map((seed) => (
                    <filter key={seed} id={`cl-boil-${seed}`}>
                        <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed={seed} />
                        <feDisplacementMap in="SourceGraphic" scale="2.6" />
                    </filter>
                ))}
            </svg>
            <header className="cl-top">
                <PageLink to="home" className="cl-logo" aria-label={`${content.hero.name}, home`}>
                    <ClayWord text="IVHEL" />
                </PageLink>
                <nav className="cl-nav" aria-label="Pages">
                    {NAV.map((item) => (
                        <PageLink key={item.id} to={item.id}>
                            {item.label}
                        </PageLink>
                    ))}
                </nav>
            </header>
            <main className="cl-main">
                <Page onOpen={setOpen} numbers={numbers} />
            </main>
            <footer className="cl-foot">
                <p>Modelled by hand by {content.hero.name}, twelve frames a second.</p>
            </footer>
            <PlayDialog open={Boolean(open)} onClose={close} label={open ? `${open.name}, the set` : "The set"} className="cl-dialog">
                {open && <DetailSet project={open} onClose={close} />}
            </PlayDialog>
        </div>
    );
}

export default StopMotion;
