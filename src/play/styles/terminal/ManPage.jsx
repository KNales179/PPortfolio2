import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { usePageHref, usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import { projectFacts, sharedTechs, sizedImage } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";
import Pager from "./Pager";
import { certFile } from "./shell";

import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";
import "@fontsource/courier-prime/400-italic.css";
import "./manpage.css";

// ============================================================
// MAN PAGE (`terminal`): ivhel(1)
// ============================================================
//
// The portfolio as a Unix manual, printed black on paper-white
// (dark mode is a dim terminal, never green on black). Pages are
// man pages: ivhel(1), ivhel-projects(1) with an ls -l listing,
// one page per project (fico(1)…), certs(5), ivhel(7), mail(1).
// The tmux status bar on top is the nav; less's status line at
// the bottom opens a working prompt (Pager.jsx).
// ============================================================

const WINDOWS = [
    { id: "home", label: "ivhel(1)" },
    { id: "projects", label: "projects(1)" },
    { id: "certificates", label: "certs(5)" },
    { id: "about", label: "ivhel(7)" },
    { id: "contact", label: "mail(1)" },
];

const MODE = { complete: "-rwxr-xr-x", incomplete: "-rw-r--r--", planned: "----------" };
const NOTE_TITLES = { learned: "Learned", challenges: "Challenges", technical: "Technical", reflection: "Reflection" };

const MONTH = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });
const lower = (value) => String(value || "").toLowerCase();
const flag = (value) => lower(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const bare = (url) => String(url).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const external = { target: "_blank", rel: "noreferrer" };


/* ---------- the building blocks of a man page ---------- */

function Head({ name, section, title }) {
    const ref = `${name.toUpperCase()}(${section})`;
    return (
        <header className="mp-head">
            <span>{ref}</span>
            <span className="mp-head-mid">{title}</span>
            <span>{ref}</span>
        </header>
    );
}

function Foot({ name, section }) {
    return (
        <footer className="mp-foot">
            <span>ivhel 2026</span>
            <span className="mp-head-mid">{MONTH}</span>
            <span>{`${name.toUpperCase()}(${section})`}</span>
        </footer>
    );
}

function Sec({ title, children }) {
    const id = `mp-${flag(title)}`;
    return (
        <section className="mp-sec" aria-labelledby={id}>
            <h2 id={id}>{title}</h2>
            <div className="mp-body">{children}</div>
        </section>
    );
}

// .TP: a short tag shares the line with its text; a long one
// takes its own line and the text hangs below it, as man does.
function TP({ tag, label, children }) {
    const inline = String(label ?? tag).length < 7;
    return (
        <div className={`mp-tp${inline ? " is-inline" : ""}`}>
            <div className="mp-tag">{tag}</div>
            <div className="mp-desc">{children}</div>
        </div>
    );
}

// a cross-reference, the way man pages write them: name(section)
function Ref({ to, name, section, params }) {
    const href = usePageHref();
    return (
        <Link className="mp-ref" to={href(to, params)}>
            <b>{name}</b>({section})
        </Link>
    );
}

function Figure({ src, alt, n, caption, width = 1100 }) {
    return (
        <figure className="mp-fig">
            <img src={sizedImage(src, width)} alt={alt} loading="lazy" />
            <figcaption>
                Figure {n}. {caption}
            </figcaption>
        </figure>
    );
}

function Tmux() {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 30000);
        return () => window.clearInterval(timer);
    }, []);

    const time = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    const date = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" }).replace(/ /g, "-");

    return (
        <nav className="mp-tmux" aria-label="Pages">
            <span className="mp-tmux-session" aria-hidden="true">[ivhel]</span>
            {WINDOWS.map((pane, index) => (
                <PageLink key={pane.id} to={pane.id}>
                    {index}:{pane.label}
                </PageLink>
            ))}
            <span className="mp-tmux-clock" aria-hidden="true">
                "ivhel@portfolio" {time} {date}
            </span>
        </nav>
    );
}


/* ---------- ivhel(1) ---------- */

// HISTORY: the journey, one tagged paragraph a year
function History({ journey }) {
    if (!journey.length) return null;
    return (
        <Sec title="HISTORY">
            {journey.map((entry) => (
                <TP key={entry.id} tag={entry.year}>
                    <p>
                        <b>{entry.title}.</b> {entry.description}
                    </p>
                </TP>
            ))}
        </Sec>
    );
}

function Home() {
    const { content } = usePlay();
    const { hero, bio, featured, skills, journey, contacts, projects } = content;
    const email = contacts.find((link) => String(link.href).startsWith("mailto:"));
    const lead = [featured.feature, featured.side, ...featured.row, ...featured.also].filter(Boolean);

    return (
        <>
            <Head name="ivhel" section="1" title="User Commands" />

            <Sec title="NAME">
                <h1 className="mp-h1">ivhel - {lower(hero.role)}</h1>
            </Sec>

            <Sec title="SYNOPSIS">
                <p>
                    <b>ivhel</b> [<b>build</b> <u>mobile</u>|<u>web</u>] [<b>from</b> <u>idea</u>] [<b>to</b> <u>production</u>]
                </p>
            </Sec>

            <Sec title="DESCRIPTION">
                <p>{hero.description}</p>
                {bio && <p>{bio}</p>}
            </Sec>

            <Sec title="COMMANDS">
                <p>Each project answers to its own name.</p>
                {lead.map((project) => {
                    const facts = projectFacts(project);
                    return (
                        <TP key={project.id} label={`${project.slug}(1)`} tag={<Ref to="projects" params={{ p: project.slug }} name={project.slug} section="1" />}>
                            {project.name}: {lower(project.type)}.{facts.statusKey !== "complete" && ` (${lower(facts.statusLabel)})`}
                        </TP>
                    );
                })}
                <p>
                    All {projects.length} of them are in <Ref to="projects" name="ivhel-projects" section="1" />.
                </p>
            </Sec>

            <Sec title="OPTIONS">
                {skills.map((skill) => (
                    <TP key={skill.id} label={`--${flag(skill.name)}`} tag={<b>--{flag(skill.name)}</b>}>
                        {skill.items.join(", ")}.
                    </TP>
                ))}
            </Sec>

            <Sec title="EXIT STATUS">
                <TP tag="0">The idea shipped.</TP>
                <TP tag="1">
                    Still being built. See <Ref to="projects" name="ivhel-projects" section="1" />.
                </TP>
            </Sec>

            <Sec title="SEE ALSO">
                <p>
                    <Ref to="projects" name="ivhel-projects" section="1" />, <Ref to="certificates" name="certs" section="5" />,{" "}
                    <Ref to="about" name="ivhel" section="7" />, <Ref to="contact" name="mail" section="1" />
                </p>
            </Sec>

            <Sec title="BUGS">
                <p>
                    Report them to {email ? <a href={email.href}>{email.value}</a> : <Ref to="contact" name="mail" section="1" />}.
                </p>
            </Sec>

            <History journey={journey} />

            <Sec title="AUTHOR">
                <p>Written by {hero.name}.</p>
            </Sec>

            <Foot name="ivhel" section="1" />
        </>
    );
}


/* ---------- ivhel-projects(1) and each project's own page ---------- */

function Listing() {
    const { content } = usePlay();
    const href = usePageHref();
    const count = content.projects.length;

    return (
        <>
            <Head name="ivhel-projects" section="1" title="User Commands" />

            <Sec title="NAME">
                <h1 className="mp-h1">ivhel-projects - everything ivhel has built, is building, or plans to</h1>
            </Sec>

            <Sec title="SYNOPSIS">
                <p>
                    <b>open</b> <u>project</u>
                </p>
            </Sec>

            <Sec title="DESCRIPTION">
                <p>
                    {count} projects, listed the way <b>ls -l</b> would list them. Select one to read its own page, or press <b>:</b> and type{" "}
                    <b>open</b> <u>name</u>.
                </p>
            </Sec>

            <Sec title="LISTING">
                <p className="mp-total">total {count}</p>
                <ul className="mp-ls">
                    {content.projects.map((project) => {
                        const facts = projectFacts(project);
                        return (
                            <li key={project.id}>
                                <Link className="mp-row" to={href("projects", { p: project.slug })}>
                                    <span className="mp-mode">
                                        {MODE[facts.statusKey]}
                                        <span className="sr"> ({facts.statusLabel})</span>
                                    </span>
                                    <span className="mp-size" title="technologies">{String(facts.techs.length).padStart(2, " ")}</span>
                                    <span className="mp-name">{project.slug}</span>
                                    <span className="mp-type">{project.type}</span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </Sec>

            <Sec title="NOTES">
                <p>The mode column says where each project stands.</p>
                <TP label={MODE.complete} tag={<code>{MODE.complete}</code>}>Executable: finished, and it runs.</TP>
                <TP label={MODE.incomplete} tag={<code>{MODE.incomplete}</code>}>Still being written: in progress.</TP>
                <TP label={MODE.planned} tag={<code>{MODE.planned}</code>}>Nothing written yet: planned.</TP>
                <p>The number after it is how many technologies the project uses.</p>
            </Sec>

            <Sec title="SEE ALSO">
                <p>
                    <Ref to="home" name="ivhel" section="1" />, <Ref to="certificates" name="certs" section="5" />
                </p>
            </Sec>

            <Foot name="ivhel-projects" section="1" />
        </>
    );
}

function ProjectPage({ project }) {
    const { content } = usePlay();
    const facts = projectFacts(project);

    const related = content.projects
        .filter((other) => other.id !== project.id)
        .map((other) => ({ other, shared: sharedTechs(project, other) }))
        .filter((entry) => entry.shared.length >= 2)
        .sort((a, b) => b.shared.length - a.shared.length)
        .slice(0, 4);

    let figure = 0;
    const figures = (images) =>
        images.map((src) => {
            figure += 1;
            return <Figure key={`${src}-${figure}`} src={src} n={figure} alt={`${project.name}, screenshot ${figure}`} caption={project.name} />;
        });

    return (
        <>
            <Head name={project.slug} section="1" title="Ivhel's Projects" />

            <Sec title="NAME">
                <h1 className="mp-h1">
                    {project.slug} - {lower(project.type)}
                </h1>
            </Sec>

            {facts.links.length > 0 && (
                <Sec title="SYNOPSIS">
                    <p>
                        <b>{project.slug}</b>{" "}
                        {facts.links.map((link) => (
                            <span key={link.kind} className="mp-opt">
                                [<b>--{link.kind}</b>{" "}
                                <a href={link.href} {...external}>
                                    {bare(link.href)}
                                </a>
                                ]{" "}
                            </span>
                        ))}
                    </p>
                </Sec>
            )}

            <Sec title="STATUS">
                <p>
                    <code className="mp-mode-inline">{MODE[facts.statusKey]}</code> {facts.statusLabel}.
                </p>
            </Sec>

            <Sec title="DESCRIPTION">
                <p>{facts.summary}</p>
                {facts.sections.length
                    ? facts.sections.map((section, index) => (
                          <div key={index} className="mp-part">
                              {section.texts.map((paragraph, at) => (
                                  <p key={at}>{paragraph}</p>
                              ))}
                              {figures(section.images)}
                          </div>
                      ))
                    : figures(facts.shots)}
            </Sec>

            {facts.techs.length > 0 && (
                <Sec title="TECHNOLOGIES">
                    <p>{facts.techs.join(", ")}.</p>
                </Sec>
            )}

            {facts.noteCount > 0 && (
                <Sec title="NOTES">
                    {Object.entries(NOTE_TITLES).map(
                        ([kind, title]) =>
                            facts.notes[kind].length > 0 && (
                                <div className="mp-sub" key={kind}>
                                    <h3>{title}</h3>
                                    {facts.notes[kind].map((note, index) => (
                                        <p key={index}>{note}</p>
                                    ))}
                                </div>
                            ),
                    )}
                </Sec>
            )}

            <Sec title="SEE ALSO">
                <p>
                    <Ref to="projects" name="ivhel-projects" section="1" />
                    {related.map(({ other }) => (
                        <span key={other.id}>
                            , <Ref to="projects" params={{ p: other.slug }} name={other.slug} section="1" />
                        </span>
                    ))}
                </p>
                {related.length > 0 && <p>Related pages share at least two technologies with this one.</p>}
            </Sec>

            <Foot name={project.slug} section="1" />
        </>
    );
}

function Projects() {
    const { content } = usePlay();
    const [params] = useSearchParams();
    const project = content.projects.find((item) => item.slug === params.get("p"));
    return project ? <ProjectPage project={project} /> : <Listing />;
}


/* ---------- certs(5) ---------- */

function Certificates() {
    const { content } = usePlay();

    return (
        <>
            <Head name="certs" section="5" title="File Formats" />

            <Sec title="NAME">
                <h1 className="mp-h1">certs - certificates held by ivhel</h1>
            </Sec>

            <Sec title="SYNOPSIS">
                <p>
                    <b>/etc/ssl/certs/ivhel/</b>
                    <u>*.pem</u>
                </p>
            </Sec>

            <Sec title="DESCRIPTION">
                <p>Each file below is a certificate ivhel has earned, with where to check it.</p>
            </Sec>

            <Sec title="FILES">
                {content.certificates.map((certificate, index) => (
                    <TP key={certificate.id} label={certFile(certificate)} tag={<b>{certFile(certificate)}</b>}>
                        <p>
                            {certificate.title}. Issued by {certificate.issuer}.
                        </p>
                        {certificate.verifyUrl && (
                            <p>
                                Verify:{" "}
                                <a href={certificate.verifyUrl} {...external}>
                                    {bare(certificate.verifyUrl).slice(0, 48)}
                                    {bare(certificate.verifyUrl).length > 48 && "…"}
                                </a>
                            </p>
                        )}
                        {certificate.src && (
                            <Figure src={certificate.src} n={index + 1} alt={`${certificate.title} certificate`} caption={certificate.title} width={900} />
                        )}
                    </TP>
                ))}
            </Sec>

            <Sec title="SEE ALSO">
                <p>
                    <Ref to="home" name="ivhel" section="1" />, <Ref to="about" name="ivhel" section="7" />
                </p>
            </Sec>

            <Foot name="certs" section="5" />
        </>
    );
}


/* ---------- ivhel(7) ---------- */

function About() {
    const { content } = usePlay();
    const { about, journey, strengths, awards, hobbies, photos } = content;

    return (
        <>
            <Head name="ivhel" section="7" title="Miscellaneous Information Manual" />

            <Sec title="NAME">
                <h1 className="mp-h1">ivhel - overview of the developer</h1>
            </Sec>

            <Sec title="DESCRIPTION">
                <p>
                    <b>{about.title}</b>
                </p>
                {about.description && <p>{about.description}</p>}
            </Sec>

            <History journey={journey} />

            <Sec title="STRENGTHS">
                {strengths.map((strength) => (
                    <TP key={strength.id} label={strength.title} tag={<b>{strength.title}</b>}>
                        {strength.description}
                    </TP>
                ))}
            </Sec>

            {awards.length > 0 && (
                <Sec title="AWARDS">
                    {awards.map((award) => (
                        <TP key={award.id} label={award.title} tag={<b>{award.title}</b>}>
                            <p>
                                <i>{award.category}.</i> {award.description}
                            </p>
                        </TP>
                    ))}
                </Sec>
            )}

            {hobbies.length > 0 && (
                <Sec title="HOBBIES">
                    {hobbies.map((hobby) => (
                        <TP key={hobby.id} tag="•">
                            <b>{hobby.title}.</b> {hobby.description}
                        </TP>
                    ))}
                </Sec>
            )}

            <Sec title="FILES">
                <TP label="~/portrait.webp" tag={<b>~/portrait.webp</b>}>
                    <Figure src={photos.portrait} n={1} alt="Portrait of Ivhel Nales" caption="The developer." width={800} />
                </TP>
                {photos.hobbies && (
                    <TP label="~/off-hours.jpg" tag={<b>~/off-hours.jpg</b>}>
                        <Figure src={photos.hobbies} n={2} alt="Ivhel Nales playing the ukulele" caption="Off the clock." width={800} />
                    </TP>
                )}
            </Sec>

            <Sec title="SEE ALSO">
                <p>
                    <Ref to="home" name="ivhel" section="1" />, <Ref to="contact" name="mail" section="1" />
                </p>
            </Sec>

            <Foot name="ivhel" section="7" />
        </>
    );
}


/* ---------- mail(1) ---------- */

function Contact() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-terminal");
    const email = content.contacts.find((link) => String(link.href).startsWith("mailto:"));
    const address = email?.value || "ivhel";

    // mail(1) ends a message with ^D
    const sendOnCtrlD = (event) => {
        if (event.ctrlKey && (event.key === "d" || event.key === "D")) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
        }
    };

    return (
        <>
            <Head name="mail" section="1" title="User Commands" />

            <Sec title="NAME">
                <h1 className="mp-h1">mail - send ivhel a message</h1>
            </Sec>

            <Sec title="SYNOPSIS">
                <p>
                    <b>mail</b> [<b>-s</b> <u>subject</u>] <u>{address}</u>
                </p>
            </Sec>

            <Sec title="DESCRIPTION">
                <p>Fill in the headers, write the body, then send it with the button or with Ctrl+D, the way mail(1) ends a message.</p>
            </Sec>

            <Sec title="COMPOSE">
                <form className="mp-mail" onSubmit={submit}>
                    <input {...trap} />
                    <div className="mp-hdr">
                        <span className="mp-hdr-k">To:</span>
                        <span>{address}</span>
                    </div>
                    <div className="mp-hdr">
                        <label className="mp-hdr-k" htmlFor="mp-name">From:</label>
                        <input id="mp-name" name="name" autoComplete="name" required maxLength={200} placeholder="your name" value={form.name} onChange={set("name")} />
                    </div>
                    <div className="mp-hdr">
                        <label className="mp-hdr-k" htmlFor="mp-email">Reply-To:</label>
                        <input id="mp-email" name="email" type="email" autoComplete="email" required maxLength={320} placeholder="you@example.com" value={form.email} onChange={set("email")} />
                    </div>
                    <div className="mp-hdr">
                        <label className="mp-hdr-k" htmlFor="mp-subject">Subject:</label>
                        <input id="mp-subject" name="subject" required maxLength={300} value={form.subject} onChange={set("subject")} />
                    </div>
                    <label className="sr" htmlFor="mp-message">Message</label>
                    <textarea
                        id="mp-message"
                        name="message"
                        required
                        maxLength={8000}
                        rows={8}
                        placeholder="Write here. Ctrl+D sends."
                        value={form.message}
                        onChange={set("message")}
                        onKeyDown={sendOnCtrlD}
                    />
                    <div className="mp-send">
                        <button type="submit" disabled={sending}>
                            {sending ? "Sending…" : "Send (^D)"}
                        </button>
                        <p role="status" aria-live="polite" className={status.type === "error" ? "is-error" : undefined}>
                            {status.text && (status.type === "error" ? `mail: ${status.text}` : status.text)}
                        </p>
                    </div>
                </form>
            </Sec>

            <Sec title="CHANNELS">
                {content.contacts.map((link) => (
                    <TP key={link.id} label={link.label} tag={<b>{link.label}</b>}>
                        <a href={link.href} {...(link.external === false || String(link.href).startsWith("mailto:") ? {} : external)}>
                            {link.value || bare(link.href)}
                        </a>
                    </TP>
                ))}
            </Sec>

            <Sec title="FILES">
                <TP label="~/resume.pdf" tag={<b>~/resume.pdf</b>}>
                    <a href={content.resumeHref} download>
                        Nales_Ivhel_Resume.pdf
                    </a>
                </TP>
                {content.photos.contact && (
                    <TP label="~/summit.jpg" tag={<b>~/summit.jpg</b>}>
                        <Figure src={content.photos.contact} n={1} alt="Ivhel Nales on a mountain summit" caption="Out of office." width={900} />
                    </TP>
                )}
            </Sec>

            <Sec title="SEE ALSO">
                <p>
                    <Ref to="home" name="ivhel" section="1" />
                </p>
            </Sec>

            <Foot name="mail" section="1" />
        </>
    );
}


/* ---------- the style ---------- */

const PAGES = { home: Home, projects: Projects, certificates: Certificates, about: About, contact: Contact };

const TITLES = { home: "ivhel(1)", projects: "ivhel-projects(1)", certificates: "certs(5)", about: "ivhel(7)", contact: "mail(1)" };

function ManPage({ page }) {
    const articleRef = useRef(null);
    const [params] = useSearchParams();
    const Page = PAGES[page] || Home;
    const open = page === "projects" ? params.get("p") : "";
    const title = open ? `${open}(1)` : TITLES[page] || TITLES.home;

    return (
        <div className="mp">
            <Tmux />
            <article className="mp-page" ref={articleRef} tabIndex={0} aria-label={`Manual page ${title}`}>
                <Page />
            </article>
            <Pager articleRef={articleRef} title={title} />
        </div>
    );
}

export default ManPage;
