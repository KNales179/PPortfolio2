import { useState } from "react";

// ============================================================
// PLAY KIT: how light an image is
// ============================================================
//
// Some styles print pictures the way their medium would
// (cyanotype, a heat camera) and need to know whether a picture
// is mostly light or mostly dark to print it well. The image is
// sampled at 24×24 on a canvas. Cross-origin images must be
// loaded with crossOrigin="anonymous" (Cloudinary sends ACAO: *);
// if the canvas is tainted anyway, the answer is null.
// ============================================================

export const meanLuminance = (image) => {
    try {
        const canvas = document.createElement("canvas");
        canvas.width = 24;
        canvas.height = 24;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(image, 0, 0, 24, 24);
        const { data } = context.getImageData(0, 0, 24, 24);
        let sum = 0;
        for (let i = 0; i < data.length; i += 4) sum += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
        return sum / (data.length / 4);
    } catch {
        return null;
    }
};

// [isLight, onLoad]: hand onLoad to an <img crossOrigin="anonymous">
export const useIsLight = (enabled = true, threshold = 0.55) => {
    const [light, setLight] = useState(false);
    const onLoad = (event) => {
        if (!enabled) return;
        const value = meanLuminance(event.currentTarget);
        setLight(value !== null && value > threshold);
    };
    return [light, onLoad];
};
