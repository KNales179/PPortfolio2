// Where the cursor tag goes: just below and right of the pointer, so it
// never covers what you point at; near an edge it flips to the other side.
const GAP_X = 22;
const GAP_Y = 22;
const MARGIN = 8;

export const placeTag = (x, y, tag, screen) => ({
    x: x + GAP_X + tag.width > screen.width - MARGIN ? x - GAP_X - tag.width : x + GAP_X,
    y: y + GAP_Y + tag.height > screen.height - MARGIN ? y - GAP_Y - tag.height : y + GAP_Y,
});
