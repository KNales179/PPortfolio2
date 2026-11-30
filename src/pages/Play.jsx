import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

import { usePreset } from "../play/PresetContext";
import { STYLES, hasStyle, getPreset } from "../play/registry";
import StyleView from "../play/StyleView";
import CustomizePanel from "../play/CustomizePanel";
import PageHead from "../brand/PageHead";
import { isPage, pathFor, previewHref } from "../play/kit/pages";
import { decodeShare, encodeShare } from "../play/kit/share";
import { applyWithTransition } from "../play/applyTransition";
import { trackInteraction } from "../analytics/track";
import "@fontsource-variable/onest/index.css";
import "./play.css";

// ============================================================
// PLAY (spec §10)
// ============================================================
//
//   /play                  the gallery, in the I-Bell frame
//   /play?style=…&page=…   a style, full screen, with the bar:
//                          all styles · name · light/dark ·
//                          customise · share · use on my site
//
// A share link (style + mode + t=tweaks) installs those tweaks
// for that style, then tidies the address back to a plain
// preview link.
// ============================================================

const BASE = import.meta.env.BASE_URL || "/";
const number = (style) => String(STYLES.indexOf(style) + 1).padStart(2, "0");


const Eye = ({ open }) => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
        {open ? (
            <>
                <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
            </>
        ) : (
            <path d="M2 11s3.6 5 10 5 10-5 10-5M6 15l-1.6 2.4M18 15l1.6 2.4M12 16.5v2.7" />
        )}
    </svg>
);


function GalleryCover({ style }) {
    const [thumb, setThumb] = useState(true);
    const { theme } = style;

    return (
        <span
            className="pl-cover"
            style={{
                "--c-bg": theme["--play-bg"],
                "--c-ink": theme["--play-text"],
                "--c-accent": theme["--play-accent"],
            }}
        >
            <span className="pl-cover-name" aria-hidden="true">{style.name}</span>
            {thumb && (
                <img
                    src={`${BASE}play/thumbs/${style.id}.webp`}
                    alt=""
                    loading="lazy"
                    onError={() => setThumb(false)}
                />
            )}
        </span>
    );
}


function Gallery() {
    const { applied, livePreset, reset } = usePreset();

    return (
        <div className="ib-page pl">
            <PageHead
                title="Styles"
                note="Fifteen ways to see this same portfolio. Each one is a real object or place, with one thing you can do in it. Try one, then wear it on the whole site."
            >
                {applied && livePreset && (
                    <p className="pl-wearing">
                        The site is wearing <b>{livePreset.name}</b>.{" "}
                        <button type="button" onClick={reset}>Back to I-Bell</button>
                    </p>
                )}
            </PageHead>

            <section className="h-sec pl-sec" aria-label="Styles">
                <div className="ib-wrap">
                    <ol className="pl-grid">
                        {STYLES.map((style) => (
                            <li key={style.id}>
                                <Link
                                    className="ib-obj pl-card"
                                    to={previewHref(style.id, "home")}
                                    data-tag="Try"
                                    onPointerEnter={() => style.load()}
                                    onFocus={() => style.load()}
                                >
                                    <GalleryCover style={style} />
                                    <span className="ib-cap pl-cap">
                                        <span className="pl-num">{number(style)}</span>
                                        <b>{style.name}</b>
                                        <span>{style.reference}</span>
                                        <span className="pl-sig">{style.signature}</span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>
        </div>
    );
}


function PreviewBar({ style, page, onCustomize }) {
    const { storedMode, setMode, applied, livePreset, setPreset, apply, reset, overridesFor, hasOverrides } = usePreset();
    const navigate = useNavigate();
    const [copied, setCopied] = useState("");
    const timer = useRef(0);

    const wearing = applied && livePreset?.id === style.id;
    const mode = storedMode || style.defaultMode || "light";
    const dark = mode === "dark";
    const toggleMode = () => setMode(dark ? "light" : "dark");

    useEffect(() => () => window.clearTimeout(timer.current), []);

    // wearing it plays the theme-switch tiers: crew, tile wave or none
    const use = (event) => {
        trackInteraction("NAV_CLICK", `Play apply: ${style.id}`);
        const tokens = { ...style.theme, ...(dark ? style.themeDark : {}), ...overridesFor(style.id) };
        applyWithTransition({
            origin: event.currentTarget,
            color: tokens["--play-bg"],
            flip: () => {
                setPreset(style.id);
                apply();
                navigate(pathFor(page));
            },
        });
    };

    const share = async () => {
        const query = encodeShare({ style: style.id, mode, tweaks: overridesFor(style.id) });
        const url = `${window.location.origin}${window.location.pathname}#/styles?${query}`;
        let message = "Link copied";
        try {
            await navigator.clipboard.writeText(url);
        } catch {
            message = "Couldn't copy. The link is in the address bar.";
            navigate(`/styles?${query}`, { replace: true });
        }
        setCopied(message);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(""), 2400);
    };

    return (
        <header className="pl-bar">
            <Link to="/styles" className="pl-bar-back">
                <span aria-hidden="true">←</span> All styles
            </Link>

            <p className="pl-bar-name">
                <span className="pl-bar-num">{number(style)}</span>
                <b>{style.name}</b>
                <span className="pl-bar-ref">{style.signature}</span>
            </p>

            <div className="pl-bar-acts">
                <button
                    type="button"
                    className="pl-bar-icon"
                    onClick={toggleMode}
                    aria-label={dark ? "Show this style in light" : "Show this style in dark"}
                    title={dark ? "Light" : "Dark"}
                >
                    <Eye open={!dark} />
                </button>
                <button type="button" className="pl-bar-btn" onClick={onCustomize}>
                    Customise{hasOverrides && <span className="pl-bar-dot" aria-label="(tweaked)" />}
                </button>
                <button type="button" className="pl-bar-btn" onClick={share}>
                    Share
                </button>
                {wearing ? (
                    <button type="button" className="pl-bar-btn" onClick={reset}>
                        Take it off
                    </button>
                ) : (
                    <button type="button" className="pl-bar-use" onClick={use}>
                        Use on my site <span aria-hidden="true">→</span>
                    </button>
                )}
            </div>
            <p className="pl-bar-toast" role="status" aria-live="polite">{copied}</p>
        </header>
    );
}


function Preview({ styleId, page }) {
    const style = getPreset(styleId);
    const { focusStyle } = usePreset();
    const [customizing, setCustomizing] = useState(false);

    useEffect(() => {
        focusStyle(style.id);
        return () => focusStyle(null);
    }, [focusStyle, style.id]);

    return (
        <div className="pl-preview">
            <PreviewBar style={style} page={page} onCustomize={() => setCustomizing(true)} />
            <StyleView styleId={style.id} page={page} inPreview>
                <CustomizePanel open={customizing} onClose={() => setCustomizing(false)} />
            </StyleView>
        </div>
    );
}


function Play() {
    const { search } = useLocation();
    const navigate = useNavigate();
    const { replaceOverridesFor, setMode } = usePreset();

    const params = new URLSearchParams(search);
    const styleId = params.get("style");
    const page = isPage(params.get("page")) ? params.get("page") : "home";
    const shared = params.has("t") || params.has("mode");

    // a share link: install its tweaks and mode, then tidy the address
    useEffect(() => {
        if (!shared) return;
        const link = decodeShare(search, STYLES.map((style) => style.id));
        if (link) {
            if (link.hasTweaks) replaceOverridesFor(link.style, link.tweaks);
            if (link.mode) setMode(link.mode, { instant: true });
        }
        navigate(link ? previewHref(link.style, page) : "/styles", { replace: true });
    }, [shared, search, page, navigate, replaceOverridesFor, setMode]);

    if (!styleId) {
        return <Gallery />;
    }

    if (!hasStyle(styleId)) {
        return <Navigate to="/styles" replace />;
    }

    return <Preview styleId={styleId} page={page} />;
}

export default Play;
