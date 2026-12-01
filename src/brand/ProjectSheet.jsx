import Sheet from "./Sheet";
import { ArrowIcon } from "./ProjectCover";
import { trackLink } from "../analytics/track";
import StatusDot from "./StatusDot";
import FadeImg from "./FadeImg";

// ============================================================
// PROJECT DEEP-DIVE (spec §11)
// ============================================================
//
// A quiet reading sheet: the name and the facts (status, stack,
// links), the summary, then each section's screenshots beside
// its text, then the notes as ruled lists. Screenshots open
// full size, so they're framed objects.
// ============================================================

const NOTE_TITLES = [
    ["learned", "What I learned"],
    ["challenges", "Challenges"],
    ["technical", "Technical notes"],
    ["reflection", "Reflection"],
];

const linksOf = (project) =>
    [
        ["Live site", project.liveLink],
        ["Try the demo", project.demoLink],
    ].filter(([, href]) => typeof href === "string" && href.trim());


function ProjectSheet({ project, projects = [], onClose, onOpen }) {
    const titleId = `ps-title-${project.id}`;
    const tech = (project.technologies || []).filter(Boolean);
    const links = linksOf(project);
    const sections = (project.descriptions || []).filter(
        (section) => section?.images?.length || section?.texts?.length
    );
    const notes = NOTE_TITLES
        .map(([key, title]) => [title, (project.notes?.[key] || []).filter(Boolean)])
        .filter(([, items]) => items.length);
    const index = projects.findIndex((item) => item.id === project.id);
    const next = projects.length > 1 ? projects[(index + 1) % projects.length] : null;
    const portrait = project.layout === "portrait";

    return (
        <Sheet labelledBy={titleId} onClose={onClose} className="ib-page ps">
            <div className="ib-wrap">
                <header className="ib-g12 ps-head">
                    <div className="ps-title">
                        <h2 id={titleId}>{project.name}</h2>
                        {project.type && <p className="ps-type">{project.type}</p>}
                    </div>
                    <ul className="ps-facts h-ruled">
                        <li>
                            <div className="h-row">
                                <span className="k">Status</span>
                                <span className="v"><StatusDot status={project.status} /></span>
                            </div>
                        </li>
                        {tech.length > 0 && (
                            <li>
                                <div className="h-row">
                                    <span className="k">Stack</span>
                                    <span className="v">{tech.join(", ")}</span>
                                </div>
                            </li>
                        )}
                        {links.length > 0 && (
                            <li>
                                <div className="h-row">
                                    <span className="k">Links</span>
                                    <span className="v ps-links">
                                        {links.map(([label, href]) => (
                                            <a
                                                key={label}
                                                className="ib-lnk"
                                                href={href}
                                                target="_blank"
                                                rel="noreferrer"
                                                onClick={() => trackLink(href, `${project.name} ${label}`)}
                                            >
                                                {label}
                                            </a>
                                        ))}
                                    </span>
                                </div>
                            </li>
                        )}
                    </ul>
                </header>

                {project.description && <p className="ps-lead">{project.description}</p>}

                {sections.map((section, i) => (
                    <section key={i} className={`ib-g12 ps-sec${portrait ? " is-portrait" : ""}`} aria-label={`${project.name}, part ${i + 1}`}>
                        <div className="ps-shots">
                            {(section.images || []).filter(Boolean).map((src, j) => (
                                <a key={j} className="ib-obj ps-shot" href={src} target="_blank" rel="noreferrer" data-tag="View">
                                    <FadeImg src={src} alt={`${project.name} screenshot ${i + 1}.${j + 1}`} />
                                </a>
                            ))}
                        </div>
                        <div className="ps-text">
                            {(section.texts || []).filter(Boolean).map((text, j) => (
                                <p key={j}>{text}</p>
                            ))}
                        </div>
                    </section>
                ))}

                {sections.length === 0 && notes.length === 0 && (
                    <p className="ps-soon">This one is still being built. The full write-up comes when it ships.</p>
                )}

                {notes.map(([title, items]) => (
                    <section key={title} className="ib-g12 h-split ps-notes" aria-label={title}>
                        <h3>{title}</h3>
                        <ul className="h-split-body h-ruled">
                            {items.map((item, j) => (
                                <li key={j}><p className="ps-note">{item}</p></li>
                            ))}
                        </ul>
                    </section>
                ))}

                {next && (
                    <div className="ps-next">
                        <button type="button" className="ib-btn" onClick={() => onOpen(next)}>
                            Next: {next.name}
                            <ArrowIcon />
                        </button>
                    </div>
                )}
            </div>
        </Sheet>
    );
}

export default ProjectSheet;
