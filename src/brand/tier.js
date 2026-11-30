// ============================================================
// MOTION TIER (spec §8)
// ============================================================
//
//   none   the device asks for reduced motion: no decorative
//          motion, instant theme switch, content simply appears
//   light  Data Saver, ≤ 2 GB memory or ≤ 2 cores, a slow frame
//          check after load, or the Full safety net tripped
//          earlier this visit: snappy hovers and the 1 s wave
//   full   everything
//
// Reduced motion is read live on every call, so turning it on
// mid-visit wins at once. Measured results last for the visit.
// ============================================================

const STORAGE_KEY = "ibell-tier";


export const pickTier = ({ reduced, saveData, memory, cores } = {}) => {
    if (reduced) {
        return "none";
    }

    const small =
        saveData === true ||
        (typeof memory === "number" && memory <= 2) ||
        (typeof cores === "number" && cores <= 2);

    return small ? "light" : "full";
};


const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const readStored = () => {
    try {
        const value = window.sessionStorage.getItem(STORAGE_KEY);
        return value === "light" || value === "full" ? value : null;
    } catch {
        return null;
    }
};

const store = (tier) => {
    try {
        window.sessionStorage.setItem(STORAGE_KEY, tier);
    } catch {
        // Storage blocked: the hints decide each time.
    }
};

const hintTier = () =>
    pickTier({
        reduced: false,
        saveData: navigator.connection?.saveData,
        memory: navigator.deviceMemory,
        cores: navigator.hardwareConcurrency,
    });


export const getTier = () => {
    if (typeof window === "undefined" || prefersReducedMotion()) {
        return "none";
    }
    return readStored() || hintTier();
};


// The Full safety net tripped: Light for the rest of the visit.
export const demoteTier = () => store("light");


// A ~600 ms frame check a moment after load. Under 50 frames a
// second means Light for the rest of the visit.
export const startTierProbe = () => {
    if (typeof window === "undefined" || prefersReducedMotion() || readStored() || hintTier() === "light") {
        return;
    }

    const measure = () => {
        const deltas = [];
        let last = 0;
        let done = false;
        const started = performance.now();

        const finish = () => {
            if (done) return;
            done = true;
            if (deltas.length < 8) return; // couldn't measure: the safety net still guards Full
            const sorted = [...deltas].sort((a, b) => a - b);
            const fps = 1000 / sorted[Math.floor(sorted.length / 2)];
            store(fps < 50 ? "light" : "full");
        };

        const frame = (time) => {
            if (last) deltas.push(time - last);
            last = time;
            if (performance.now() - started < 600) requestAnimationFrame(frame);
            else finish();
        };

        requestAnimationFrame(frame);
        window.setTimeout(finish, 1500);
    };

    const later = () => window.setTimeout(measure, 2600);
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
};
