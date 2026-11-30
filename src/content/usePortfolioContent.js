// ============================================================
// usePortfolioContent
// ============================================================
//
// The site's content, served from src/content/data/content.json
// (how to edit it: src/content/data/README.md). It never touches
// the network.
//
// The return keys are the same as when this read the backend, so
// every section keeps working. The editing functions belonged to
// the retired admin editor and now reject with RETIRED_MESSAGE.
// The result is one object, built once, so its identity is stable
// across renders.
// ============================================================

import contentFile from "./data/content.json" with { type: "json" };

import { retired, toContent, withBase } from "./localContent.js";


const RESULT = {
    content: withBase(toContent(contentFile), (import.meta.env || {}).BASE_URL),
    loading: false,
    error: null,
    refreshing: false,
    updateItem: retired,
    updateText: retired,
    replaceResume: retired,
    archiveItem: retired,
    restoreItem: retired,
    reorderItems: retired,
    createItem: retired,
};


export const usePortfolioContent = () => RESULT;
