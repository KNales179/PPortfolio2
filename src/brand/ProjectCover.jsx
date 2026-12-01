import FadeImg from "./FadeImg";
import StatusDot from "./StatusDot";
import { STATUS_LABEL, statusKey } from "./projectStatus";

// ============================================================
// PROJECT COVER: a framed object you can open (spec §6.1)
// ============================================================
//
// A tinted typographic cover until a project has a `cover`
// image in projects.json; the caption sits on the page below.
// Tones: "" violet, "b" bronze, "i" ink.
// ============================================================

export const ArrowIcon = () => (
    <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
);

const unbreakable = (text) => String(text || "").replace(/-/g, "‑");


function ProjectCover({ project, tone = "", className = "", speed, strike = false, caption = true, detail = "", onOpen }) {
    if (!project) {
        return null;
    }

    const classes = ["ib-obj", className, strike && "ib-strike"].filter(Boolean).join(" ");

    return (
        <button
            type="button"
            className={classes}
            data-speed={speed}
            data-tag="Open"
            onClick={() => onOpen(project)}
        >
            <span className={`ib-cover ${tone}`.trim()}>
                {/* the tag is for the eye; the caption says the status after the name */}
                {caption && <StatusDot status={project.status} className="ib-cover-status" aria-hidden="true" />}
                {project.cover ? (
                    <FadeImg src={project.cover} />
                ) : (
                    <span className="t" aria-hidden={caption ? true : undefined}>
                        {unbreakable(project.name)}
                    </span>
                )}
            </span>
            {caption && (
                <span className="ib-cap">
                    <b>{project.name}</b>
                    {project.type && <span>{project.type}</span>}
                    {detail && <span className="ib-cap-detail">{detail}</span>}
                    <span className="sr">{STATUS_LABEL[statusKey(project.status)]}</span>
                </span>
            )}
        </button>
    );
}

export default ProjectCover;
