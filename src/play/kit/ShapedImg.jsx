import { useState } from "react";

import { shapeOf } from "./shape";

// An <img> that marks its own shape once it loads (data-shape =
// wide | tall | square) and hands its ratio to CSS as --ratio, so a
// style can fit it properly or hang mixed shapes at an equal area.
function ShapedImg({ onLoad, style, ...props }) {
    const [ratio, setRatio] = useState(null);
    return (
        <img
            {...props}
            style={ratio ? { ...style, "--ratio": ratio } : style}
            data-shape={ratio ? shapeOf(ratio, 1) : undefined}
            onLoad={(event) => {
                const { naturalWidth, naturalHeight } = event.currentTarget;
                if (naturalWidth && naturalHeight) setRatio(naturalWidth / naturalHeight);
                onLoad?.(event);
            }}
        />
    );
}

export default ShapedImg;
