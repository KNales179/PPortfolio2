// How each project status reads on the site.
export const STATUS_LABEL = {
    complete: "Finished",
    incomplete: "In progress",
    planned: "Planned",
};

// A missing or unknown status reads as finished, the same way
// the Projects page groups it.
export const statusKey = (status) => (Object.hasOwn(STATUS_LABEL, status) ? status : "complete");
