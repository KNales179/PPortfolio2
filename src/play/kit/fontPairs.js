// ============================================================
// PLAY KIT: font pairs a visitor can put on any style
// ============================================================
//
// Every face here is an installed @fontsource package. A pair
// loads only when it is shown (the Customise panel) or worn (a
// style whose stored tokens name it), never up front.
// ============================================================

export const FONT_PAIRS = [
    { label: "The style's own", head: null, body: null },
    {
        label: "Unbounded · Onest",
        head: '"Unbounded Variable", system-ui, sans-serif',
        body: '"Onest Variable", system-ui, sans-serif',
        load: () => Promise.all([import("@fontsource-variable/unbounded"), import("@fontsource-variable/onest")]),
    },
    {
        label: "Schibsted · Inter Tight",
        head: '"Schibsted Grotesk Variable", system-ui, sans-serif',
        body: '"Inter Tight Variable", system-ui, sans-serif',
        load: () => Promise.all([import("@fontsource-variable/schibsted-grotesk/index.css"), import("@fontsource-variable/inter-tight/index.css")]),
    },
    {
        label: "Bodoni · Newsreader",
        head: '"Bodoni Moda Variable", Georgia, serif',
        body: '"Newsreader Variable", Georgia, serif',
        load: () => Promise.all([import("@fontsource-variable/bodoni-moda/standard.css"), import("@fontsource-variable/newsreader/standard.css")]),
    },
    {
        label: "Martian · Space Mono",
        head: '"Martian Mono", ui-monospace, monospace',
        body: '"Space Mono", ui-monospace, monospace',
        load: () => Promise.all([import("@fontsource/martian-mono/400.css"), import("@fontsource/space-mono/400.css"), import("@fontsource/space-mono/700.css")]),
    },
    {
        label: "Baloo · Nunito",
        head: '"Baloo 2 Variable", system-ui, sans-serif',
        body: '"Nunito Variable", system-ui, sans-serif',
        load: () => Promise.all([import("@fontsource-variable/baloo-2"), import("@fontsource-variable/nunito")]),
    },
    {
        label: "Alfa Slab · Caslon",
        head: '"Alfa Slab One", Georgia, serif',
        body: '"Libre Caslon Text", Georgia, serif',
        load: () => Promise.all([import("@fontsource/alfa-slab-one/400.css"), import("@fontsource/libre-caslon-text/400.css"), import("@fontsource/libre-caslon-text/700.css")]),
    },
];

// the pair a stored head font belongs to (none for a style's own fonts)
export const pairFor = (head) => (head ? FONT_PAIRS.find((pair) => pair.head === head) : undefined);

export const loadPair = (head) => pairFor(head)?.load?.();

export const loadAllPairs = () => Promise.all(FONT_PAIRS.map((pair) => pair.load?.()));
