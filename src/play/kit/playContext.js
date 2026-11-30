import { createContext, useCallback, useContext } from "react";

import { pathFor, previewHref } from "./pages";

// ============================================================
// PLAY KIT: what a style can read while it renders
// ============================================================
//
//   styleId    the style being shown
//   page       home | projects | certificates | about | contact
//   mode       light | dark
//   toggleMode flips the style's own light and dark
//   inPreview  true inside /play, false once applied to the site
//   content    usePlayContent(): every piece of portfolio content
//   tier       none | light | full (spec §8 motion tiers)
// ============================================================

export const PlayContext = createContext(null);

export const usePlay = () => {
    const value = useContext(PlayContext);
    if (!value) {
        throw new Error("usePlay must be used inside a StyleView");
    }
    return value;
};

// A href for any page plus extra query params (for example
// { p: "fico" } to open a project), right for preview or applied.
export const usePageHref = () => {
    const { styleId, inPreview } = usePlay();
    return useCallback(
        (page, params = {}) => {
            if (inPreview) {
                return previewHref(styleId, page, params);
            }
            const query = new URLSearchParams(
                Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ""),
            ).toString();
            return query ? `${pathFor(page)}?${query}` : pathFor(page);
        },
        [styleId, inPreview],
    );
};
