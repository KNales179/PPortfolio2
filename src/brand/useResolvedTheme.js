import { useSyncExternalStore } from "react";

import { useTheme } from "../context/ThemeContext";

// ============================================================
// useResolvedTheme
// ============================================================
//
// ThemeContext stores "light", "dark" or "system". This answers
// the question the page actually asks: is it dark right now?
// ============================================================

const DARK_QUERY = "(prefers-color-scheme: dark)";

const subscribeToScheme = (onChange) => {
    const query = window.matchMedia(DARK_QUERY);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
};

const deviceIsDark = () => window.matchMedia(DARK_QUERY).matches;


export const useResolvedTheme = () => {
    const { theme, setTheme } = useTheme();
    const systemDark = useSyncExternalStore(subscribeToScheme, deviceIsDark, () => false);
    const isDark = theme === "dark" || (theme === "system" && systemDark);
    return { isDark, setTheme };
};
