import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { usePageHref, usePlay } from "../../kit/playContext";
import PageLink from "../../kit/PageLink";
import PlayDialog from "../../kit/PlayDialog";
import { projectFacts, sizedImage, splitSentences } from "../../kit/facts";
import { useContactForm } from "../../kit/useContactForm";
import { useInView } from "../../kit/hooks";

import "@fontsource/chakra-petch/400.css";
import "@fontsource/chakra-petch/600.css";
import "@fontsource/chakra-petch/700.css";
import "@fontsource/share-tech-mono/400.css";
import "./intercept.css";

// ============================================================
// INTERCEPT (`cyberpunk`): a pirate radio station, IVHEL 107.9
// ============================================================
//
// The nav is an FM tuning dial: each page is a station on the
// band. Tuning plays a burst of static, then the page decodes,
// its text scrambling into place. The home page shows the band
// as an SDR waterfall; projects are the station log, with signal
// strength from their status; certificates are QSL cards.
//
// Motion tiers: Full has static, decode and the live waterfall;
// Light decodes only (no canvas); None is plain text.
// ============================================================

const STATIONS = [
    { id: "home", freq: 88.1, label: "Broadcast" },
    { id: "projects", freq: 91.7, label: "Station log" },
    { id: "certificates", freq: 95.3, label: "QSL cards" },
    { id: "about", freq: 101.1, label: "Transcript" },
    { id: "contact", freq: 107.9, label: "Call in" },
];

const CALL_SIGN = "IVHEL 107.9";
const LOW = 88;
const HIGH = 108;
const SCALE = [88, 92, 96, 100, 104, 108];
const at = (freq) => `${((freq - LOW) / (HIGH - LOW)) * 100}%`;
// the waterfall shows a little past each end, so the edge stations are whole
const FALL_LOW = 87.4;
const FALL_HIGH = 108.6;
const atFall = (freq) => `${((freq - FALL_LOW) / (FALL_HIGH - FALL_LOW)) * 100}%`;
const stationFor = (page) => STATIONS.find((station) => station.id === page) || STATIONS[0];

// projects spread across the band on odd tenths, as FM stations sit
const logFreq = (index, count) => {
    const step = count > 1 ? Math.max(0.2, Math.floor((19.6 / (count - 1)) * 5) / 5) : 0;
    return (88.1 + index * step).toFixed(1);
};
const channelFreq = (index) => (88.9 + ((index * 3.6) % 18)).toFixed(1);

const BARS = { complete: 5, incomplete: 3, planned: 0 };
const STATE = { complete: "On air", incomplete: "Test transmission", planned: "Acquiring" };
const NOTE_TITLES = { learned: "What I learned", challenges: "Interference", technical: "How it works", reflection: "Host's note" };

const pad2 = (n) => String(n).padStart(2, "0");
const clock = (seconds) => `${pad2(Math.floor(seconds / 60))}:${pad2(seconds % 60)}`;
const words = (line) => String(line).split(/\s+/).filter(Boolean).length;


/* ---------- the decoder ---------- */

const GLYPHS = "▓▒░<>/\\|=+*#%&@$0123456789ABCDEF";
const scrambled = (value, from = 0, pick = (i) => GLYPHS[(i * 7 + 3) % GLYPHS.length]) => {
    let out = value.slice(0, from);
    for (let i = from; i < value.length; i += 1) {
        const char = value[i];
        out += char === " " || char === "\n" ? char : pick(i);
    }
    return out;
};

// Text that arrives scrambled and resolves left to right. Screen
// readers get the real text at once; the noise is hidden from them.
function Decode({ text, as: Tag = "span", className, id }) {
    const { tier } = usePlay();
    const value = String(text ?? "");
    const animate = tier !== "none" && value.length > 0;
    const [display, setDisplay] = useState(() => (animate ? scrambled(value) : null));

    useEffect(() => {
        if (!animate) {
            return undefined;
        }
        let frame = 0;
        const start = performance.now();
        const duration = Math.min(1100, 260 + value.length * 14);
        const step = (now) => {
            const progress = Math.min(1, (now - start) / duration);
            if (progress >= 1) {
                setDisplay(null);
                return;
            }
            const random = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
            setDisplay(scrambled(value, Math.floor(progress * value.length), random));
            frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [animate, value]);

    if (!animate || display === null) {
        return (
            <Tag className={className} id={id}>
                {value}
            </Tag>
        );
    }
    return (
        <Tag className={className} id={id}>
            <span className="ic-sr">{value}</span>
            <span aria-hidden="true">{display}</span>
        </Tag>
    );
}


/* ---------- static between stations ---------- */

// A short burst of noise whenever `signal` changes (Full only).
function StaticBurst({ signal, local = false }) {
    const { tier } = usePlay();
    const ref = useRef(null);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas || tier !== "full") {
            return undefined;
        }
        const context = canvas.getContext("2d");
        canvas.width = 160;
        canvas.height = 96;
        const image = context.createImageData(canvas.width, canvas.height);
        const start = performance.now();
        let frame = 0;
        canvas.dataset.on = "";
        const draw = (now) => {
            if (now - start > 420) {
                delete canvas.dataset.on;
                return;
            }
            const data = image.data;
            const tear = Math.floor(Math.random() * canvas.height);
            for (let i = 0; i < data.length; i += 4) {
                const row = Math.floor(i / 4 / canvas.width);
                const value = Math.abs(row - tear) < 3 ? 235 : Math.random() * 255;
                data[i] = value;
                data[i + 1] = value;
                data[i + 2] = value;
                data[i + 3] = 255;
            }
            context.putImageData(image, 0, 0);
            frame = requestAnimationFrame(draw);
        };
        frame = requestAnimationFrame(draw);
        return () => {
            cancelAnimationFrame(frame);
            delete canvas.dataset.on;
        };
    }, [signal, tier]);

    return <canvas ref={ref} className={`ic-static${local ? " is-local" : ""}`} aria-hidden="true" />;
}


/* ---------- the dial ---------- */

function Dial() {
    const { page } = usePlay();
    const [preview, setPreview] = useState(null);
    const listRef = useRef(null);
    const needle = preview ?? stationFor(page).freq;

    // arrows move along the band (focus and needle); Enter tunes in
    const onKeyDown = (event) => {
        const moves = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
        if (!(event.key in moves) && event.key !== "Home" && event.key !== "End") {
            return;
        }
        const links = [...listRef.current.querySelectorAll("a")];
        const index = links.indexOf(event.target);
        if (index < 0) {
            return;
        }
        event.preventDefault();
        const next = event.key === "Home" ? 0 : event.key === "End" ? links.length - 1 : (index + moves[event.key] + links.length) % links.length;
        links[next].focus();
    };

    return (
        <nav className="ic-dial" aria-label="Tuning dial">
            <div className="ic-track" style={{ "--needle": at(needle) }}>
                <div className="ic-scale" aria-hidden="true">
                    {SCALE.map((mark) => (
                        <span key={mark} className="ic-scale-n" style={{ "--at": at(mark) }}>
                            {mark}
                        </span>
                    ))}
                </div>
                <ol ref={listRef} className="ic-stations" onKeyDown={onKeyDown} onMouseLeave={() => setPreview(null)}>
                    {STATIONS.map((station) => (
                        <li key={station.id} style={{ "--at": at(station.freq) }}>
                            <PageLink
                                to={station.id}
                                onFocus={() => setPreview(station.freq)}
                                onBlur={() => setPreview(null)}
                                onMouseEnter={() => setPreview(station.freq)}
                            >
                                <span className="ic-station-f">{station.freq.toFixed(1)}</span>
                                <span className="ic-station-name">{station.label}</span>
                            </PageLink>
                        </li>
                    ))}
                </ol>
                <span className="ic-needle" aria-hidden="true" />
            </div>
        </nav>
    );
}


/* ---------- the waterfall ---------- */

const STOPS = [
    [0, [4, 8, 26]],
    [0.3, [10, 42, 132]],
    [0.55, [0, 168, 204]],
    [0.78, [245, 208, 0]],
    [1, [255, 59, 48]],
];
const PALETTE = (() => {
    const out = new Uint8ClampedArray(256 * 3);
    for (let i = 0; i < 256; i += 1) {
        const t = i / 255;
        let k = 0;
        while (k < STOPS.length - 2 && t > STOPS[k + 1][0]) k += 1;
        const [t0, c0] = STOPS[k];
        const [t1, c1] = STOPS[k + 1];
        const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
        for (let j = 0; j < 3; j += 1) out[i * 3 + j] = c0[j] + (c1[j] - c0[j]) * u;
    }
    return out;
})();

// the band drawn without motion, for Light and None
const stillBand = (tuned) =>
    `linear-gradient(90deg, ${STATIONS.map((station) => {
        const p = ((station.freq - FALL_LOW) / (FALL_HIGH - FALL_LOW)) * 100;
        const strong = station.freq === tuned;
        const w = strong ? 1.5 : 0.8;
        return `transparent ${p - w}%, ${strong ? "#ffd000" : "#00a8cc"} ${p}%, transparent ${p + w}%`;
    }).join(", ")}), repeating-linear-gradient(180deg, rgb(255 255 255 / 0.04) 0 1px, transparent 1px 3px), linear-gradient(#0a2a84, #04081a)`;

function Waterfall() {
    const { page, tier } = usePlay();
    const boxRef = useRef(null);
    const canvasRef = useRef(null);
    const visible = useInView(boxRef, { once: false, margin: "0px" });
    const [held, setHeld] = useState(false);
    const live = tier === "full";
    const tuned = stationFor(page).freq;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!live || !canvas) {
            return undefined;
        }
        const width = 480;
        const height = 120;
        const context = canvas.getContext("2d");
        const row = context.createImageData(width, 1);
        const line = (time) => {
            const data = row.data;
            for (let x = 0; x < width; x += 1) {
                const freq = FALL_LOW + ((FALL_HIGH - FALL_LOW) * x) / width;
                let level = 0.05 + Math.random() * 0.16;
                for (const station of STATIONS) {
                    const strong = station.freq === tuned;
                    const spread = strong ? 0.42 : 0.24;
                    const shape = Math.exp(-(((freq - station.freq) / spread) ** 2));
                    level += shape * (strong ? 0.8 + 0.2 * Math.sin(time / 130 + x * 0.35) : 0.38 + Math.random() * 0.2);
                }
                const index = Math.max(0, Math.min(255, Math.round(level * 255))) * 3;
                data[x * 4] = PALETTE[index];
                data[x * 4 + 1] = PALETTE[index + 1];
                data[x * 4 + 2] = PALETTE[index + 2];
                data[x * 4 + 3] = 255;
            }
        };
        if (canvas.width !== width) {
            canvas.width = width;
            canvas.height = height;
            for (let y = height - 1; y >= 0; y -= 1) {
                line(y * 50);
                context.putImageData(row, 0, y);
            }
        }
        if (held || !visible) {
            return undefined;
        }
        let frame = 0;
        let last = 0;
        const tick = (now) => {
            frame = requestAnimationFrame(tick);
            if (now - last < 50) {
                return;
            }
            last = now;
            context.drawImage(canvas, 0, 0, width, height - 1, 0, 1, width, height - 1);
            line(now);
            context.putImageData(row, 0, 0);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [live, held, visible, tuned]);

    return (
        <figure ref={boxRef} className="ic-fall">
            <div className="ic-fall-screen">
                {live ? (
                    <canvas ref={canvasRef} className="ic-fall-canvas" aria-hidden="true" />
                ) : (
                    <span className="ic-fall-still" style={{ background: stillBand(tuned) }} aria-hidden="true" />
                )}
                {live && (
                    <button type="button" className="ic-hold" aria-pressed={held} onClick={() => setHeld((value) => !value)}>
                        {held ? "Resume" : "Hold"}
                    </button>
                )}
            </div>
            <div className="ic-fall-axis" aria-hidden="true">
                {SCALE.map((mark) => (
                    <span key={mark} style={{ "--at": atFall(mark) }}>
                        {mark}
                    </span>
                ))}
            </div>
            <figcaption>The band from 88 to 108 MHz. Each trace is a page of this station; the brightest is where you are tuned.</figcaption>
        </figure>
    );
}


/* ---------- pieces ---------- */

function Signal({ statusKey }) {
    const lit = BARS[statusKey] ?? 0;
    return (
        <span className="ic-signal" role="img" aria-label={lit ? `Signal ${lit} of 5` : "No signal yet"}>
            {[1, 2, 3, 4, 5].map((bar) => (
                <span key={bar} data-lit={bar <= lit ? "" : undefined} />
            ))}
        </span>
    );
}

function LogLine({ project, freq }) {
    const facts = projectFacts(project);
    return (
        <>
            <span className="ic-log-f">{freq}</span>
            <span className="ic-log-name">
                <b>{project.name}</b>
                <span>{project.type}</span>
            </span>
            <Signal statusKey={facts.statusKey} />
            <span className="ic-log-state">{STATE[facts.statusKey]}</span>
        </>
    );
}

function Legend() {
    return (
        <p className="ic-legend">
            <span>On air: finished</span>
            <span>Test transmission: in progress</span>
            <span>Acquiring: planned</span>
        </p>
    );
}


// the journey, read out with timestamps by year
function Years({ journey }) {
    return (
        <ol className="ic-transcript is-years">
            {journey.map((entry) => (
                <li key={entry.id}>
                    <span className="ic-ts">[{entry.year}]</span>
                    <span>
                        <b>{entry.title}.</b> {entry.description}
                    </span>
                </li>
            ))}
        </ol>
    );
}

// the skills, as the studio's gear
function Studio({ skills }) {
    return (
        <ul className="ic-gear">
            {skills.map((skill) => (
                <li key={skill.id}>
                    <b>{skill.name}</b>
                    <span>{skill.items.join(" · ")}</span>
                </li>
            ))}
        </ul>
    );
}


/* ---------- pages ---------- */

function Broadcast({ freqs }) {
    const { content } = usePlay();
    const href = usePageHref();
    const { hero, bio, featured, skills, journey, contacts } = content;
    const picks = [featured.feature, featured.side, ...featured.row].filter(Boolean);
    const rest = featured.also.filter(Boolean);
    const email = contacts.find((link) => String(link.href).startsWith("mailto:"));

    return (
        <>
            <section className="ic-air" aria-labelledby="ic-name">
                <Decode as="h1" id="ic-name" className="ic-name" text={hero.name} />
                <p className="ic-role">{hero.role}</p>
                <Decode as="p" className="ic-lede" text={hero.description} />
                {bio && <p className="ic-muted">{bio}</p>}
            </section>

            <Waterfall />

            <section className="ic-block" aria-labelledby="ic-next">
                <h2 id="ic-next">Coming up on the log</h2>
                <ol className="ic-log">
                    {picks.map((project) => (
                        <li key={project.id} className={`is-${projectFacts(project).statusKey}`}>
                            <Link className="ic-log-row" to={href("projects", { p: project.slug })}>
                                <LogLine project={project} freq={freqs.get(project.id)} />
                            </Link>
                        </li>
                    ))}
                </ol>
                {rest.length > 0 && (
                    <p className="ic-also">
                        <b>Also on the band</b>
                        {rest.map((project) => (
                            <Link key={project.id} to={href("projects", { p: project.slug })}>
                                <span className="ic-also-f">{freqs.get(project.id)}</span> {project.name}
                            </Link>
                        ))}
                    </p>
                )}
                <p className="ic-more">
                    <PageLink to="projects">The whole station log →</PageLink>
                </p>
            </section>

            <div className="ic-split">
                {skills.length > 0 && (
                    <section className="ic-block" aria-labelledby="ic-studio-h">
                        <h2 id="ic-studio-h">In the studio</h2>
                        <Studio skills={skills} />
                    </section>
                )}
                {journey.length > 0 && (
                    <section className="ic-block" aria-labelledby="ic-years-h">
                        <h2 id="ic-years-h">Previously on {CALL_SIGN}</h2>
                        <Years journey={journey} />
                    </section>
                )}
            </div>

            <section className="ic-block ic-line" aria-labelledby="ic-line-h">
                <h2 id="ic-line-h">Call in to the show</h2>
                <p className="ic-muted">Leave a message for the host; the reply comes by email.</p>
                <p className="ic-line-ways">
                    <PageLink to="contact" className="ic-line-call">
                        Call in →
                    </PageLink>
                    {email && <a href={email.href}>{email.value || email.label}</a>}
                    <span className="ic-onair">
                        <span className="ic-lamp" aria-hidden="true" />
                        Lines open
                    </span>
                </p>
            </section>
        </>
    );
}

function StationLog({ freqs, onTune }) {
    const { content } = usePlay();
    return (
        <section className="ic-block" aria-labelledby="ic-log-h">
            <Decode as="h1" id="ic-log-h" text="Station log" />
            <p className="ic-muted">{content.projects.length} stations on the band. Tune in to one for the full transmission.</p>
            <Legend />
            <ol className="ic-log">
                {content.projects.map((project) => (
                    <li key={project.id} className={`is-${projectFacts(project).statusKey}`}>
                        <button type="button" className="ic-log-row" onClick={() => onTune(project)} aria-label={`${project.name}: tune in`}>
                            <LogLine project={project} freq={freqs.get(project.id)} />
                        </button>
                    </li>
                ))}
            </ol>
        </section>
    );
}

function Receiver({ project, freq, onClose }) {
    const facts = projectFacts(project);
    const [view, setView] = useState(0);
    const shots = facts.shots;
    const transcript = facts.sections.flatMap((section) => section.texts);

    return (
        <div className="ic-rx">
            <div className="ic-rx-screen">
                {shots.length ? (
                    <img src={sizedImage(shots[view], 1400)} alt={`${project.name}, picture ${view + 1} of ${shots.length}`} />
                ) : (
                    <p className="ic-rx-none">No picture on this frequency yet.</p>
                )}
                {shots.length > 1 && (
                    <p className="ic-rx-nav">
                        <button type="button" onClick={() => setView((view - 1 + shots.length) % shots.length)} aria-label="Previous picture">
                            ◀
                        </button>
                        <span>
                            {view + 1} / {shots.length}
                        </span>
                        <button type="button" onClick={() => setView((view + 1) % shots.length)} aria-label="Next picture">
                            ▶
                        </button>
                    </p>
                )}
                <StaticBurst signal={project.id} local />
            </div>
            <div className="ic-rx-text">
                <Decode as="h2" text={project.name} />
                <p className="ic-rx-freq">
                    {freq} MHz · {project.type}
                </p>
                <p className="ic-rx-signal">
                    <Signal statusKey={facts.statusKey} /> {STATE[facts.statusKey]}
                </p>
                <Decode as="p" className="ic-lede" text={facts.summary} />
                {transcript.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                ))}
                {Object.entries(NOTE_TITLES).map(
                    ([kind, title]) =>
                        facts.notes[kind].length > 0 && (
                            <section key={kind}>
                                <h3>{title}</h3>
                                {facts.notes[kind].map((note, index) => (
                                    <p key={index}>{note}</p>
                                ))}
                            </section>
                        ),
                )}
                {facts.techs.length > 0 && (
                    <p className="ic-built">
                        <b>Built with</b> {facts.techs.join(" · ")}
                    </p>
                )}
                {facts.links.length > 0 && (
                    <p className="ic-links">
                        {facts.links.map((link) => (
                            <a key={link.kind} href={link.href} target="_blank" rel="noreferrer">
                                {link.label} ↗
                            </a>
                        ))}
                    </p>
                )}
            </div>
            <button type="button" className="ic-close" onClick={onClose}>
                Tune out
            </button>
        </div>
    );
}

function QslCards() {
    const { content } = usePlay();
    return (
        <section className="ic-block" aria-labelledby="ic-qsl-h">
            <Decode as="h1" id="ic-qsl-h" text="QSL cards" />
            <p className="ic-muted ic-intro">Radio operators mail a QSL card to confirm a contact. These confirm what I have studied, and each one can be checked at its source.</p>
            <ul className="ic-qsls">
                {content.certificates.map((certificate, index) => (
                    <li key={certificate.id} className="ic-qsl">
                        {certificate.src && <img className="ic-qsl-img" src={certificate.src} alt={`${certificate.title} certificate`} loading="lazy" />}
                        <div className="ic-qsl-data">
                            <p className="ic-qsl-call">{certificate.issuer}</p>
                            <dl>
                                <div>
                                    <dt>To radio</dt>
                                    <dd>IVHEL 107.9</dd>
                                </div>
                                <div>
                                    <dt>Confirming</dt>
                                    <dd>{certificate.title}</dd>
                                </div>
                                <div>
                                    <dt>Card</dt>
                                    <dd>No. {pad2(index + 1)}</dd>
                                </div>
                            </dl>
                            <p className="ic-stamp">Confirmed</p>
                            {certificate.verifyUrl && (
                                <a className="ic-qsl-verify" href={certificate.verifyUrl} target="_blank" rel="noreferrer">
                                    Verify at the source ↗
                                </a>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function Transcript() {
    const { content } = usePlay();
    const { hero, about, journey, skills, awards, hobbies, photos } = content;
    const lines = [about.title, ...splitSentences(about.description)].filter(Boolean);
    // timestamps from reading time at 150 words a minute
    const stamped = lines.reduce((list, line) => {
        const start = list.length ? list[list.length - 1].end : 0;
        return [...list, { line, start, end: start + Math.max(2, Math.round((words(line) / 150) * 60)) }];
    }, []);

    return (
        <section className="ic-block ic-about" aria-labelledby="ic-about-h">
            <figure className="ic-host">
                <span className="ic-host-frame">
                    <img src={photos.portrait} alt={`Portrait of ${hero.name}`} />
                </span>
                <figcaption>Your host, {hero.name}</figcaption>
            </figure>
            <div className="ic-about-text">
                <Decode as="h1" id="ic-about-h" text="Transcript" />
                <p className="ic-muted">The host's segment, as it went out.</p>
                <ol className="ic-transcript">
                    {stamped.map(({ line, start }, index) => (
                        <li key={index}>
                            <span className="ic-ts">[{clock(start)}]</span>
                            <span className="ic-speaker">HOST</span>
                            <span>{line}</span>
                        </li>
                    ))}
                </ol>
                {journey.length > 0 && (
                    <>
                        <h2>Segment two: the years</h2>
                        <Years journey={journey} />
                    </>
                )}
                {skills.length > 0 && (
                    <>
                        <h2>In the studio</h2>
                        <Studio skills={skills} />
                    </>
                )}
                {awards.length > 0 && (
                    <>
                        <h2>Shout-outs</h2>
                        <ul className="ic-gear">
                            {awards.map((award) => (
                                <li key={award.id}>
                                    <b>{award.title}</b>
                                    <span>{award.category || award.description}</span>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
                {hobbies.length > 0 && (
                    <p className="ic-muted">
                        <b>Off air:</b> {hobbies.map((hobby) => hobby.title).join(", ")}.
                    </p>
                )}
            </div>
        </section>
    );
}

function CallIn() {
    const { content } = usePlay();
    const { form, set, submit, sending, status, trap } = useContactForm("play-cyberpunk");

    return (
        <section className="ic-block" aria-labelledby="ic-call-h">
            <Decode as="h1" id="ic-call-h" text="Call in to the show" />
            <p className="ic-muted ic-intro">The line is open. Leave a message for the host; the reply comes by email.</p>
            <div className="ic-call">
                <form className="ic-console" onSubmit={submit}>
                    <input {...trap} />
                    {[
                        ["name", "Caller", "name", "text"],
                        ["email", "Callback email", "email", "email"],
                        ["subject", "Topic", "off", "text"],
                    ].map(([key, label, auto, type]) => (
                        <label key={key}>
                            <span>{label}</span>
                            <input name={key} type={type} autoComplete={auto} required maxLength={key === "email" ? 320 : 300} value={form[key]} onChange={set(key)} />
                        </label>
                    ))}
                    <label>
                        <span>Your message</span>
                        <textarea name="message" required maxLength={8000} rows={6} value={form.message} onChange={set("message")} />
                    </label>
                    <div className="ic-send">
                        <button type="submit" disabled={sending}>
                            <span className="ic-lamp" aria-hidden="true" />
                            {sending ? "Transmitting…" : "Go on air"}
                        </button>
                        <p role="status" aria-live="polite">
                            {status.text}
                        </p>
                    </div>
                </form>
                <div className="ic-channels">
                    <h2>Channels</h2>
                    <ul>
                        {content.contacts.map((link, index) => (
                            <li key={link.id}>
                                <span className="ic-ch-f">{channelFreq(index)}</span>
                                <b>{link.label}</b>
                                <a href={link.href} {...(String(link.href).startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })}>
                                    {link.value || link.label}
                                </a>
                            </li>
                        ))}
                        <li>
                            <span className="ic-ch-f">PDF</span>
                            <b>Station kit</b>
                            <a href={content.resumeHref} download>
                                Résumé
                            </a>
                        </li>
                    </ul>
                    {content.photos.contact && (
                        <figure className="ic-remote">
                            <img src={content.photos.contact} alt={`${content.hero.name} on a mountain summit`} loading="lazy" />
                            <figcaption>Remote broadcast</figcaption>
                        </figure>
                    )}
                </div>
            </div>
        </section>
    );
}


const PAGES = { home: Broadcast, projects: StationLog, certificates: QslCards, about: Transcript, contact: CallIn };

function Intercept({ page }) {
    const { content } = usePlay();
    const [params] = useSearchParams();
    const [open, setOpen] = useState(() => (page === "projects" ? content.projects.find((project) => project.slug === params.get("p")) || null : null));
    const close = useCallback(() => setOpen(null), []);
    const freqs = new Map(content.projects.map((project, index) => [project.id, logFreq(index, content.projects.length)]));
    const Page = PAGES[page] || Broadcast;

    return (
        <div className="ic">
            <header className="ic-top">
                <PageLink to="home" className="ic-call-sign" aria-label="IVHEL 107.9, home">
                    IVHEL<span>107.9 FM</span>
                </PageLink>
                <p className="ic-onair">
                    <span className="ic-lamp" aria-hidden="true" />
                    On air
                </p>
            </header>
            <Dial />
            <main className="ic-main">
                <Page freqs={freqs} onTune={setOpen} />
            </main>
            <footer className="ic-foot">
                <p>
                    IVHEL 107.9 · {content.hero.name} · Thanks for listening.
                </p>
            </footer>
            <StaticBurst signal={page} />
            <PlayDialog open={Boolean(open)} onClose={close} label={open ? `${open.name}, tuned in` : "Receiver"} className="ic-dialog">
                {open && <Receiver project={open} freq={freqs.get(open.id)} onClose={close} />}
            </PlayDialog>
        </div>
    );
}

export default Intercept;
