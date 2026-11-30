import { useEffect, useRef } from "react";

// ============================================================
// PLAY DIALOG: a modal any style can dress
// ============================================================
//
// The native <dialog> in modal mode: focus stays inside, Esc
// closes, the page behind can't be reached, and the browser puts
// it in the top layer. A click on the backdrop closes it too.
// It sits inside the style's root in the DOM, so it inherits the
// style's tokens and fonts. Children render only while open.
// ============================================================

function PlayDialog({ open, onClose, label, className = "", children }) {
    const ref = useRef(null);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return undefined;
        const onCancel = (event) => {
            event.preventDefault();
            onClose();
        };
        const onClick = (event) => {
            if (event.target === dialog) onClose();
        };
        dialog.addEventListener("cancel", onCancel);
        dialog.addEventListener("click", onClick);
        return () => {
            dialog.removeEventListener("cancel", onCancel);
            dialog.removeEventListener("click", onClick);
        };
    }, [onClose]);

    return (
        <dialog ref={ref} className={`pw-dialog ${className}`.trim()} aria-label={label}>
            {open && children}
        </dialog>
    );
}

export default PlayDialog;
