import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import SideNav from "./SideNav";
import CursorTag from "./CursorTag";
import SiteFooter from "./SiteFooter";
import BrandIntro from "./BrandIntro";
import { startTierProbe } from "./tier";
import { finishThemeSwitch } from "./themeSwitch";
import { startWarmup } from "./warmup";
import { usePageMotion } from "./pageMotion";
import { usePortfolioContent } from "../content/usePortfolioContent";
import { useProjects } from "../content/useProjects";

import "./brand.css";
import "./nav.css";
import "./pages.css";
import "./sheet.css";
import "./site-pages.css";
import "./status.css";
import "./themeSwitch.css";
import "./intro.css";

// ============================================================
// PUBLIC SHELL
// ============================================================
//
// The frame every public page sits in: the side nav, the page
// column beside it, and the round cursor tag. `.ib` scopes all
// of the brand's styles, so nothing here reaches the admin.
// ============================================================

const PIN_KEY = "ibell-pin";

const readPin = () => {
    try {
        return localStorage.getItem(PIN_KEY) === "1";
    } catch {
        return false;
    }
};


function PublicShell({ children }) {
    const [pinned, setPinned] = useState(readPin);
    const { pathname } = useLocation();

    const changePin = (next) => {
        setPinned(next);
        try {
            localStorage.setItem(PIN_KEY, next ? "1" : "0");
        } catch {
            // Storage blocked: the pin just won't be remembered.
        }
    };

    // The frame check that picks Full or Light runs once per visit.
    useEffect(() => {
        startTierProbe();
    }, []);

    // The other pages' images (and the Styles code) load quietly in
    // the background, so opening a page shows it at once.
    const { content } = usePortfolioContent();
    const { projects } = useProjects();
    useEffect(() => {
        startWarmup(content, projects);
    }, [content, projects]);

    // A new page starts at the top, and a theme switch still
    // running jumps to its end.
    useEffect(() => {
        finishThemeSwitch();
        window.scrollTo(0, 0);
    }, [pathname]);

    // Each page enters gently, and its sections reveal on scroll
    // (after the jump to the top above, so it measures the new page).
    usePageMotion(pathname);

    return (
        <div className={`ib${pinned ? " pinned" : ""}`}>
            <BrandIntro />
            <SideNav pinned={pinned} onPinChange={changePin} />
            <div className="ib-site">
                <main id="ib-main" tabIndex={-1}>
                    {children}
                </main>
                <SiteFooter />
            </div>
            <CursorTag />
        </div>
    );
}

export default PublicShell;
