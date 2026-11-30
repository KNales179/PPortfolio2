// ============================================================
// FEATURED PROJECTS ON THE HOMEPAGE
// ============================================================
//
// content.json → text.home.featured is a list of project slugs.
// They lead, in that order; every other project follows in file
// order.
//
//   feature   the wide cover (8 columns)
//   side      the tall cover beside it
//   row       the next three covers
//   also      the rest, as the "Also built" ruled list
//   collage   the first three, for the hero
// ============================================================

export const DEFAULT_FEATURED = ["fico", "toda-go-mobile", "farecheck-lucena", "tirs", "beya"];


export const pickFeatured = (projects, featured = DEFAULT_FEATURED) => {
    const list = Array.isArray(projects) ? projects : [];
    const bySlug = new Map(list.map((project) => [project.slug, project]));
    const lead = [];

    for (const slug of Array.isArray(featured) ? featured : DEFAULT_FEATURED) {
        const project = bySlug.get(slug);
        if (project && !lead.includes(project)) {
            lead.push(project);
        }
    }

    const ordered = [...lead, ...list.filter((project) => !lead.includes(project))];

    return {
        feature: ordered[0] || null,
        side: ordered[1] || null,
        row: ordered.slice(2, 5),
        also: ordered.slice(5),
        collage: ordered.slice(0, 3),
    };
};
