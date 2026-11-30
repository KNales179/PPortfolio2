import ProjectCover from "../brand/ProjectCover";
import StatusDot from "../brand/StatusDot";

// ============================================================
// SELECTED WORK (quiet): a wide cover, a tall one offset lower,
// a row of three, then a ruled "Also built" list
// ============================================================

const ROW = [
    { className: "w-a", tone: "i" },
    { className: "w-b", tone: "" },
    { className: "w-c", tone: "b" },
];


function HomeWork({ sets, onOpen }) {
    return (
        <section className="h-sec" id="work" aria-labelledby="work-title">
            <div className="ib-wrap">
                <div className="ib-g12 h-head">
                    <h2 className="h-title" id="work-title">Selected work</h2>
                    <p>Mobile apps, web platforms and the systems behind them. Every project opens into its own deep-dive.</p>
                </div>

                <div className="ib-g12 h-works">
                    <ProjectCover project={sets.feature} className="w-feat" onOpen={onOpen} />
                    <ProjectCover project={sets.side} tone="b" className="w-side" onOpen={onOpen} />
                    {sets.row.map((project, i) => (
                        <ProjectCover
                            key={project.id}
                            project={project}
                            tone={ROW[i].tone}
                            className={ROW[i].className}
                            onOpen={onOpen}
                        />
                    ))}

                    {sets.also.length > 0 && (
                        <div className="h-also">
                            <h3>Also built</h3>
                            <ul className="h-ruled">
                                {sets.also.map((project) => (
                                    <li key={project.id}>
                                        <button type="button" className="h-row has-status" onClick={() => onOpen(project)}>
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
    );
}

export default HomeWork;
