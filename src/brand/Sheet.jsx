import { useEffect, useEffectEvent, useRef } from "react";

// ============================================================
// SHEET: a full-screen reading dialog (project deep-dive,
// certificate viewer)
// ============================================================
//
// Escape or the close button closes it; focus moves in on open,
// stays inside while open, and returns to where it was on close.
// The page behind stops scrolling while it's open.
// ============================================================

const FOCUSABLE = "a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex='-1'])";

// Safari doesn't focus a button when it's clicked, so remember
// the last thing pressed: that's where focus returns on close.
let lastPressed = null;
if (typeof document !== "undefined") {
    document.addEventListener("pointerdown", (event) => {
        lastPressed = event.target.closest?.("button, a[href]") || null;
    }, true);
}

const openerOf = () => {
    const active = document.activeElement;
    return active && active !== document.body ? active : lastPressed;
};


function Sheet({ labelledBy, onClose, className = "", children }) {
    const sheetRef = useRef(null);
    const closeRef = useRef(null);
    const close = useEffectEvent(() => onClose());

    useEffect(() => {
        const returnTo = openerOf();
        const root = document.documentElement;
        const overflow = root.style.overflow;
        root.style.overflow = "hidden";
        closeRef.current?.focus();

        const onKey = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                close();
                return;
            }
            if (event.key !== "Tab" || !sheetRef.current) return;
            const items = [...sheetRef.current.querySelectorAll(FOCUSABLE)];
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("keydown", onKey);
            root.style.overflow = overflow;
            returnTo?.focus?.();
        };
    }, []);

    return (
        <div className="ib-sheet-scrim" onClick={onClose}>
            <div
                ref={sheetRef}
                className={`ib-sheet ${className}`.trim()}
                role="dialog"
                aria-modal="true"
                aria-labelledby={labelledBy}
                onClick={(event) => event.stopPropagation()}
            >
                <div className="ib-sheet-bar">
                    <button ref={closeRef} type="button" className="ib-sheet-close" onClick={onClose}>
                        <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 6l12 12M18 6 6 18" />
                        </svg>
                        Close
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}

export default Sheet;
