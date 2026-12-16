import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useState,
} from "react";

import {
    PRESETS,
    DEFAULT_PRESET_ID,
    getPreset,
} from "./registry";
import { switchMode } from "./modeTransition";
import { STYLES_ENABLED } from "../features";


// ============================================================
// PRESET CONTEXT
// ============================================================
//
// State persisted to localStorage (no account):
//
//   presetId   — the preset selected in the /play picker.
//   applied    — whether that preset is live on the public site.
//   mode       — light / dark.
//   overrides  — per-preset visitor customisation (accent, type,
//                density …) as a map of --play-* tokens. Shape in
//                storage: { [presetId]: { "--play-accent": "#…" } }
//                so tweaks to one preset never leak into another.
//
//   apply()          — make the selected preset live sitewide.
//   reset()          — back to the default site (keeps overrides).
//   setOverride()    — set / clear one token for the current preset.
//   resetOverrides() — clear the current preset's customisation.
// ============================================================

const PRESET_KEY = "play_preset";
const MODE_KEY = "play_mode";
const APPLIED_KEY = "play_applied";
const OVERRIDES_KEY = "play_overrides";

const EMPTY = {};

const read = (key) => {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
};

const write = (key, value) => {
    try {
        localStorage.setItem(key, value);
    } catch {
        // storage disabled — preference just won't persist
    }
};

const readOverrides = () => {
    try {
        const parsed = JSON.parse(
            localStorage.getItem(OVERRIDES_KEY) || "{}"
        );
        return parsed && typeof parsed === "object"
            ? parsed
            : {};
    } catch {
        return {};
    }
};


const PresetContext = createContext(null);


export const PresetProvider = ({ children }) => {
    const [presetId, setPresetId] = useState(
        () => read(PRESET_KEY) || DEFAULT_PRESET_ID
    );
    // The visitor's own light / dark choice, or null until they
    // make one. Until then each style opens in its own default.
    const [storedMode, setStoredMode] = useState(() => {
        const stored = read(MODE_KEY);
        return stored === "dark" || stored === "light" ? stored : null;
    });
    const [applied, setApplied] = useState(
        () => read(APPLIED_KEY) === "1"
    );
    const [allOverrides, setAllOverrides] =
        useState(readOverrides);

    // The style being previewed on /play, if any. The customise
    // panel and the overrides helpers work on it; the applied
    // style (presetId) only changes when the visitor applies.
    const [previewId, setPreviewId] = useState(null);

    const chosen = getPreset(presetId);
    const preset = previewId ? getPreset(previewId) : chosen;
    const activeId = preset.id;

    // the mode the focused style is actually showing
    const mode = storedMode || preset.defaultMode || "light";

    const overrides = allOverrides[activeId] || EMPTY;

    const setPreset = useCallback((id) => {
        setPresetId(id);
        write(PRESET_KEY, id);
    }, []);

    // every light/dark change plays the style's own transition
    // (play/modeTransition.js); `instant` skips it (a share link on load)
    const chooseMode = useCallback((next, { instant = false } = {}) => {
        if (next !== "light" && next !== "dark") {
            return;
        }
        const commit = () => {
            setStoredMode(next);
            write(MODE_KEY, next);
        };
        if (instant) {
            commit();
        } else {
            switchMode(next, commit);
        }
    }, []);

    const toggleMode = useCallback(
        () => chooseMode(mode === "dark" ? "light" : "dark"),
        [mode, chooseMode]
    );

    const apply = useCallback(() => {
        setApplied(true);
        write(APPLIED_KEY, "1");
    }, []);

    const reset = useCallback(() => {
        setApplied(false);
        write(APPLIED_KEY, "0");
    }, []);

    // Merge a map of token → value for the current preset.
    // A null / undefined / "" value removes that token.
    const setOverrides = useCallback(
        (patch) => {
            setAllOverrides((current) => {
                const forPreset = {
                    ...(current[activeId] || {}),
                };
                for (const [token, value] of Object.entries(
                    patch
                )) {
                    if (
                        value === null ||
                        value === undefined ||
                        value === ""
                    ) {
                        delete forPreset[token];
                    } else {
                        forPreset[token] = value;
                    }
                }

                const next = { ...current };
                if (Object.keys(forPreset).length === 0) {
                    delete next[activeId];
                } else {
                    next[activeId] = forPreset;
                }
                write(
                    OVERRIDES_KEY,
                    JSON.stringify(next)
                );
                return next;
            });
        },
        [activeId]
    );

    const setOverride = useCallback(
        (token, value) => setOverrides({ [token]: value }),
        [setOverrides]
    );

    const resetOverrides = useCallback(() => {
        setAllOverrides((current) => {
            if (!current[activeId]) {
                return current;
            }
            const next = { ...current };
            delete next[activeId];
            write(OVERRIDES_KEY, JSON.stringify(next));
            return next;
        });
    }, [activeId]);

    // A share link installs someone else's tweaks for one style.
    const replaceOverridesFor = useCallback((id, tokens) => {
        setAllOverrides((current) => {
            const next = { ...current };
            if (tokens && Object.keys(tokens).length) {
                next[id] = { ...tokens };
            } else {
                delete next[id];
            }
            write(OVERRIDES_KEY, JSON.stringify(next));
            return next;
        });
    }, []);

    const overridesFor = useCallback(
        (id) => allOverrides[id] || EMPTY,
        [allOverrides]
    );

    const value = useMemo(
        () => ({
            preset,
            presetId: chosen.id,
            presets: PRESETS,
            setPreset,
            focusStyle: setPreviewId,

            mode,
            storedMode,
            toggleMode,
            setMode: chooseMode,

            applied,
            apply,
            reset,
            // The preset that is actually live on the main site,
            // or null when the default site is showing.
            livePreset: applied && STYLES_ENABLED ? chosen : null,

            overrides,
            setOverride,
            setOverrides,
            resetOverrides,
            hasOverrides:
                Object.keys(overrides).length > 0,
            overridesFor,
            replaceOverridesFor,
        }),
        [
            preset,
            chosen,
            setPreset,
            mode,
            storedMode,
            toggleMode,
            chooseMode,
            applied,
            apply,
            reset,
            overrides,
            setOverride,
            setOverrides,
            resetOverrides,
            overridesFor,
            replaceOverridesFor,
        ]
    );

    return (
        <PresetContext.Provider value={value}>
            {children}
        </PresetContext.Provider>
    );
};


// eslint-disable-next-line react-refresh/only-export-components
export const usePreset = () => {
    const context = useContext(PresetContext);

    if (!context) {
        throw new Error(
            "usePreset must be used inside a PresetProvider"
        );
    }

    return context;
};
