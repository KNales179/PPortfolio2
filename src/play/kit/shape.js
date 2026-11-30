// ============================================================
// PLAY KIT: the shape of a picture
// ============================================================
//
// Screens come in two very different shapes: tall phone captures
// and wide dashboards. Styles show a tall one whole instead of
// cropping it, and the Gallery hangs every work at the same
// visual area, so a wide work is never dwarfed by a tall one.
// ============================================================

export const shapeOf = (width, height) => {
    if (!width || !height) return null;
    const ratio = width / height;
    if (ratio > 1.15) return "wide";
    if (ratio < 0.85) return "tall";
    return "square";
};

// width (px) of a frame with this ratio, so every work covers the same area
export const hangWidth = (ratio, area = 110000) => Math.round(Math.min(560, Math.max(200, Math.sqrt(area * ratio))));
