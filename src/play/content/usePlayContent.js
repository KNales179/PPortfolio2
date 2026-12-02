import { useMemo } from "react";

import { usePortfolioContent } from "../../content/usePortfolioContent";
import { useProjects } from "../../content/useProjects";
import { resumeHref } from "../../content/siteAssets";
import { pickFeatured } from "../../home/featured";
import { yearSpan } from "../kit/facts";


// ============================================================
// usePlayContent
// ============================================================
//
// Play's single source of truth: the same content files as the
// main site, flattened into one stable shape every style reads.
// Styles only decide how it looks, never what it says.
//
// Photos: `photos.portrait`, `photos.hobbies` and
// `photos.contact` are for About and Contact only. Never put a
// personal photo on a home page (Ivhel's rule).
// ============================================================

const FALLBACK = {
    hero: {
        greeting: "Hello, I'm",
        name: "Ivhel Nales",
        role: "Mobile & Full-Stack Developer",
        description: "I build practical digital experiences, end to end.",
        photoUrl: "",
    },
    about: {
        label: "About",
        title: "Building practical systems through logic, planning, and continuous learning.",
        description: "",
    },
};

const BASE = import.meta.env?.BASE_URL || "/";
// Content paths already carry the site base (see content/withBase), so a
// path starting with "/" is used as it is; only bare file names get the base.
const asset = (file) => (file ? (/^(https?:|\/)/.test(file) ? file : `${BASE}${file}`) : "");


export const usePlayContent = () => {
    const { content, loading: contentLoading } = usePortfolioContent();
    const { projects, loading: projectsLoading } = useProjects();

    return useMemo(() => {
        const text = content.text || {};
        const hero = { ...FALLBACK.hero, ...(text.hero || {}) };
        const about = { ...FALLBACK.about, ...(text.about || {}) };
        const list = projects || [];
        const journey = content.journey || [];

        return {
            loading: (contentLoading && content.skills.length === 0) || (projectsLoading && list.length === 0),

            hero,
            about,
            bio: text.nav?.bio || "",

            skills: content.skills || [],
            journey,
            years: yearSpan(journey),
            awards: content.awards || [],
            certificates: (content.certificates || []).map((certificate) => ({
                ...certificate,
                src: asset(certificate.image),
            })),
            hobbies: content.hobbies || [],
            strengths: content.strengths || [],

            contacts: content.contactLinks || [],

            projects: list,
            featured: pickFeatured(list, text.home?.featured),

            photos: {
                portrait: asset("beh.webp"),
                hobbies: asset(about.hobbiesPhoto),
                contact: asset(text.contact?.photo),
            },

            resumeHref: resumeHref(content),
        };
    }, [content, projects, contentLoading, projectsLoading]);
};
