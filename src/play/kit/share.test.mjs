import test from "node:test";
import assert from "node:assert/strict";
import { encodeShare, decodeShare, cleanTweaks } from "./share.js";

const IDS = ["terminal", "minimal"];

test("a share link round-trips the style, the mode and the tweaks", () => {
    const query = encodeShare({ style: "terminal", mode: "dark", tweaks: { "--play-accent": "#ff3b30", "--play-font-head": '"Anton", sans-serif' } });
    const back = decodeShare(`?${query}`, IDS);
    assert.equal(back.style, "terminal");
    assert.equal(back.mode, "dark");
    assert.deepEqual(back.tweaks, { "--play-accent": "#ff3b30", "--play-font-head": '"Anton", sans-serif' });
});

test("a link without tweaks stays short", () => {
    assert.equal(encodeShare({ style: "minimal", mode: "light", tweaks: {} }), "style=minimal&mode=light");
});

test("an unknown style is refused; a broken tweak blob is dropped but the style stands", () => {
    assert.equal(decodeShare("?style=nope", IDS), null);
    assert.equal(decodeShare("", IDS), null);
    const back = decodeShare("?style=minimal&mode=purple&t=%%%not-base64", IDS);
    assert.equal(back.style, "minimal");
    assert.equal(back.mode, null);
    assert.deepEqual(back.tweaks, {});
});

test("cleanTweaks keeps only short --play-* strings that can't load anything", () => {
    const clean = cleanTweaks({
        "--play-bg": "#fff",
        "--play-accent": "url(https://evil.example/x.png)",
        "--other": "#000",
        "--play-text": 12,
        "--play-muted": "x".repeat(200),
        "--play-border": "red; background: blue",
    });
    assert.deepEqual(clean, { "--play-bg": "#fff" });
    assert.deepEqual(cleanTweaks(null), {});
});
