// ============================================================
// PLAY KIT: share links
// ============================================================
//
// A share link carries a style, its light or dark mode and the
// visitor's customise-panel tweaks, so people can send their
// version to someone:  #/styles?style=terminal&mode=dark&t=…
// `t` is base64url JSON of --play-* tokens. Decoding is strict:
// unknown styles are refused and any tweak that isn't a short,
// plain --play-* value is dropped.
// ============================================================

const TOKEN = /^--play-[a-z0-9-]{1,40}$/;
const UNSAFE = /url\(|expression\(|@import|[;{}<>\\]/i;
const MAX_TWEAKS = 24;

export const cleanTweaks = (tweaks) => {
    if (!tweaks || typeof tweaks !== "object") {
        return {};
    }
    const clean = {};
    for (const [key, value] of Object.entries(tweaks)) {
        if (Object.keys(clean).length >= MAX_TWEAKS) break;
        if (TOKEN.test(key) && typeof value === "string" && value.length <= 120 && !UNSAFE.test(value)) {
            clean[key] = value;
        }
    }
    return clean;
};

const toBase64url = (string) => {
    const bytes = new TextEncoder().encode(string);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromBase64url = (encoded) => {
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
    return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
};

export const encodeShare = ({ style, mode, tweaks }) => {
    const params = new URLSearchParams();
    params.set("style", style);
    if (mode === "light" || mode === "dark") {
        params.set("mode", mode);
    }
    const clean = cleanTweaks(tweaks);
    if (Object.keys(clean).length) {
        params.set("t", toBase64url(JSON.stringify(clean)));
    }
    return params.toString();
};

export const decodeShare = (search, knownIds) => {
    const params = new URLSearchParams(search || "");
    const style = params.get("style");
    if (!style || (knownIds && !knownIds.includes(style))) {
        return null;
    }
    const mode = params.get("mode");
    let tweaks = {};
    const blob = params.get("t");
    if (blob) {
        try {
            tweaks = cleanTweaks(JSON.parse(fromBase64url(blob)));
        } catch {
            tweaks = {};
        }
    }
    return { style, mode: mode === "light" || mode === "dark" ? mode : null, tweaks, hasTweaks: Boolean(blob) };
};
