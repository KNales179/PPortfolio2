import { useEffect, useLayoutEffect, useRef, useState } from "react";

import EyeBell from "./EyeBell";
import { followEye, ring, ringNav } from "./bellMotion";
import { showcase } from "./bellPlays";
import { onIntroReveal } from "./intro";
import { getTier } from "./tier";
import { sendContactMessage } from "../services/contactApi";
import { trackInteraction } from "../analytics/track";

// ============================================================
// CONTACT BAND (loud, violet): "Say hi.", the bell, then the
// real message form. In the Full tier the bell plays its four
// animations in a loop (open, rest, close), like Resolve's
// sign-in logo: only while it is on screen and the tab is visible.
// Clicking the bell pauses it (the cursor tag says Pause / Play).
// ============================================================

const EMPTY = { name: "", email: "", subject: "", message: "", company: "" };

const ripple = (button, event) => {
    if (getTier() === "none") return;
    const box = button.getBoundingClientRect();
    const x = event.clientX ? event.clientX - box.left : box.width / 2;
    const y = event.clientY ? event.clientY - box.top : box.height / 2;
    for (let i = 0; i < 3; i += 1) {
        const circle = document.createElement("span");
        circle.className = "h-ripple";
        circle.style.setProperty("--x", `${x}px`);
        circle.style.setProperty("--y", `${y}px`);
        circle.style.animationDelay = `${i * 0.13}s`;
        circle.addEventListener("animationend", () => circle.remove());
        button.appendChild(circle);
    }
};


function ContactBand({ as: Heading = "h2", source = "home-contact" }) {
    const bellRef = useRef(null);
    const nameRef = useRef(null);
    const [form, setForm] = useState(EMPTY);
    const [sending, setSending] = useState(false);
    const [status, setStatus] = useState({ type: "", text: "" });

    const hostRef = useRef(null);
    const codeRef = useRef(null);
    const loopRef = useRef(null);
    const syncRef = useRef(null);
    const pausedRef = useRef(false);
    const [looping] = useState(() => getTier() === "full" && typeof IntersectionObserver !== "undefined");
    const [paused, setPaused] = useState(false);

    // the big bell watches you too (Full tier, mouse only)
    useEffect(() => followEye(bellRef.current), []);

    // the loop: runs only while the bell is on screen, the tab is visible and nobody paused it
    useLayoutEffect(() => {
        const svg = bellRef.current;
        if (!looping || !svg) return undefined;
        const loop = showcase(svg, { pre: codeRef.current, host: hostRef.current });
        loopRef.current = loop;
        let inView = false;
        const sync = () => {
            if (inView && !document.hidden && !pausedRef.current) loop.play();
            else loop.pause();
        };
        syncRef.current = sync;
        let watch = null;
        const stopWaiting = onIntroReveal(() => {
            watch = new IntersectionObserver((entries) => {
                inView = entries.some((entry) => entry.isIntersecting);
                sync();
            }, { threshold: 0.3 });
            watch.observe(svg);
        });
        document.addEventListener("visibilitychange", sync);
        return () => {
            stopWaiting();
            watch?.disconnect();
            document.removeEventListener("visibilitychange", sync);
            loop.kill();
            loopRef.current = null;
            syncRef.current = null;
        };
    }, [looping]);

    const togglePause = () => {
        pausedRef.current = !pausedRef.current;
        setPaused(pausedRef.current);
        syncRef.current?.();
    };

    // with the loop running, the bell rings only while it rests between animations
    const ringBig = () => {
        if (loopRef.current) loopRef.current.ring();
        else ring(bellRef.current);
    };

    const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

    const ringTheBell = (event) => {
        ringBig();
        ringNav();
        ripple(event.currentTarget, event);
        window.setTimeout(() => nameRef.current?.focus(), 650);
    };

    const submit = async (event) => {
        event.preventDefault();
        setSending(true);
        setStatus({ type: "", text: "" });
        try {
            await sendContactMessage(form);
            trackInteraction("CONTACT_FORM_SUBMITTED", source);
            setForm(EMPTY);
            setStatus({ type: "ok", text: "Message sent. I'll get back to you soon." });
            ringBig();
        } catch (error) {
            setStatus({
                type: "error",
                text: error?.message || "It didn't send. Check your connection and try again.",
            });
        } finally {
            setSending(false);
        }
    };

    return (
        <section className="h-band h-contact" id="contact" aria-labelledby="contact-title">
            <div className="ib-wrap">
                <div className="ib-g12 h-contact-g">
                    <div className="h-contact-text">
                        <Heading id="contact-title">Say hi<span className="h-dot">.</span></Heading>
                        <p>Have a project or a role in mind? Ring the bell and send a message.</p>
                        <div className="h-acts">
                            <button type="button" className="ib-btn" onClick={ringTheBell}>
                                Ring the bell
                            </button>
                        </div>
                    </div>
                    <div className="h-big-bell">
                        {looping ? (
                            <button
                                ref={hostRef}
                                type="button"
                                className="ib-bell-host h-bell-btn"
                                aria-pressed={paused}
                                aria-label={paused ? "Play the bell animation" : "Pause the bell animation"}
                                data-tag={paused ? "Play" : "Pause"}
                                onClick={togglePause}
                            >
                                <EyeBell ref={bellRef} guides outline glitch />
                                <pre ref={codeRef} className="ib-code ib-bell-code" aria-hidden="true" />
                            </button>
                        ) : (
                            <div
                                className="ib-bell-host"
                                onPointerEnter={(event) => {
                                    if (event.pointerType === "mouse") ring(bellRef.current);
                                }}
                            >
                                <EyeBell ref={bellRef} />
                            </div>
                        )}
                    </div>

                    <form className="h-form" onSubmit={submit}>
                        <input
                            className="h-trap"
                            type="text"
                            name="company"
                            tabIndex={-1}
                            autoComplete="off"
                            aria-hidden="true"
                            value={form.company}
                            onChange={set("company")}
                        />
                        <div className="h-field">
                            <label htmlFor="h-name">Name</label>
                            <input id="h-name" ref={nameRef} name="name" autoComplete="name" required maxLength={200} value={form.name} onChange={set("name")} />
                        </div>
                        <div className="h-field">
                            <label htmlFor="h-email">Email</label>
                            <input id="h-email" name="email" type="email" autoComplete="email" required maxLength={320} value={form.email} onChange={set("email")} />
                        </div>
                        <div className="h-field full">
                            <label htmlFor="h-subject">Subject</label>
                            <input id="h-subject" name="subject" required maxLength={300} value={form.subject} onChange={set("subject")} />
                        </div>
                        <div className="h-field full">
                            <label htmlFor="h-message">Message</label>
                            <textarea id="h-message" name="message" required maxLength={8000} value={form.message} onChange={set("message")} />
                        </div>
                        <div className="h-send full">
                            <button type="submit" className="ib-btn" disabled={sending}>
                                {sending ? "Sending…" : "Send message"}
                            </button>
                            <p className="h-status" role="status" aria-live="polite">{status.text}</p>
                        </div>
                    </form>
                </div>
            </div>
        </section>
    );
}

export default ContactBand;
