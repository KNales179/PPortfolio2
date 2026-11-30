// ============================================================
// WHICH INTRO PLAYS (the four bell intros, in turn)
// ============================================================
//
// Full motion plays the four intros one after another across
// visits, the next one remembered on the device. Light motion
// always gets Draw, the cheapest. Reduced motion, or a visit
// that has already seen an intro, gets none.
//
//   construct  the bell is cut from its compass geometry
//   compile    the bell is written in code, then run
//   ring       the bell glitches in through a bad signal and rings
//   draw       the outline draws itself, then fills
// ============================================================

export const INTRO_VARIANTS = ["construct", "compile", "ring", "draw"];


// next: the stored position of the rotation (a string, or nothing).
// Returns the variant to play (or null) and the position to store.
export const pickIntroVariant = ({ tier, seen, next }) => {
    if (tier === "none" || seen) return { variant: null, next };
    if (tier === "light") return { variant: "draw", next };

    const count = INTRO_VARIANTS.length;
    const index = Number.parseInt(next, 10);
    const at = Number.isFinite(index) ? ((index % count) + count) % count : 0;
    return { variant: INTRO_VARIANTS[at], next: String((at + 1) % count) };
};
