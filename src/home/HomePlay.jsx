import { Link } from "react-router-dom";

import { ArrowIcon } from "../brand/ProjectCover";

// ============================================================
// PLAY BAND (loud, ink): a giant "Play", a round sticker, one
// line and a way in, over a tilted strip of the style names
// ============================================================

function HomePlay({ styleNames }) {
    const count = styleNames.length;
    const first = styleNames[0];
    const last = styleNames[count - 1];

    return (
        <section className="h-band h-play" aria-labelledby="play-title">
            <div className="ib-wrap">
                <p className="h-giant" aria-hidden="true">Styles</p>
                <h2 className="sr" id="play-title">Styles</h2>
                <span className="h-count" aria-hidden="true">
                    <span><b>{count}</b>presets</span>
                </span>
                <div className="ib-g12 h-play-g">
                    <p>
                        {count} ways to see this site, from {first} to {last}. Pick one and the
                        whole portfolio changes its clothes.
                    </p>
                    <Link className="ib-btn" to="/styles">
                        Browse the styles
                        <ArrowIcon />
                    </Link>
                </div>
            </div>

            <div className="h-presets" aria-hidden="true">
                <span className="h-strip-in" data-dir="1">
                    {[...styleNames, ...styleNames].map((name, i) => (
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

export default HomePlay;
