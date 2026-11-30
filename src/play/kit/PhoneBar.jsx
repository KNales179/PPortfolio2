import PageLink from "./PageLink";
import { PAGES } from "./pages";

// ============================================================
// PHONE BAR: the five pages, fixed to the bottom under 640 px
// ============================================================
//
// Every style keeps it (spec §10), dressed in that style's own
// tokens; a style can restyle `.pw-phonebar` in its own CSS.
// ============================================================

function PhoneBar() {
    return (
        <nav className="pw-phonebar" aria-label="Pages">
            {PAGES.map((page) => (
                <PageLink key={page.id} to={page.id}>
                    {page.short || page.label}
                </PageLink>
            ))}
        </nav>
    );
}

export default PhoneBar;
