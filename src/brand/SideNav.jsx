import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import EyeBell from "./EyeBell";
import ThemeEye from "./ThemeEye";
import { RING_NAV_EVENT, followEye } from "./bellMotion";
import { ringGlitch } from "./bellPlays";
import { usePortfolioContent } from "../content/usePortfolioContent";
import { trackInteraction } from "../analytics/track";
import { STYLES_ENABLED } from "../features";

// ============================================================
// SIDE NAV (spec §7)
// ============================================================
//
// Desktop: a 72 px icon rail that opens into a 292 px profile
// column on hover (after ~70 ms) or keyboard focus, and closes
// ~240 ms after the pointer leaves, unless pinned. Pinning
// shifts the page and rings the bell. A bronze clapper dot marks
// the current page; a violet line fills with scroll progress.
//
// Phone: a top bar (mark, name, theme eye, Menu) and the same
// panel as a drawer over a dimmed backdrop.
//
// Links are real routes, never scroll targets.
// ============================================================

const DESK_QUERY = "(min-width: 900px)";

const ICONS = {
    home: "M4 11 12 4l8 7v9H4z",
    projects: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    certificates: "M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8.6 12.9 7 21l5-3 5 3-1.6-8.1",
    about: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.4 3.6-7 8-7s8 2.6 8 7",
    contact: "M3 6h18v12H3zM3 7l9 6 9-6",
    styles: "M4 4h9v16H4zM13 6.5l4.8 1.3-3.6 13.4-1.2-.3M8.5 16.5h.01",
    pin: "M4 4h16v16H4zM10 4v16",
    menu: "M4 7h16M4 12h16M4 17h16",
    close: "M6 6l12 12M18 6 6 18",
};

const PAGES = [
    { to: "/", label: "Home", icon: "home", end: true },
    { to: "/projects", label: "Projects", icon: "projects" },
    { to: "/certificates", label: "Certificates", icon: "certificates" },
    { to: "/about", label: "About", icon: "about" },
    { to: "/contact", label: "Contact", icon: "contact" },
    { to: "/styles", label: "Styles", icon: "styles" },
].filter((page) => STYLES_ENABLED || page.to !== "/styles");

const DEFAULT_BIO = "Turning ideas into reality, from the first rough sketch to a finished, working product.";

const Icon = ({ name }) => (
    <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">
        <path d={ICONS[name]} />
    </svg>
);

// Letters roll up one after another on hover; screen readers
// get the plain word.
const RollLabel = ({ text }) => (
    <>
        <span className="sr">{text}</span>
        <span className="ib-roll-l" aria-hidden="true">
            {[...text].map((letter, i) => (
                <span key={i} style={{ "--i": i }}>{letter}</span>
            ))}
        </span>
    </>
);

const useDesk = () => {
    const [desk, setDesk] = useState(() => window.matchMedia(DESK_QUERY).matches);
    useEffect(() => {
        const query = window.matchMedia(DESK_QUERY);
        const update = () => setDesk(query.matches);
        query.addEventListener("change", update);
        return () => query.removeEventListener("change", update);
    }, []);
    return desk;
};


function SideNav({ pinned, onPinChange }) {
    const { content } = usePortfolioContent();
    const hero = content.text.hero || {};
    const name = hero.name || "Ivhel Nales";
    const role = hero.role || "Mobile & Full-Stack Developer";
    const bio = content.text.nav?.bio || DEFAULT_BIO;

    const desk = useDesk();
    const location = useLocation();
    const [hoverOpen, setHoverOpen] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);

    // Switching between phone and desktop starts both closed.
    const [layoutDesk, setLayoutDesk] = useState(desk);
    if (layoutDesk !== desk) {
        setLayoutDesk(desk);
        setHoverOpen(false);
        setDrawerOpen(false);
    }

    const navRef = useRef(null);
    const listRef = useRef(null);
    const dotRef = useRef(null);
    const barRef = useRef(null);
    const navBellRef = useRef(null);
    const barBellRef = useRef(null);
    const menuButtonRef = useRef(null);
    const timers = useRef({ open: 0, close: 0 });

    const isOpen = desk ? hoverOpen || pinned : drawerOpen;

    // ---------- the bell: rings with a glitch on hover, eye follows the mouse ----------
    useEffect(() => {
        const stopNav = followEye(navBellRef.current);
        const stopBar = followEye(barBellRef.current);
        const ringVisible = () => ringGlitch(desk ? navBellRef.current : barBellRef.current);
        window.addEventListener(RING_NAV_EVENT, ringVisible);
        return () => {
            stopNav();
            stopBar();
            window.removeEventListener(RING_NAV_EVENT, ringVisible);
        };
    }, [desk]);

    // ---------- hover and focus (desktop) ----------
    const clearTimers = () => {
        window.clearTimeout(timers.current.open);
        window.clearTimeout(timers.current.close);
    };

    const onPointerEnter = (event) => {
        if (!desk || event.pointerType !== "mouse" || pinned) return;
        clearTimers();
        timers.current.open = window.setTimeout(() => setHoverOpen(true), 70);
    };

    const onPointerLeave = () => {
        if (!desk || pinned) return;
        clearTimers();
        timers.current.close = window.setTimeout(() => setHoverOpen(false), 240);
    };

    const onFocus = () => {
        if (desk) setHoverOpen(true);
    };

    const onBlur = (event) => {
        if (desk && !pinned && !navRef.current?.contains(event.relatedTarget)) {
            setHoverOpen(false);
        }
    };

    useEffect(() => clearTimers, []);

    // ---------- phone drawer ----------
    const openMenu = () => {
        setDrawerOpen(true);
        window.requestAnimationFrame(() => {
            navRef.current?.querySelector(".ib-nav-link")?.focus();
        });
    };

    const closeMenu = useCallback(() => {
        setDrawerOpen(false);
        menuButtonRef.current?.focus();
    }, []);

    // Escape closes (desktop: unless pinned)
    useEffect(() => {
        const onKey = (event) => {
            if (event.key !== "Escape" || !isOpen) return;
            if (desk) {
                if (!pinned) setHoverOpen(false);
            } else {
                closeMenu();
            }
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [desk, isOpen, pinned, closeMenu]);

    const togglePin = () => {
        const next = !pinned;
        onPinChange(next);
        setHoverOpen(next);
        if (next) ringGlitch(navBellRef.current);
    };

    const onLinkClick = (label) => {
        trackInteraction("NAV_CLICK", label);
        if (!desk) setDrawerOpen(false);
    };

    // ---------- the clapper dot follows the current page ----------
    useLayoutEffect(() => {
        const place = () => {
            const active = listRef.current?.querySelector(".ib-nav-link.on");
            const dot = dotRef.current;
            if (!dot) return;
            if (!active) {
                dot.style.opacity = "0";
                return;
            }
            dot.style.transform = `translateY(${active.offsetTop + active.offsetHeight / 2}px)`;
            dot.style.opacity = "1";
        };
        place();
        window.addEventListener("resize", place);
        return () => window.removeEventListener("resize", place);
    }, [location.pathname, desk]);

    // ---------- scroll progress along the rail's edge ----------
    useEffect(() => {
        let ticking = false;
        const update = () => {
            ticking = false;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
            if (barRef.current) barRef.current.style.transform = `scaleY(${progress})`;
        };
        const queue = () => {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(update);
            }
        };
        update();
        window.addEventListener("scroll", queue, { passive: true });
        window.addEventListener("resize", queue);
        return () => {
            window.removeEventListener("scroll", queue);
            window.removeEventListener("resize", queue);
        };
    }, [location.pathname]);

    const navClass = [
        "ib-nav",
        isOpen && "is-open",
        desk && pinned && "is-pinned",
    ].filter(Boolean).join(" ");

    return (
        <>
            {/* HashRouter owns the URL hash, so this moves focus by hand */}
            <a
                className="ib-skip"
                href="#ib-main"
                onClick={(event) => {
                    event.preventDefault();
                    document.getElementById("ib-main")?.focus();
                }}
            >
                Skip to content
            </a>

            <header className="ib-topbar">
                <NavLink to="/" end className="ib-tb-mark" aria-label={`${name}, home`} onClick={() => onLinkClick("Home")}>
                    <EyeBell ref={barBellRef} glitch />
                </NavLink>
                <span className="ib-tb-name">{name}</span>
                <ThemeEye className="ib-tb-theme" />
                <button
                    ref={menuButtonRef}
                    type="button"
                    className="ib-tb-menu"
                    aria-controls="ib-site-nav"
                    aria-expanded={!desk && drawerOpen}
                    onClick={openMenu}
                >
                    <Icon name="menu" />
                    Menu
                </button>
            </header>

            <div
                className={`ib-scrim${!desk && drawerOpen ? " show" : ""}`}
                onClick={closeMenu}
                aria-hidden="true"
            />

            <nav
                ref={navRef}
                id="ib-site-nav"
                className={navClass}
                aria-label="Main"
                onPointerEnter={onPointerEnter}
                onPointerLeave={onPointerLeave}
                onFocus={onFocus}
                onBlur={onBlur}
            >
                <div className="ib-nav-in">
                    <div className="ib-nav-top">
                        <NavLink
                            to="/"
                            end
                            className="ib-nav-mark"
                            aria-label={`${name}, home`}
                            onClick={() => onLinkClick("Home")}
                            onPointerEnter={(event) => {
                                if (event.pointerType === "mouse") ringGlitch(navBellRef.current);
                            }}
                        >
                            <EyeBell ref={navBellRef} glitch />
                        </NavLink>
                        <div className="ib-nav-id ib-fade" style={{ "--d": 0 }}>
                            <p className="ib-nav-name ib-word">{name}</p>
                            <p className="ib-nav-role">{role}</p>
                        </div>
                    </div>

                    <p className="ib-nav-bio ib-fade" style={{ "--d": 1 }}>{bio}</p>

                    <ul className="ib-nav-list" ref={listRef}>
                        {PAGES.map((page, i) => (
                            <li key={page.to}>
                                <NavLink
                                    to={page.to}
                                    end={page.end}
                                    className={({ isActive }) => `ib-nav-link${isActive ? " on" : ""}`}
                                    onClick={() => onLinkClick(page.label)}
                                >
                                    <Icon name={page.icon} />
                                    <span className="ib-lbl ib-fade" style={{ "--d": i + 2 }}>
                                        <RollLabel text={page.label} />
                                    </span>
                                </NavLink>
                            </li>
                        ))}
                        <li aria-hidden="true">
                            <span className="ib-nav-dot" ref={dotRef} />
                        </li>
                    </ul>

                    <div className="ib-nav-foot">
                        <ThemeEye className="ib-nav-btn" withLabel />
                        <button
                            type="button"
                            className="ib-nav-btn ib-nav-pin"
                            aria-pressed={pinned}
                            onClick={togglePin}
                        >
                            <Icon name="pin" />
                            <span className="ib-fade" style={{ "--d": 9 }}>{pinned ? "Collapse" : "Keep open"}</span>
                        </button>
                        <button type="button" className="ib-nav-btn ib-nav-close" onClick={closeMenu}>
                            <Icon name="close" />
                            <span>Close menu</span>
                        </button>
                    </div>

                    <span className="ib-nav-prog" aria-hidden="true"><b ref={barRef} /></span>
                </div>
            </nav>
        </>
    );
}

export default SideNav;
