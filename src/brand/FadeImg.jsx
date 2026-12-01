import { useCallback, useState } from "react";

import imageSizes from "../content/data/imageSizes.json" with { type: "json" };
import { imageSize } from "../content/localContent.js";

// ============================================================
// FADE IMAGE
// ============================================================
//
// An <img> that holds its shape before it loads (its width and
// height come from content/data/imageSizes.json), shows a faint
// tint meanwhile, and fades in once it is ready. An image that is
// already cached counts as loaded at once, so it never sits
// invisible. eager: load it now (for images near the top of the
// page); otherwise it waits until it is close to the screen.
// ============================================================

function FadeImg({ src, alt = "", eager = false, className = "", ...rest }) {
    const [ready, setReady] = useState(false);
    const done = useCallback(() => setReady(true), []);
    const watch = useCallback((img) => {
        if (img?.complete) setReady(true);
    }, []);

    return (
        <img
            ref={watch}
            src={src}
            alt={alt}
            {...imageSize(src, imageSizes)}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : undefined}
            decoding="async"
            onLoad={done}
            onError={done}
            className={`ib-fade-img${ready ? " is-ready" : ""} ${className}`.trim()}
            {...rest}
        />
    );
}

export default FadeImg;
