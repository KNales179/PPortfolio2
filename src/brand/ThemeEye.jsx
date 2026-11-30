import { useState } from "react";

import { useResolvedTheme } from "./useResolvedTheme";
import { switchTheme } from "./themeSwitch";

// ============================================================
// THEME EYE (spec §9)
// ============================================================
//
// Open in light mode, closed in dark mode; it blinks when
// pressed. The site follows the device until the visitor
// chooses, then the choice persists (ThemeContext). The switch
// itself plays at the device's motion tier (themeSwitch.js).
// ============================================================

function ThemeEye({ className = "", withLabel = false }) {
    const { isDark, setTheme } = useResolvedTheme();
    const [blinking, setBlinking] = useState(false);
    const [said, setSaid] = useState("");

    const action = isDark ? "Switch to light" : "Switch to dark";

    const toggle = (event) => {
        setBlinking(true);
        window.setTimeout(() => setBlinking(false), 220);
        const next = switchTheme({ origin: event.currentTarget, apply: setTheme });
        if (next) setSaid(next === "dark" ? "Dark theme on." : "Light theme on.");
    };

    return (
        <>
            <button
                type="button"
                className={`${className} ib-eye-btn${blinking ? " is-blinking" : ""}`.trim()}
                onClick={toggle}
                aria-label={withLabel ? undefined : action}
            >
                <svg className="ico ib-eye-ico" viewBox="0 0 24 24" aria-hidden="true">
                    {isDark ? (
                        <g>
                            <path d="M3 11c3 4.5 15 4.5 18 0" />
                            <path d="M7 14.6 5.8 16.6M12 15.8v2.3M17 14.6l1.2 2" />
                        </g>
                    ) : (
                        <g>
                            <path d="M2.5 12c3-5.5 16-5.5 19 0-3 5.5-16 5.5-19 0z" />
                            <circle className="ib-eye-pupil" cx="12" cy="12" r="2.6" />
                        </g>
                    )}
                </svg>
                {withLabel && <span className="ib-fade" style={{ "--d": 7 }}>{action}</span>}
            </button>
            <span className="sr" aria-live="polite">{said}</span>
        </>
    );
}

export default ThemeEye;
