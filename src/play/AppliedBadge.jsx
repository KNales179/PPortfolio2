import { Link } from "react-router-dom";

import { usePreset } from "./PresetContext";
import "@fontsource-variable/onest/index.css";
import "./appliedBadge.css";

// ============================================================
// APPLIED BADGE: the way home, in every style
// ============================================================
//
// While a visitor has a Play style on the whole site, this
// small I-Bell badge stays in the corner: which style it is,
// its own light / dark (the eye: open for light, closed for
// dark, as on the main site), a way to pick another, and Reset.
// ============================================================

const Eye = ({ open }) => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        {open ? (
            <>
                <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
            </>
        ) : (
            <path d="M2 11s3.6 5 10 5 10-5 10-5M6 15l-1.6 2.4M18 15l1.6 2.4M12 16.5v2.7" />
        )}
    </svg>
);


function AppliedBadge() {
    const { livePreset, storedMode, setMode, reset } = usePreset();

    if (!livePreset) {
        return null;
    }

    const dark = (storedMode || livePreset.defaultMode || "light") === "dark";
    const toggleMode = () => setMode(dark ? "light" : "dark");

    return (
        <aside className="ib-applied" aria-label="Play style" style={{ "--lift": `${livePreset.badgeLift || 0}px` }}>
            <Link to="/styles" className="ib-applied-name" title="Pick another style">
                <span className="ib-applied-dot" aria-hidden="true" />
                {livePreset.name}
            </Link>
            <button
                type="button"
                className="ib-applied-eye"
                onClick={toggleMode}
                aria-label={dark ? "Switch this style to light" : "Switch this style to dark"}
                title={dark ? "Light" : "Dark"}
            >
                <Eye open={!dark} />
            </button>
            <button type="button" className="ib-applied-reset" onClick={reset}>
                Reset
            </button>
        </aside>
    );
}

export default AppliedBadge;
