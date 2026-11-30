// ============================================================
// useProjects
// ============================================================
//
// The projects, served from src/content/data/projects.json (how
// to edit it: src/content/data/README.md). It never touches the
// network.
//
// The return keys are the same as when this read the backend.
// The editing functions belonged to the retired admin editor and
// now reject with RETIRED_MESSAGE. The result is one object,
// built once, so its identity is stable across renders.
// ============================================================

import projectsFile from "./data/projects.json" with { type: "json" };

import { retired, toProjects, withBase } from "./localContent.js";


const RESULT = {
    projects: withBase(toProjects(projectsFile), (import.meta.env || {}).BASE_URL),
    loading: false,
    error: null,
    refreshing: false,
    updateField: retired,
    updateFields: retired,
    reorder: retired,
    create: retired,
    archive: retired,
    restore: retired,
};


export const useProjects = () => RESULT;
