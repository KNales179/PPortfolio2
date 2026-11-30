// ============================================================
// PLAY KIT: the five public pages every style lays out
// ============================================================
//
// Applied, a style's links go to the real routes. In the /styles
// preview they stay inside /styles (?style=…&page=…), so a
// preview can be browsed, bookmarked and shared.
// ============================================================

export const PAGES = [
    { id: "home", path: "/", label: "Home" },
    { id: "projects", path: "/projects", label: "Work" },
    { id: "certificates", path: "/certificates", label: "Certificates", short: "Certs" },
    { id: "about", path: "/about", label: "About" },
    { id: "contact", path: "/contact", label: "Contact" },
];

const byId = new Map(PAGES.map((page) => [page.id, page]));

export const isPage = (id) => byId.has(id);

export const pathFor = (id) => (byId.get(id) || PAGES[0]).path;

export const pageFromPath = (pathname = "/") => {
    const clean = `/${String(pathname).toLowerCase().replace(/^\/+|\/+$/g, "")}`;
    const match = PAGES.find((page) => page.path === clean);
    return match ? match.id : null;
};

export const previewHref = (styleId, page = "home", extra = {}) => {
    const params = new URLSearchParams();
    params.set("style", styleId);
    if (isPage(page) && page !== "home") {
        params.set("page", page);
    }
    for (const [key, value] of Object.entries(extra)) {
        if (value !== undefined && value !== null && value !== "") {
            params.set(key, value);
        }
    }
    return `/styles?${params.toString()}`;
};
