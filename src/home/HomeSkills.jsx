// ============================================================
// SKILLS (quiet): ruled rows, not chips
// ============================================================

const itemName = (item) => (typeof item === "string" ? item : item?.name || "");


function HomeSkills({ skills }) {
    if (!skills.length) {
        return null;
    }

    return (
        <section className="h-sec" aria-labelledby="skills-title">
            <div className="ib-wrap">
                <div className="ib-g12 h-split">
                    <h2 className="h-title" id="skills-title">Skills</h2>
                    <div className="h-split-body">
                        <ul className="h-ruled">
                            {skills.map((group) => (
                                <li key={group.id}>
                                    <div className="h-row">
                                        <span className="k">{group.name}</span>
                                        <span className="v">
                                            {(group.items || []).map(itemName).filter(Boolean).join(", ")}
                                        </span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default HomeSkills;
