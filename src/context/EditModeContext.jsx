import { createContext, useContext } from "react";

import { useAuth } from "./AuthContext";


// ============================================================
// EDIT MODE
// ============================================================
//
// RETIRED. The admin content editor (/admin/edit) is gone:
// content now lives in src/content/data/ and is edited by hand.
// Nothing mounts <EditModeProvider> any more, so `useEditMode()`
// always reports `editing: false`, and every Editable* wrapper
// renders as plain, read-only display.
//
// Plan 4 of the rework deletes this file together with the
// Editable* components.
// ============================================================

const EditModeContext = createContext(null);


export const EditModeProvider = ({ children }) => {
    const { admin } = useAuth();

    const canEdit = Boolean(admin);

    const value = {
        canEdit,
        // Inside this provider, editing is simply on for an
        // admin. There is no per-page toggle.
        editing: canEdit,
    };

    return (
        <EditModeContext.Provider value={value}>
            {children}
        </EditModeContext.Provider>
    );
};


// eslint-disable-next-line react-refresh/only-export-components
export const useEditMode = () => {
    return (
        useContext(EditModeContext) || {
            canEdit: false,
            editing: false,
        }
    );
};
