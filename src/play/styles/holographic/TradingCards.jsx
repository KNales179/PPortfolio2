import { useEffect, useRef, useState } from "react";

import { usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import { projectFacts, sizedImage } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";
import { usePointerVars } from "../../kit/hooks";

import "@fontsource-variable/oswald/index.css";
import "@fontsource/rajdhani/500.css";
import "@fontsource/rajdhani/600.css";
import "@fontsource/rajdhani/700.css";
import "./cards.css";

// ============================================================
// TRADING CARDS (`holographic`): Ivhel Nales, Series 2026
// ============================================================
//
// Every project is a card: name, a TECH stat, art, a type banner,
// card text, a set number and a rarity mark. Status is rarity:
// finished work is a holo rare (gold frame, full foil), work in
// progress is uncommon (silver frame, foil on the art), plans are
// common (plain frame, no foil). The projects page is a binder of
// sleeves; home is a hand of cards; About is the player card.
//
// Signature: the foil and glare follow your pointer and the card
// tilts with it; on a phone, the foil follows the phone's tilt
// (iOS asks first). Cards flip over for their details.
// ============================================================

const RARITY = {
    complete: { name: "Holo rare", mark: "★", tone: "is-holo" },
    incomplete: { name: "Uncommon", mark: "◆", tone: "is-silver" },
    planned: { name: "Common", mark: "●", tone: "is-plain" },
};

const DECKS = [
    { id: "home", label: "Hand" },
    { id: "projects", label: "Binder" },
    { id: "certificates", label: "Badges" },
    { id: "about", label: "Player" },
    { id: "contact", label: "Trade" },
];

const pad3 = (n) => String(n).padStart(3, "0");


/* ---------- phone tilt drives the foil (Full tier, touch) ---------- */

function useDeviceTilt(rootRef, tier) {
    const [needsAsk, setNeedsAsk] = useState(false);
    const [granted, setGranted] = useState(false);

    useEffect(() => {
        if (tier !== "full" || typeof window === "undefined" || !("DeviceOrientationEvent" in window)) return undefined;
        if (!window.matchMedia?.("(pointer: coarse)").matches) return undefined;
        const ask = typeof window.DeviceOrientationEvent.requestPermission === "function";
        if (ask && !granted) {
            const timer = window.setTimeout(() => setNeedsAsk(true), 0);
            return () => window.clearTimeout(timer);
        }
        const onTilt = (event) => {
            const root = rootRef.current;
            if (!root || event.gamma === null || event.beta === null) return;
            const x = Math.min(1, Math.max(0, 0.5 + event.gamma / 50));
            const y = Math.min(1, Math.max(0, 0.5 + (event.beta - 40) / 50));
            root.style.setProperty("--tilt-x", x.toFixed(3));
            root.style.setProperty("--tilt-y", y.toFixed(3));
        };
        window.addEventListener("deviceorientation", onTilt);
        return () => window.removeEventListener("deviceorientation", onTilt);
    }, [rootRef, tier, granted]);

    const ask = async () => {
        try {
            const state = await window.DeviceOrientationEvent.requestPermission();
            setGranted(state === "granted");
        } finally {
            setNeedsAsk(false);
        }
    };

    return { needsAsk, ask };
}


/* ---------- a card ---------- */

function Card({ project, number, total, size = "" }) {
    const { tier } = usePlay();
    const facts = projectFacts(project);
    const rarity = RARITY[facts.statusKey];
    const tiltRef = useRef(null);
    const [flipped, setFlipped] = useState(false);
    usePointerVars(tiltRef, tier === "full");

    return (
        <div className={`tc-slot ${size}`.trim()}>
            <div ref={tiltRef} className={`tc-tilt ${rarity.tone}`} data-flipped={flipped ? "" : undefined}>
                <div className="tc-flipper">
                    <button
                        type="button"
                        className="tc-face tc-front"
                        onClick={() => setFlipped(true)}
                        aria-label={`${project.name}, ${rarity.name.toLowerCase()}, card ${number} of ${total}. Flip it over`}
                        inert={flipped ? true : undefined}
                    >
                        <span className="tc-top">
                            <span className="tc-name">{project.name}</span>
                            <span className="tc-stat">
                                <small>TECH</small>
                                {facts.techs.length}
                            </span>
                        </span>
                        <span className="tc-art">
                            {facts.cover ? <img src={sizedImage(facts.cover, 700)} alt="" loading="lazy" /> : <span className="tc-art-blank">Coming soon</span>}
                            <span className="tc-foil" aria-hidden="true" />
                        </span>
                        <span className="tc-type">{project.type}</span>
                        <span className="tc-text">
                            <span className="tc-text-main">{facts.summary}</span>
                            {facts.techs.length > 0 && (
                                <span className="tc-text-ability">
                                    <b>Built with</b> {facts.techs.slice(0, 3).join(" · ")}
                                </span>
                            )}
                        </span>
                        <span className="tc-bottom">
                            <span>
                                {pad3(number)}/{pad3(total)}
                            </span>
                            <span className="tc-rarity" title={rarity.name}>
                                {rarity.mark}
                            </span>
                            <span>IVHEL · S26</span>
                        </span>
                        <span className="tc-glare" aria-hidden="true" />
                    </button>

                    <div className="tc-face tc-back" inert={flipped ? undefined : true}>
                        <p className="tc-back-name">{project.name}</p>
                        <p className="tc-back-rarity">
                            {rarity.mark} {rarity.name} · {facts.statusLabel}
                        </p>
                        <dl className="tc-stats">
                            <div>
                                <dt>Tech</dt>
                                <dd>{facts.techs.length}</dd>
                            </div>
                            <div>
                                <dt>Screens</dt>
                                <dd>{facts.shots.length}</dd>
                            </div>
                            <div>
                                <dt>Notes</dt>
                                <dd>{facts.noteCount}</dd>
                            </div>
                        </dl>
                        <p className="tc-back-text">{facts.summary}</p>
                        {facts.techs.length > 0 && <p className="tc-back-techs">{facts.techs.join(" · ")}</p>}
                        {facts.links.length > 0 && (
                            <p className="tc-back-links">
                                {facts.links.map((link) => (
                                    <a key={link.kind} href={link.href} target="_blank" rel="noreferrer">
                                        {link.label} ↗
                                    </a>
                                ))}
                            </p>
                        )}
                        <button type="button" className="tc-flip-back" onClick={() => setFlipped(false)}>
                            Flip back
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}


/* ---------- decks ---------- */

function Hand() {
    const { content } = usePlay();
    const { hero, featured, projects, certificates, years, skills, journey, contacts } = content;
    const order = new Map(projects.map((project, index) => [project.id, index + 1]));
    const email = contacts.find((link) => String(link.href).startsWith("mailto:"));
    const RARITY = { complete: "Holo rare", incomplete: "Rare", planned: "Promo" };
    const hand = [featured.feature, featured.side, ...featured.row].filter(Boolean).slice(0, 5);
    const holo = projects.filter((project) => projectFacts(project).statusKey === "complete").length;

    return (
        <>
            <section className="tc-hero">
                <div className="tc-hero-text">
                    <h1>
                        <span>{hero.name}</span>
                        <span className="tc-series">Series {years ? years.last : ""}</span>
                    </h1>
                    <p>{hero.description}</p>
                    <dl className="tc-set">
                        <div>
                            <dt>Cards in the set</dt>
                            <dd>{projects.length}</dd>
                        </div>
                        <div>
                            <dt>Holo rares</dt>
                            <dd>{holo}</dd>
                        </div>
                        <div>
                            <dt>Badges</dt>
                            <dd>{certificates.length}</dd>
                        </div>
                    </dl>
                    <p className="tc-cta">
                        <PageLink to="projects">Open the binder →</PageLink>
                    </p>
                </div>
                <div className="tc-hand" style={{ "--n": hand.length }}>
                    {hand.map((project, index) => (
                        <div key={project.id} className="tc-hand-card" style={{ "--i": index - (hand.length - 1) / 2 }}>
                            <Card project={project} number={order.get(project.id)} total={projects.length} />
                        </div>
                    ))}
                </div>
            </section>

            <section className="tc-home-sec" aria-labelledby="tc-checklist">
                <h2 id="tc-checklist">Set checklist</h2>
                <ol className="tc-checklist">
                    {projects.map((project) => (
                        <li key={project.id}>
                            <PageLink to="projects">
                                <span className="tc-check-no">
                                    {String(order.get(project.id)).padStart(3, "0")}/{String(projects.length).padStart(3, "0")}
                                </span>
                                <b>{project.name}</b>
                                <span className="tc-check-type">{project.type}</span>
                                <span className={`tc-check-rarity is-${projectFacts(project).statusKey}`}>{RARITY[projectFacts(project).statusKey]}</span>
                            </PageLink>
                        </li>
                    ))}
                </ol>
            </section>

            <div className="tc-home-pair">
                {skills.length > 0 && (
                    <section className="tc-home-sec" aria-labelledby="tc-abilities-h">
                        <h2 id="tc-abilities-h">Abilities</h2>
                        <dl className="tc-abilities">
                            {skills.map((skill) => (
                                <div key={skill.id}>
                                    <dt>{skill.name}</dt>
                                    <dd>{skill.items.join(" · ")}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                )}
                {journey.length > 0 && (
                    <section className="tc-home-sec" aria-labelledby="tc-levels-h">
                        <h2 id="tc-levels-h">Level history</h2>
                        <ol className="tc-levels">
                            {journey.map((entry, index) => (
                                <li key={entry.id}>
                                    <span className="tc-lv">LV {index + 1}</span>
                                    <b>
                                        {entry.year} · {entry.title}
                                    </b>
                                    <p>{entry.description}</p>
                                </li>
                            ))}
                        </ol>
                    </section>
                )}
            </div>

            <section className="tc-home-sec tc-home-trade" aria-labelledby="tc-trade-h">
                <h2 id="tc-trade-h">Want to trade?</h2>
                <p>Send an offer; the reply comes by email.</p>
                <p className="tc-cta">
                    <PageLink to="contact">Make an offer →</PageLink>
                    {email && <a href={email.href}>{email.value || email.label}</a>}
                </p>
            </section>
        </>
    );
}

function Binder() {
    const { content } = usePlay();
    const total = content.projects.length;
    return (
        <>
            <header className="tc-head">
                <h1>The binder</h1>
                <p>
                    {total} cards in sleeves. Holo rares are finished, uncommons are in progress, commons are planned. Tap or press a card to flip it.
                </p>
            </header>
            <div className="tc-binder">
                <ul className="tc-pockets">
                    {content.projects.map((project, index) => (
                        <li key={project.id} className="tc-sleeve">
                            <Card project={project} number={index + 1} total={total} />
                        </li>
                    ))}
                </ul>
            </div>
        </>
    );
}

function Badges() {
    const { content } = usePlay();
    return (
        <>
            <header className="tc-head">
                <h1>Badges</h1>
                <p>Certificates earned along the way. Each badge links to where it can be checked.</p>
            </header>
            <ul className="tc-badges">
                {content.certificates.map((certificate, index) => (
                    <li key={certificate.id}>
                        <a className="tc-badge" href={certificate.verifyUrl || certificate.src} target="_blank" rel="noreferrer" aria-label={`${certificate.title}, by ${certificate.issuer}. Check it (opens a new tab)`}>
                            <span className="tc-badge-medal" aria-hidden="true">
                                {certificate.issuer.charAt(0)}
                            </span>
                            {certificate.src && <img src={certificate.src} alt="" loading="lazy" />}
                            <span className="tc-badge-text">
                                <b>{certificate.title}</b>
                                <span>
                                    {certificate.issuer} · badge {index + 1}
                                </span>
                                <span className="tc-badge-check">Verified ↗</span>
                            </span>
                        </a>
                    </li>
                ))}
            </ul>
            {content.awards.length > 0 && (
                <section className="tc-awards" aria-labelledby="tc-awards">
                    <h2 id="tc-awards">Achievements</h2>
                    <ul>
                        {content.awards.map((award) => (
                            <li key={award.id}>
                                <span className="tc-trophy" aria-hidden="true">★</span>
                                <b>{award.title}</b> <span>{award.category}</span>
                                <p>{award.description}</p>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
}

function Player() {
    const { content } = usePlay();
    const { hero, about, journey, skills, strengths, hobbies, photos } = content;

    return (
        <>
            <header className="tc-head">
                <h1>Player card</h1>
            </header>
            <div className="tc-player">
                <div className="tc-tilt is-holo tc-player-card" style={{ "--portrait": `url("${photos.portrait}")` }}>
                    <div className="tc-face tc-front is-static">
                        <span className="tc-top">
                            <span className="tc-name">{hero.name}</span>
                            <span className="tc-stat">
                                <small>LV</small>
                                {journey.length}
                            </span>
                        </span>
                        <span className="tc-art">
                            <img src={photos.portrait} alt={`Portrait of ${hero.name}`} />
                            <span className="tc-foil" aria-hidden="true" />
                        </span>
                        <span className="tc-type">{hero.role}</span>
                        <span className="tc-text">
                            <span className="tc-text-main">
                                <i>{about.title}</i>
                            </span>
                        </span>
                        <span className="tc-bottom">
                            <span>000/000</span>
                            <span className="tc-rarity">★</span>
                            <span>IVHEL · S26</span>
                        </span>
                    </div>
                </div>

                <div className="tc-player-text">
                    <p className="tc-lede">{about.description}</p>

                    <h2>Abilities</h2>
                    <dl className="tc-abilities">
                        {skills.map((skill) => (
                            <div key={skill.id}>
                                <dt>{skill.name}</dt>
                                <dd>{skill.items.join(" · ")}</dd>
                            </div>
                        ))}
                    </dl>

                    <h2>Traits</h2>
                    <ul className="tc-traits">
                        {strengths.map((strength) => (
                            <li key={strength.id}>
                                <b>{strength.title}</b>
                                <span>{strength.description}</span>
                            </li>
                        ))}
                    </ul>

                    <h2>Level history</h2>
                    <ol className="tc-levels">
                        {journey.map((entry, index) => (
                            <li key={entry.id}>
                                <span className="tc-lv">LV {index + 1}</span>
                                <b>
                                    {entry.year} · {entry.title}
                                </b>
                                <p>{entry.description}</p>
                            </li>
                        ))}
                    </ol>

                    {hobbies.length > 0 && (
                        <p className="tc-muted">
                            <b>Also collects:</b> {hobbies.map((hobby) => hobby.title).join(", ")}.
                        </p>
                    )}
                </div>
            </div>
        </>
    );
}

function Trade() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-holographic");

    return (
        <>
            <header className="tc-head">
                <h1>Trade with me</h1>
                <p>Make an offer: a project, a role, a question. Replies come by email.</p>
            </header>
            <div className="tc-trade">
                <form className="tc-offer" onSubmit={submit}>
                    <input {...trap} />
                    <p className="tc-offer-head">Trade offer</p>
                    <label>
                        <span>Your name</span>
                        <input name="name" autoComplete="name" required maxLength={200} value={form.name} onChange={set("name")} />
                    </label>
                    <label>
                        <span>Your email</span>
                        <input name="email" type="email" autoComplete="email" required maxLength={320} value={form.email} onChange={set("email")} />
                    </label>
                    <label>
                        <span>What's on the table</span>
                        <input name="subject" required maxLength={300} value={form.subject} onChange={set("subject")} />
                    </label>
                    <label>
                        <span>The offer</span>
                        <textarea name="message" required maxLength={8000} rows={5} value={form.message} onChange={set("message")} />
                    </label>
                    <div className="tc-send">
                        <button type="submit" disabled={sending}>
                            {sending ? "Sending…" : "Send the offer"}
                        </button>
                        <p role="status" aria-live="polite" className={status.type === "error" ? "is-error" : undefined}>
                            {status.text}
                        </p>
                    </div>
                </form>
                <div className="tc-channels">
                    <h2>Trade channels</h2>
                    <ul>
                        {content.contacts.map((link) => (
                            <li key={link.id}>
                                <span>{link.label}</span>
                                <a href={link.href} {...(String(link.href).startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })}>
                                    {link.value || link.label}
                                </a>
                            </li>
                        ))}
                        <li>
                            <span>Checklist</span>
                            <a href={content.resumeHref} download>
                                Résumé (PDF)
                            </a>
                        </li>
                    </ul>
                    {content.photos.contact && <img className="tc-snap" src={content.photos.contact} alt={`${content.hero.name} on a mountain summit`} loading="lazy" />}
                </div>
            </div>
        </>
    );
}


/* ---------- the set ---------- */

const PAGES = { home: Hand, projects: Binder, certificates: Badges, about: Player, contact: Trade };

function TradingCards({ page }) {
    const { tier, content } = usePlay();
    const rootRef = useRef(null);
    const { needsAsk, ask } = useDeviceTilt(rootRef, tier);
    const Page = PAGES[page] || Hand;

    return (
        <div ref={rootRef} className="tc">
            <header className="tc-bar">
                <PageLink to="home" className="tc-logo">
                    <span aria-hidden="true">★</span> IVHEL <small>Series 2026</small>
                </PageLink>
                <nav aria-label="Decks">
                    {DECKS.map((deck) => (
                        <PageLink key={deck.id} to={deck.id}>
                            {deck.label}
                        </PageLink>
                    ))}
                </nav>
            </header>
            {needsAsk && (
                <button type="button" className="tc-tilt-ask" onClick={ask}>
                    Tilt your phone to shimmer the foil
                </button>
            )}
            <main className="tc-main">
                <Page />
            </main>
            <footer className="tc-foot">
                <p>IVHEL · Series 2026 · Collect all {content.projects.length} cards.</p>
                <nav aria-label="Decks, again">
                    {DECKS.map((deck) => (
                        <PageLink key={deck.id} to={deck.id}>
                            {deck.label}
                        </PageLink>
                    ))}
                </nav>
            </footer>
        </div>
    );
}

export default TradingCards;
