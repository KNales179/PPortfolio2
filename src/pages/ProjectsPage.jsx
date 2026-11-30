import { useState } from "react";

import { useProjects } from "../content/useProjects";
import { trackInteraction } from "../analytics/track";
import PageHead from "../brand/PageHead";
import ProjectCover from "../brand/ProjectCover";
import StatusDot from "../brand/StatusDot";
import ProjectSheet from "../brand/ProjectSheet";
import { STATUS_LABEL } from "../brand/projectStatus";

// ============================================================
// PROJECTS (spec §11)
// ============================================================
//
// Finished work as framed covers with captions, set in an
// asymmetric two-up rhythm beside a hanging group title.
// Work in progress and plans as ruled lists. Everything opens
// into the deep-dive.
// ============================================================

const ORDER = ["complete", "incomplete", "planned"];
const TONES = ["", "b", "i"];

const statusOf = (project) => (ORDER.includes(project.status) ? project.status : "complete");


function ProjectsPage() {
    const { projects } = useProjects();
    const [openProject, setOpenProject] = useState(null);

    const groups = ORDER
        .map((status) => ({
            status,
            title: STATUS_LABEL[status],
            items: projects.filter((project) => statusOf(project) === status),
        }))
        .filter((group) => group.items.length);

    const ordered = groups.flatMap((group) => group.items);

    const open = (project) => {
        trackInteraction("PROJECT_OPENED", project.name);
        setOpenProject(project);
    };

    return (
        <div className="ib-page">
            <PageHead
                title="Projects"
                note="Mobile apps, web platforms and the systems behind them. Every project opens into its own deep-dive."
            >
                <ul className="pg-count">
                    {groups.map((group) => (
                        <li key={group.status}>
                            <StatusDot status={group.status} withLabel={false} />
                            <span className="h-num">{group.items.length}</span> {group.title.toLowerCase()}
                        </li>
                    ))}
                </ul>
            </PageHead>

            {groups.map((group) => (
                <section key={group.status} className="h-sec" aria-labelledby={`pj-${group.status}`}>
                    <div className="ib-wrap">
                        <div className="ib-g12 h-split">
                            <h2 className="h-title pj-title" id={`pj-${group.status}`}>{group.title}</h2>

                            {group.status === "complete" ? (
                                <div className="h-split-body pj-grid">
                                    {group.items.map((project, i) => (
                                        <ProjectCover
                                            key={project.id}
                                            project={project}
                                            tone={TONES[i % TONES.length]}
                                            detail={(project.technologies || []).slice(0, 4).join(", ")}
                                            onOpen={open}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="h-split-body">
                                    <ul className="h-ruled">
                                        {group.items.map((project) => (
                                            <li key={project.id}>
                                                <button type="button" className="h-row has-status" onClick={() => open(project)}>
                                                    <span className="k">{project.name}</span>
                                                    <span className="v">{project.type}</span>
                                                    <StatusDot status={project.status} className="h-row-status" />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            ))}

            {openProject && (
                <ProjectSheet
                    key={openProject.id}
                    project={openProject}
                    projects={ordered}
                    onClose={() => setOpenProject(null)}
                    onOpen={open}
                />
            )}
        </div>
    );
}

export default ProjectsPage;
