import { Suspense, useCallback, useEffect, useMemo } from "react";

import { getPreset } from "./registry";
import { usePreset } from "./PresetContext";
import { usePlayContent } from "./content/usePlayContent";
import { PlayContext } from "./kit/playContext";
import { useTierValue } from "./kit/hooks";
import { loadPair } from "./kit/fontPairs";
import PhoneBar from "./kit/PhoneBar";
import { startTierProbe } from "../brand/tier.js";
import "./kit/kit.css";

// ============================================================
// STYLE VIEW: one page of the portfolio, through one style
// ============================================================
//
// Used by the /play preview (inPreview) and by every public
// route once a visitor applies a style. It loads the style's
// own chunk, sets its tokens (its defaults for the current
// mode, then the visitor's tweaks on top) on the root, and hands
// the style everything it needs through PlayContext.
// ============================================================

// The visitor's light / dark choice, or this style's own default.
const useStyleMode = (defaultMode) => {
    const { storedMode, setMode } = usePreset();
    const mode = storedMode || defaultMode || "light";
    const toggleMode = useCallback(() => setMode(mode === "dark" ? "light" : "dark"), [mode, setMode]);
    return { mode, toggleMode, setMode };
};


function StyleView({ styleId, page, inPreview = false, children }) {
    const style = getPreset(styleId);
    const { overridesFor } = usePreset();
    const content = usePlayContent();
    const tier = useTierValue();
    const World = style.Component;

    const { mode, toggleMode, setMode } = useStyleMode(style.defaultMode);

    const overrides = overridesFor(style.id);
    const tokens = useMemo(
        () => (mode === "dark" ? { ...style.theme, ...style.themeDark, ...overrides } : { ...style.theme, ...overrides }),
        [style, mode, overrides],
    );

    // a font pair the visitor chose for this style loads when worn
    const pairHead = overrides["--play-font-head"];
    useEffect(() => {
        loadPair(pairHead);
    }, [pairHead]);

    useEffect(() => {
        startTierProbe();
    }, []);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [style.id, page]);

    const value = useMemo(
        () => ({ styleId: style.id, page, mode, toggleMode, setMode, inPreview, content, tier }),
        [style.id, page, mode, toggleMode, setMode, inPreview, content, tier],
    );

    return (
        <div className={`pw pw-${style.id}`} data-mode={mode} data-tier={tier} style={tokens}>
            <PlayContext.Provider value={value}>
                <Suspense fallback={<div className="pw-loading" aria-busy="true" />}>
                    <World page={page} />
                </Suspense>
                <PhoneBar />
                {children}
            </PlayContext.Provider>
        </div>
    );
}

export default StyleView;
