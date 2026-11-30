import { useState } from "react";

import { sendContactMessage } from "../../services/contactApi";
import { trackInteraction } from "../../analytics/track";

// ============================================================
// PLAY KIT: the contact form's behaviour, shared by every style
// ============================================================
//
// Same fields, honeypot and service as the main site's form.
// A style only draws it. `submit` resolves true when the message
// went, so a style can play its own "sent" moment.
// ============================================================

const EMPTY = { name: "", email: "", subject: "", message: "", company: "" };

export const useContactForm = (source) => {
    const [form, setForm] = useState(EMPTY);
    const [sending, setSending] = useState(false);
    const [status, setStatus] = useState({ type: "", text: "" });

    const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

    const submit = async (event) => {
        event?.preventDefault();
        if (sending) {
            return false;
        }
        setSending(true);
        setStatus({ type: "", text: "" });
        try {
            await sendContactMessage(form);
            trackInteraction("CONTACT_FORM_SUBMITTED", source);
            setForm(EMPTY);
            setStatus({ type: "ok", text: "Message sent. I'll get back to you soon." });
            return true;
        } catch (error) {
            setStatus({
                type: "error",
                text: error?.message || "It didn't send. Check your connection and try again.",
            });
            return false;
        } finally {
            setSending(false);
        }
    };

    // the honeypot every style renders, hidden from people
    const trap = {
        className: "pw-trap",
        type: "text",
        name: "company",
        tabIndex: -1,
        autoComplete: "off",
        "aria-hidden": true,
        value: form.company,
        onChange: set("company"),
    };

    return { form, set, submit, sending, status, trap };
};
