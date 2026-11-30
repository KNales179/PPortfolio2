import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { usePageHref, usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import { projectFacts, sizedImage, splitSentences } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";
import { useInView } from "../../kit/hooks";
import ShapedImg from "../../kit/ShapedImg";

import "@fontsource-variable/bodoni-moda/standard.css";
import "@fontsource-variable/bodoni-moda/standard-italic.css";
import "@fontsource-variable/newsreader/standard.css";
import "@fontsource-variable/newsreader/standard-italic.css";
import "@fontsource-variable/inter-tight/index.css";
import "./interview.css";

// ============================================================
// THE INTERVIEW (`editorial`): a magazine feature
// ============================================================
//
// I·BELL, the developer issue. Home is the cover with its cover
// lines and the contents; About is the interview itself (the
// questions are the magazine's, every answer is Ivhel's own
// words from the content files); Projects are photo spreads;
// Certificates are The List; Contact is Letters.
//
// Signature: the interview's question index stays beside the
// text, marks the question you're reading, and jumps between
// them. Pull quotes are set in Bodoni italic against Newsreader.
// ============================================================

const ISSUE = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });

const CONTENTS = [
    { id: "home", label: "Cover", folio: 1 },
    { id: "about", label: "The Interview", folio: 24 },
    { id: "projects", label: "Spreads", folio: 38 },
    { id: "certificates", label: "The List", folio: 52 },
    { id: "contact", label: "Letters", folio: 60 },
];

const STATUS_LINE = { complete: "Finished and in use", incomplete: "Still in progress", planned: "Planned, not yet built" };

const pad = (n) => String(n).padStart(2, "0");
// cover-line case: lower-case Capitalised words, keep acronyms ("AI-Powered")
const coverCase = (text) =>
    String(text || "")
        .split(" ")
        .map((word) => (/^[A-Z][a-z]/.test(word) ? word.toLowerCase() : word))
        .join(" ");
const sentences = splitSentences;
const firstSentence = (text) => sentences(text)[0] || String(text || "");
const external = { target: "_blank", rel: "noreferrer" };

// the line that makes the best pull quote: short enough to set big
const pullFrom = (text, avoid = "") => {
    const options = sentences(text).filter((s) => s.length >= 40 && s.length <= 150 && s !== avoid);
    return options.sort((a, b) => b.length - a.length)[0] || "";
};


/* ---------- the furniture of a magazine ---------- */

function Masthead() {
    return (
        <header className="iv-head">
            <PageLink to="home" className="iv-logo" aria-label="I·BELL, the cover">
                I<span aria-hidden="true">·</span>BELL
            </PageLink>
            <nav className="iv-nav" aria-label="Contents">
                {CONTENTS.map((item) => (
                    <PageLink key={item.id} to={item.id}>
                        {item.label}
                    </PageLink>
                ))}
            </nav>
            <p className="iv-issue">{ISSUE}</p>
        </header>
    );
}

function Folio({ page }) {
    const item = CONTENTS.find((entry) => entry.id === page) || CONTENTS[0];
    return (
        <footer className="iv-foot">
            <span className="iv-foot-folio">{item.folio}</span>
            <span>I·BELL · The developer issue · {ISSUE}</span>
            <nav aria-label="Contents, again">
                {CONTENTS.map((entry) => (
                    <PageLink key={entry.id} to={entry.id}>
                        {entry.label}
                    </PageLink>
                ))}
            </nav>
        </footer>
    );
}

function Opener({ title, children }) {
    return (
        <header className="iv-opener">
            <h1>{title}</h1>
            {children && <div className="iv-standfirst">{children}</div>}
        </header>
    );
}

// images slide in from their spine as the spread comes into view
function Photo({ src, alt, width = 1200, className = "" }) {
    const ref = useRef(null);
    const seen = useInView(ref, { margin: "0px 0px -15% 0px" });
    return (
        <span ref={ref} className={`iv-photo ${className}`.trim()} data-seen={seen ? "" : undefined}>
            <img src={sizedImage(src, width)} alt={alt} loading="lazy" />
        </span>
    );
}


/* ---------- the cover ---------- */

// the skills, as a magazine kit page: what the subject works with
function Kit({ skills }) {
    if (!skills.length) return null;
    return (
        <dl className="iv-kit">
            {skills.map((skill) => (
                <div key={skill.id}>
                    <dt>{skill.name}</dt>
                    <dd>{skill.items.join(" · ")}</dd>
                </div>
            ))}
        </dl>
    );
}

const STATE_LINE = { complete: "Finished", incomplete: "In progress", planned: "Planned" };

// after the cover, the front of the book: the edit, the rest of the
// issue, the kit, the path so far, and letters
function FrontOfBook() {
    const { content } = usePlay();
    const href = usePageHref();
    const { hero, featured, skills, journey, years, contacts } = content;
    const edit = [featured.feature, featured.side, ...featured.row].filter(Boolean);
    const rest = featured.also.filter(Boolean);
    const email = contacts.find((link) => String(link.href).startsWith("mailto:"));
    const folio = (id) => CONTENTS.find((entry) => entry.id === id).folio;
    const first = hero.name.split(" ")[0];

    return (
        <div className="iv-front">
            <section aria-labelledby="iv-edit-h">
                <header className="iv-front-head">
                    <h2 id="iv-edit-h">The Edit</h2>
                    <p>
                        {edit.length} projects from this issue. The spreads start on page {folio("projects")}.
                    </p>
                </header>
                <ol className="iv-edit-list">
                    {edit.map((project) => {
                        const facts = projectFacts(project);
                        return (
                            <li key={project.id}>
                                <Link to={href("projects", { p: project.slug })} className="iv-edit-item">
                                    <span className="iv-edit-photo">
                                        {facts.cover ? <ShapedImg src={sizedImage(facts.cover, 500)} alt="" loading="lazy" /> : <span className="iv-edit-blank" />}
                                    </span>
                                    <b>{project.name}</b>
                                    <span>{project.type}</span>
                                    <span className="iv-edit-state">{STATE_LINE[facts.statusKey]}</span>
                                </Link>
                            </li>
                        );
                    })}
                </ol>
                {rest.length > 0 && (
                    <p className="iv-edit-more">
                        <b>Also in this issue:</b>{" "}
                        {rest.map((project, index) => (
                            <span key={project.id}>
                                <Link to={href("projects", { p: project.slug })}>{project.name}</Link>
                                {index < rest.length - 1 ? ", " : "."}
                            </span>
                        ))}
                    </p>
                )}
            </section>

            <div className="iv-front-cols">
                {skills.length > 0 && (
                    <section aria-labelledby="iv-kit-h">
                        <header className="iv-front-head">
                            <h2 id="iv-kit-h">The Kit</h2>
                            <p>What {first} builds with.</p>
                        </header>
                        <Kit skills={skills} />
                    </section>
                )}
                {journey.length > 0 && (
                    <section aria-labelledby="iv-path-h">
                        <header className="iv-front-head">
                            <h2 id="iv-path-h">The path so far</h2>
                            <p>{years ? `${years.first} to ${years.last}, in brief.` : "In brief."}</p>
                        </header>
                        <ol className="iv-path">
                            {journey.map((entry) => (
                                <li key={entry.id}>
                                    <b>{entry.year}.</b> {entry.title}. <span>{entry.description}</span>
                                </li>
                            ))}
                        </ol>
                    </section>
                )}
            </div>

            <section className="iv-write" aria-labelledby="iv-write-h">
                <h2 id="iv-write-h">Letters</h2>
                <p>Write in. Replies come by email.</p>
                <p className="iv-write-ways">
                    {email && <a href={email.href}>{email.value || email.label}</a>}
                    <PageLink to="contact">Write a letter, page {folio("contact")} →</PageLink>
                </p>
            </section>
        </div>
    );
}

function Cover() {
    const { content } = usePlay();
    const { hero, featured, projects, certificates, years } = content;
    const lead = [featured.feature, featured.side, ...featured.row].filter(Boolean);
    // a cover wants a tall picture: the first phone capture among the featured
    const star =
        lead.find((project) => project.layout === "portrait" && projectFacts(project).cover) ||
        lead.find((project) => projectFacts(project).cover) ||
        lead[0];
    const lines = lead.filter((project) => project !== star).slice(0, 2);
    const span = years ? years.last - years.first + 1 : 0;

    const toc = [
        { id: "about", title: "The Interview", dek: `${hero.name} on logic, planning, and learning on the job.` },
        { id: "projects", title: "Spreads", dek: `${projects.length} projects, photographed in use.` },
        { id: "certificates", title: "The List", dek: `${certificates.length} certificates, and where to check them.` },
        { id: "contact", title: "Letters", dek: "Write in. Replies come by email." },
    ];

    return (
        <>
        <section className="iv-stand">
            <div className="iv-cover">
                <p className="iv-mast" aria-hidden="true">
                    I·BELL
                </p>
                <p className="iv-dateline">{ISSUE} · The developer issue</p>

                {star && projectFacts(star).cover && (
                    <span className="iv-cover-photo">
                        <ShapedImg src={sizedImage(projectFacts(star).cover, 900)} alt={`${star.name} on screen`} />
                    </span>
                )}

                <div className="iv-lines">
                    <h1 className="iv-cover-head">
                        <span>{hero.name}</span>
                        <em>The Interview</em>
                    </h1>
                    <ul>
                        {star && (
                            <li>
                                <b>{star.name}:</b> {coverCase(star.type)}
                            </li>
                        )}
                        {lines.map((project) => (
                            <li key={project.id}>
                                <b>{project.name}:</b> {coverCase(project.type)}
                            </li>
                        ))}
                    </ul>
                    <p className="iv-plus">
                        Plus: {certificates.length} certificates{span ? ` and ${span} years of code` : ""}
                    </p>
                </div>

                <span className="iv-flash" aria-hidden="true">
                    <b>{projects.length}</b> projects inside
                </span>
                <span className="iv-barcode" aria-hidden="true" />
            </div>

            <nav className="iv-toc" aria-labelledby="iv-toc-title">
                <h2 id="iv-toc-title">In this issue</h2>
                <ol>
                    {toc.map((item) => (
                        <li key={item.id}>
                            <PageLink to={item.id}>
                                <span className="iv-toc-folio">{CONTENTS.find((entry) => entry.id === item.id).folio}</span>
                                <span className="iv-toc-text">
                                    <b>{item.title}</b>
                                    <span>{item.dek}</span>
                                </span>
                            </PageLink>
                        </li>
                    ))}
                </ol>
            </nav>
        </section>
        <FrontOfBook />
        </>
    );
}


/* ---------- the interview ---------- */

function Interview() {
    const { content, tier } = usePlay();
    const { hero, about, journey, skills, strengths, hobbies, projects, photos } = content;
    const [current, setCurrent] = useState("q-who");
    const lockRef = useRef(null);

    const building = projects.filter((project) => projectFacts(project).statusKey === "incomplete");
    const headline = pullFrom(about.description) || about.title;
    const secondQuote = pullFrom(strengths.map((strength) => strength.description).join(" "));

    const questions = [
        { id: "q-who", short: "Who", q: "Who are you, and what do you build?", answer: [about.description] },
        { id: "q-how", short: "How", q: "How do you approach a new feature?", answer: strengths.map((strength) => strength.description), pull: secondQuote },
        { id: "q-kit", short: "Kit", q: "What do you build with?", kit: skills },
        { id: "q-path", short: "Path", q: "What has the path looked like so far?", path: journey },
        {
            id: "q-now",
            short: "Now",
            q: "What are you working on now?",
            answer: building.length
                ? building.map((project) => `${project.name}: ${projectFacts(project).summary}`)
                : ["The work in progress lives with the spreads."],
        },
        { id: "q-off", short: "Off duty", q: "And away from the keyboard?", answer: [`${hobbies.map((hobby) => hobby.title).join(", ")}.`] },
        { id: "q-reach", short: "Reach", q: "Where can people find you?", reach: true },
    ];

    // the index marks the question being read: the last one whose
    // top has passed a line a third of the way down. A jump holds
    // its question until the reader scrolls on their own.
    useEffect(() => {
        let frame = 0;
        const measure = () => {
            frame = 0;
            if (lockRef.current) {
                setCurrent(lockRef.current);
                return;
            }
            const sections = [...document.querySelectorAll(".iv-qa")];
            if (!sections.length) return;
            const line = window.innerHeight * 0.35;
            let active = sections[0].id;
            for (const section of sections) {
                if (section.getBoundingClientRect().top <= line) active = section.id;
            }
            if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
                active = sections[sections.length - 1].id;
            }
            setCurrent(active);
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(measure);
        };
        const release = () => {
            lockRef.current = null;
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("wheel", release, { passive: true });
        window.addEventListener("touchstart", release, { passive: true });
        window.addEventListener("keydown", release);
        measure();
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("wheel", release);
            window.removeEventListener("touchstart", release);
            window.removeEventListener("keydown", release);
        };
    }, []);

    const jump = (id) => {
        const target = document.getElementById(id);
        if (!target) return;
        lockRef.current = id;
        target.scrollIntoView({ behavior: tier === "full" ? "smooth" : "auto", block: "start" });
        target.querySelector("h2")?.focus({ preventScroll: true });
        setCurrent(id);
    };

    return (
        <>
            <section className="iv-open">
                <div className="iv-open-text">
                    <h1 className="iv-open-quote">“{headline}”</h1>
                    <p className="iv-standfirst">
                        {hero.name}, a {String(hero.role).toLowerCase()}, on logic, planning, and learning on the job. The questions are ours; every answer is in{" "}
                        {hero.name.split(" ")[0]}’s own words.
                    </p>
                </div>
                <figure className="iv-open-photo">
                    <Photo src={photos.portrait} alt={`Portrait of ${hero.name}`} width={1100} />
                    <figcaption>{hero.name}.</figcaption>
                </figure>
            </section>

            <div className="iv-qa-body">
                <nav className="iv-qnav" aria-label="Questions">
                    <ol>
                        {questions.map((question, index) => (
                            <li key={question.id}>
                                <button type="button" aria-current={current === question.id ? "true" : undefined} onClick={() => jump(question.id)}>
                                    <span>Q{index + 1}</span> {question.short}
                                </button>
                            </li>
                        ))}
                    </ol>
                </nav>

                <div className="iv-qa-text">
                    {questions.map((question, index) => (
                        <section key={question.id} id={question.id} className="iv-qa" aria-labelledby={`${question.id}-h`}>
                            <h2 id={`${question.id}-h`} tabIndex={-1} className="iv-q">
                                {question.q}
                            </h2>
                            {question.answer?.map((paragraph, at) => (
                                <p key={at} className={index === 0 && at === 0 ? "iv-dropcap" : undefined}>
                                    {paragraph}
                                </p>
                            ))}
                            {question.path && (
                                <ol className="iv-path">
                                    {question.path.map((entry) => (
                                        <li key={entry.id}>
                                            <b>{entry.year}.</b> {entry.title}. <span>{entry.description}</span>
                                        </li>
                                    ))}
                                </ol>
                            )}
                            {question.kit && <Kit skills={question.kit} />}
                            {question.reach && (
                                <p>
                                    Letters are open: <PageLink to="contact">write to {hero.name.split(" ")[0]}</PageLink>, and the reply comes by email.
                                </p>
                            )}
                            {question.pull && <blockquote className="iv-pull">{question.pull}</blockquote>}
                        </section>
                    ))}
                </div>
            </div>
        </>
    );
}


/* ---------- the spreads ---------- */

function Spread({ project, index }) {
    const facts = projectFacts(project);
    const [more, setMore] = useState(false);
    const paragraphs = facts.sections.flatMap((section) => section.texts);
    const shown = more ? paragraphs : paragraphs.slice(0, 2);
    const quote = facts.notes.reflection[0] || facts.notes.learned[0] || "";
    const pull = quote ? firstSentence(quote) : "";
    const flip = index % 2 === 1;

    return (
        <article className={`iv-spread${flip ? " is-flip" : ""}`} aria-labelledby={`iv-s-${project.slug}`}>
            <figure className="iv-spread-photo">
                {facts.cover ? (
                    <>
                        <Photo src={facts.cover} alt={`${project.name}, screen 1`} />
                        <figcaption>
                            Pictured: {project.name}
                            {facts.shots.length > 1 ? `, 1 of ${facts.shots.length} screens` : ""}.
                        </figcaption>
                    </>
                ) : (
                    <span className="iv-spread-blank" aria-hidden="true">
                        {project.name}
                    </span>
                )}
            </figure>

            <div className="iv-spread-text">
                <h2 id={`iv-s-${project.slug}`}>{project.name}</h2>
                <p className="iv-spread-dek">
                    {project.type}. <span>{STATUS_LINE[facts.statusKey]}.</span>
                </p>
                <p className="iv-dropcap">{facts.summary}</p>
                {shown.map((paragraph, at) => (
                    <p key={at}>{paragraph}</p>
                ))}
                {paragraphs.length > 2 && (
                    <button type="button" className="iv-more" aria-expanded={more} onClick={() => setMore((open) => !open)}>
                        {more ? "Fold it back" : `Continued: ${paragraphs.length - 2} more paragraph${paragraphs.length - 2 > 1 ? "s" : ""}`}
                    </button>
                )}
                {pull && <blockquote className="iv-pull">{pull}</blockquote>}
                {facts.techs.length > 0 && <p className="iv-credits">Built with {facts.techs.join(", ")}.</p>}
                {facts.links.length > 0 && (
                    <p className="iv-links">
                        {facts.links.map((link) => (
                            <a key={link.kind} href={link.href} {...external}>
                                {link.label} ↗
                            </a>
                        ))}
                    </p>
                )}
            </div>

            {facts.shots.length > 1 && (
                <ol className="iv-strip" aria-label={`More of ${project.name}`}>
                    {facts.shots.slice(1, 5).map((shot, at) => (
                        <li key={shot}>
                            <ShapedImg src={sizedImage(shot, 500)} alt={`${project.name}, screen ${at + 2}`} loading="lazy" />
                        </li>
                    ))}
                </ol>
            )}

            <p className="iv-spread-folio">
                {38 + index * 2} · I·BELL
            </p>
        </article>
    );
}

function Spreads() {
    const { content } = usePlay();
    const [params] = useSearchParams();
    const target = params.get("p");

    // from the front of the book: open at that project's spread. Pictures
    // above it load late and push it down, so aim again as they arrive,
    // until the reader scrolls on their own.
    useEffect(() => {
        if (!target) return undefined;
        const go = () => document.getElementById(`iv-s-${target}`)?.closest(".iv-spread")?.scrollIntoView({ block: "start", behavior: "instant" });
        const timers = [0, 350, 900, 1700].map((ms) => window.setTimeout(go, ms));
        const stop = () => timers.forEach((timer) => window.clearTimeout(timer));
        const options = { passive: true, once: true };
        window.addEventListener("wheel", stop, options);
        window.addEventListener("touchstart", stop, options);
        window.addEventListener("keydown", stop, { once: true });
        return () => {
            stop();
            window.removeEventListener("wheel", stop, options);
            window.removeEventListener("touchstart", stop, options);
            window.removeEventListener("keydown", stop);
        };
    }, [target]);

    return (
        <>
            <Opener title="Spreads">
                <p>{content.projects.length} projects, photographed in use, with notes from the person who built them.</p>
            </Opener>
            {content.projects.map((project, index) => (
                <Spread key={project.id} project={project} index={index} />
            ))}
        </>
    );
}


/* ---------- the list ---------- */

function List() {
    const { content } = usePlay();
    return (
        <>
            <Opener title="The List">
                <p>{content.certificates.length} certificates, and where to check them.</p>
            </Opener>
            <ol className="iv-list">
                {content.certificates.map((certificate, index) => (
                    <li key={certificate.id}>
                        <span className="iv-list-no" aria-hidden="true">
                            {pad(index + 1)}
                        </span>
                        <div className="iv-list-text">
                            <h2>{certificate.title}</h2>
                            <p>{certificate.issuer}</p>
                            {certificate.verifyUrl && (
                                <a href={certificate.verifyUrl} {...external}>
                                    Check it ↗
                                </a>
                            )}
                        </div>
                        {certificate.src && <img className="iv-list-img" src={certificate.src} alt={`${certificate.title} certificate`} loading="lazy" />}
                    </li>
                ))}
            </ol>

            {content.awards.length > 0 && (
                <section className="iv-also" aria-labelledby="iv-also">
                    <h2 id="iv-also">Also honoured</h2>
                    <ul>
                        {content.awards.map((award) => (
                            <li key={award.id}>
                                <b>{award.title}</b> <span>{award.category}.</span> {award.description}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
}


/* ---------- letters ---------- */

function Letters() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-editorial");
    const first = content.hero.name.split(" ")[0];

    return (
        <>
            <Opener title="Letters">
                <p>Write to {first}. Replies come by email.</p>
            </Opener>

            <div className="iv-letters">
                <form className="iv-letter" onSubmit={submit}>
                    <input {...trap} />
                    <label className="iv-re">
                        <span>Re:</span>
                        <input name="subject" required maxLength={300} placeholder="What it's about" value={form.subject} onChange={set("subject")} />
                    </label>
                    <p className="iv-dear" aria-hidden="true">
                        Dear {first},
                    </p>
                    <label className="sr" htmlFor="iv-message">
                        Your letter
                    </label>
                    <textarea id="iv-message" name="message" required maxLength={8000} rows={9} value={form.message} onChange={set("message")} />
                    <div className="iv-sign">
                        <span aria-hidden="true">Yours,</span>
                        <label>
                            <span className="sr">Your name</span>
                            <input name="name" autoComplete="name" required maxLength={200} placeholder="Your name" value={form.name} onChange={set("name")} />
                        </label>
                        <label>
                            <span className="sr">Your email</span>
                            <input name="email" type="email" autoComplete="email" required maxLength={320} placeholder="Your email, for the reply" value={form.email} onChange={set("email")} />
                        </label>
                    </div>
                    <div className="iv-send">
                        <button type="submit" disabled={sending}>
                            {sending ? "Posting…" : "Post the letter"}
                        </button>
                        <p role="status" aria-live="polite" className={status.type === "error" ? "is-error" : undefined}>
                            {status.text}
                        </p>
                    </div>
                </form>

                <aside className="iv-imprint" aria-labelledby="iv-imprint">
                    <h2 id="iv-imprint">The masthead</h2>
                    <dl>
                        <div>
                            <dt>Editor, design, front end and back end</dt>
                            <dd>{content.hero.name}</dd>
                        </div>
                        {content.contacts.map((link) => (
                            <div key={link.id}>
                                <dt>{link.label}</dt>
                                <dd>
                                    <a href={link.href} {...(String(link.href).startsWith("mailto:") ? {} : external)}>
                                        {link.value || link.label}
                                    </a>
                                </dd>
                            </div>
                        ))}
                        <div>
                            <dt>Back issues</dt>
                            <dd>
                                <a href={content.resumeHref} download>
                                    The résumé, as a PDF
                                </a>
                            </dd>
                        </div>
                    </dl>
                    {content.photos.contact && (
                        <figure className="iv-imprint-photo">
                            <Photo src={content.photos.contact} alt={`${content.hero.name} on a mountain summit`} width={900} />
                            <figcaption>On location.</figcaption>
                        </figure>
                    )}
                </aside>
            </div>
        </>
    );
}


/* ---------- the issue ---------- */

const PAGES = { home: Cover, about: Interview, projects: Spreads, certificates: List, contact: Letters };

function Magazine({ page }) {
    const Page = PAGES[page] || Cover;

    return (
        <div className={`iv iv-page-${page}`}>
            <Masthead />
            <main className="iv-main">
                <Page />
            </main>
            <Folio page={page} />
        </div>
    );
}

export default Magazine;
