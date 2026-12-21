import { useRef, useState } from "react";

import { usePortfolioContent } from "../content/usePortfolioContent";
import { useProjects } from "../content/useProjects";
import { PRESETS } from "../play/registry";
import { trackInteraction } from "../analytics/track";
import { getTier } from "../brand/tier";
import ProjectSheet from "../brand/ProjectSheet";

import { pickFeatured } from "../home/featured";
import { useHomeMotion } from "../home/useHomeMotion";
import HomeHero from "../home/HomeHero";
import HomeWork from "../home/HomeWork";
import HomeSkills from "../home/HomeSkills";
import HomeJourney from "../home/HomeJourney";
import HomeInsights from "../home/HomeInsights";
import HomePlay from "../home/HomePlay";
import ContactBand from "../brand/ContactBand";
import { STYLES_ENABLED } from "../features";

// ============================================================
// HOME (spec §6 "Homepage")
// ============================================================
//
// Hero (loud) → Selected work → Skills → Journey → In numbers
// → Play band (loud) → Contact band (loud) → Footer.
// All content comes from src/content/data/.
// ============================================================

const STYLE_NAMES = PRESETS.map((preset) => preset.name).sort((a, b) => a.localeCompare(b));


function Home() {
    const rootRef = useRef(null);
    const { content } = usePortfolioContent();
    const { projects } = useProjects();
    const [openProject, setOpenProject] = useState(null);

    const hero = content.text.hero || {};
    const sets = pickFeatured(projects, content.text.home?.featured);
    // The hero ribbon lists the stack (content.json → text.home.ribbon), so the
    // homepage does not repeat the project names shown just above and below.
    const ribbon = Array.isArray(content.text.home?.ribbon) && content.text.home.ribbon.length
        ? content.text.home.ribbon
        : (content.skills || []).flatMap((skill) => skill.items || []).slice(0, 12);

    useHomeMotion(rootRef);

    const open = (project) => {
        trackInteraction("PROJECT_OPENED", project.name);
        setOpenProject(project);
    };

    const jump = (id) => {
        document.getElementById(id)?.scrollIntoView({
            behavior: getTier() === "none" ? "auto" : "smooth",
            block: "start",
        });
    };

    return (
        <div className="ib-page ib-home" ref={rootRef}>
            <HomeHero hero={hero} collage={sets.collage} names={ribbon} onOpen={open} onJump={jump} />
            <HomeWork sets={sets} onOpen={open} />
            <HomeSkills skills={content.skills} />
            <HomeJourney journey={content.journey} />
            <HomeInsights />
            {STYLES_ENABLED && <HomePlay styleNames={STYLE_NAMES} />}
            <ContactBand />

            {openProject && (
                <ProjectSheet
                    key={openProject.id}
                    project={openProject}
                    projects={[sets.feature, sets.side, ...sets.row, ...sets.also].filter(Boolean)}
                    onClose={() => setOpenProject(null)}
                    onOpen={open}
                />
            )}
        </div>
    );
}

export default Home;
