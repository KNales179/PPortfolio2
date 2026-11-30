import { Link } from "react-router-dom";

import { usePlay } from "./playContext";
import { pathFor, previewHref } from "./pages";

// ============================================================
// PAGE LINK: a nav link that always reaches a real page
// ============================================================
//
// Applied to the site, it goes to the real route. Inside the
// /play preview it stays in /play, on the same style. The page
// you're on gets aria-current, so every style can mark it.
// ============================================================

function PageLink({ to, children, ...rest }) {
    const { styleId, page, inPreview } = usePlay();
    const href = inPreview ? previewHref(styleId, to) : pathFor(to);

    return (
        <Link to={href} aria-current={to === page ? "page" : undefined} {...rest}>
            {children}
        </Link>
    );
}

export default PageLink;
