import { Link } from "react-router-dom";

import { usePortfolioContent } from "../content/usePortfolioContent";
import { trackLink } from "../analytics/track";
import RollText from "./RollText";
import { STYLES_ENABLED } from "../features";

// ============================================================
// FOOTER (quiet), on every public page
// ============================================================

const PAGES = [
    { to: "/projects", label: "Projects" },
    { to: "/certificates", label: "Certificates" },
    { to: "/about", label: "About" },
    { to: "/styles", label: "Styles" },
    { to: "/contact", label: "Contact" },
].filter((page) => STYLES_ENABLED || page.to !== "/styles");


function SiteFooter() {
    const { content } = usePortfolioContent();
    const name = content.text.hero?.name || "Ivhel Nales";

    return (
        <div className="ib-page">
        <footer className="h-foot">
            <div className="ib-wrap">
                <div className="ib-g12 h-foot-g">
                    <p className="ib-word">{name}</p>
                    <nav aria-label="Footer">
                        {PAGES.map((page) => (
                            <Link key={page.to} to={page.to}><RollText>{page.label}</RollText></Link>
                        ))}
                    </nav>
                    <div className="h-social">
                        {content.contactLinks.map((link) => (
                            <a
                                key={link.id}
                                href={link.href}
                                target={link.external ? "_blank" : undefined}
                                rel={link.external ? "noreferrer" : undefined}
                                onClick={() => trackLink(link.href, link.label)}
                            >
                                <RollText>{link.label}</RollText>
                            </a>
                        ))}
                    </div>
                    <small>Built from circles and lines.</small>
                </div>
            </div>
        </footer>
        </div>
    );
}

export default SiteFooter;
