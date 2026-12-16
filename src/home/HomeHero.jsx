import { Link } from "react-router-dom";

import ProjectCover, { ArrowIcon } from "../brand/ProjectCover";
import { STYLES_ENABLED } from "../features";

// ============================================================
// HERO (loud): Swiss grid + collage, the giant outlined IVHEL
// ============================================================

const COLUMNS = Array.from({ length: 12 }, (_, i) => <i key={i} />);


function HomeHero({ hero, collage, names, onOpen, onJump }) {
    const [first = "Ivhel", ...rest] = String(hero.name || "Ivhel Nales").split(" ");
    const last = rest.join(" ") || "Nales";

    return (
        <section className="h-hero" data-hero aria-labelledby="hero-title">
            <span className="h-ghost" aria-hidden="true" data-speed="0.18">
                {first.toUpperCase()}
            </span>

            <div className="ib-wrap">
                <div className="ib-g12 h-hero-g">
                    <div className="h-cols" aria-hidden="true">{COLUMNS}</div>
                    <div className="h-cols hot" aria-hidden="true">{COLUMNS}</div>

                    <div className="h-hero-text">
                        <h1 id="hero-title" className="ib-rise">
                            {first}
                            <br />
                            {last}
                        </h1>
                        {hero.role && <p className="h-role ib-rise">{hero.role}</p>}
                        {hero.description && <p className="h-intro ib-rise">{hero.description}</p>}
                        <div className="h-acts ib-rise">
                            <button type="button" className="ib-btn" onClick={() => onJump("work")}>
                                See the work
                                <ArrowIcon />
                            </button>
                            <button type="button" className="ib-lnk" onClick={() => onJump("contact")}>
                                Say hi
                            </button>
                        </div>
                    </div>

                    <div className="h-collage">
                        <ProjectCover project={collage[0]} className="c1" speed="-0.06" strike caption={false} onOpen={onOpen} />
                        <ProjectCover project={collage[1]} tone="b" className="c2" speed="0.05" strike caption={false} onOpen={onOpen} />
                        <ProjectCover project={collage[2]} tone="i" className="c3" speed="-0.11" strike caption={false} onOpen={onOpen} />
                        {STYLES_ENABLED && <Link className="h-sticker ib-strike" to="/styles">Styles</Link>}
                    </div>
                </div>
            </div>

            <div className="h-strip" aria-hidden="true">
                <span className="h-strip-in" data-dir="-1">
                    {[...names, ...names].map((name, i) => (
                        <span key={i}>
                            <span>{name}</span>
                            <i />
                        </span>
                    ))}
                </span>
            </div>
        </section>
    );
}

export default HomeHero;
