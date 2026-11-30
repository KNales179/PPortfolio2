import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { usePageHref, usePlay } from "../../kit/playContext";
import { projectFacts } from "../../kit/facts";
import { complete, run } from "./shell";

// ============================================================
// MAN PAGE: the pager line, the shell and the search
// ============================================================
//
// The bottom line is less(1)'s status line: "Manual page
// ivhel(1) line 12/96". While the page has focus, less's keys
// work: / searches (matches light up), : or q opens a prompt,
// h shows help, j k g G d u move. Keys only act while the page
// itself has focus, so they never fight assistive tech
// (WCAG 2.1.4). The prompt is a small shell (shell.js) with tab
// completion and history.
// ============================================================

const promptFor = (page) => `ivhel@portfolio:~${page === "home" ? "" : `/${page}`}$`;

const welcome = {
    id: "welcome",
    lines: [
        ["Type ", { text: "help", cmd: "help" }, ", or try ", { text: "ls projects", cmd: "ls projects" }, ", ", { text: "open fico", cmd: "open fico" }, ", ", { text: "cd about", cmd: "cd about" }, "."],
        "Tab completes. Up and Down walk your history. Esc returns to the page.",
    ],
};

let serial = 0;
const nextId = () => {
    serial += 1;
    return `e${serial}`;
};


// Finds every match of `term` in the page and paints it with the
// CSS Custom Highlight API (where supported).
const findAll = (root, term) => {
    const ranges = [];
    if (!root || !term) return ranges;
    const needle = term.toLowerCase();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => (node.parentElement?.closest(".sr") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    while (walker.nextNode()) {
        const node = walker.currentNode;
        const hay = node.data.toLowerCase();
        let at = hay.indexOf(needle);
        while (at !== -1) {
            const range = new Range();
            range.setStart(node, at);
            range.setEnd(node, at + needle.length);
            ranges.push(range);
            at = hay.indexOf(needle, at + needle.length);
        }
    }
    return ranges;
};

const canHighlight = () => typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight !== "undefined";

const paint = (ranges, current) => {
    if (!canHighlight()) return;
    CSS.highlights.delete("mp-find");
    CSS.highlights.delete("mp-find-now");
    if (ranges.length) CSS.highlights.set("mp-find", new Highlight(...ranges));
    if (ranges[current]) CSS.highlights.set("mp-find-now", new Highlight(ranges[current]));
};


function Part({ part, onRun }) {
    const href = usePageHref();
    if (typeof part === "string") return part;
    if (part.cmd) {
        return (
            <button type="button" className="mp-cmd" onClick={() => onRun(part.cmd)}>
                {part.text}
            </button>
        );
    }
    if (part.to) {
        return <Link to={href(part.to.page, part.to.project ? { p: part.to.project } : {})}>{part.text}</Link>;
    }
    return (
        <a href={part.href} target={part.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
            {part.text}
        </a>
    );
}


function Pager({ articleRef, title }) {
    const { content, page, toggleMode, setMode } = usePlay();
    const href = usePageHref();
    const navigate = useNavigate();

    const [view, setView] = useState("status"); // status | shell | search
    const [line, setLine] = useState("");
    const [log, setLog] = useState([welcome]);
    const [history, setHistory] = useState([]);
    const [cursor, setCursor] = useState(-1);
    const [term, setTerm] = useState("");
    const [found, setFound] = useState({ count: 0, at: -1 });
    const [pos, setPos] = useState({ line: 1, total: 1, end: false });

    const inputRef = useRef(null);
    const searchRef = useRef(null);
    const logRef = useRef(null);
    const rangesRef = useRef([]);

    const projects = useMemo(
        () => content.projects.map((project) => ({ slug: project.slug, name: project.name, type: project.type, statusKey: projectFacts(project).statusKey })),
        [content.projects],
    );

    const lineHeight = useCallback(() => {
        const article = articleRef.current;
        return (article && parseFloat(getComputedStyle(article).lineHeight)) || 24;
    }, [articleRef]);

    // the less status line follows the scroll
    useEffect(() => {
        let frame = 0;
        const measure = () => {
            frame = 0;
            const lh = lineHeight();
            const height = document.documentElement.scrollHeight;
            const total = Math.max(1, Math.round(height / lh));
            const at = Math.min(total, Math.round(window.scrollY / lh) + 1);
            const end = window.innerHeight + window.scrollY >= height - 4;
            setPos((last) => (last.line === at && last.total === total && last.end === end ? last : { line: at, total, end }));
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(measure);
        };
        measure();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, [lineHeight, page, title]);

    const close = useCallback(() => {
        setView("status");
        paint([], -1);
        rangesRef.current = [];
        setTerm("");
        setFound({ count: 0, at: -1 });
        requestAnimationFrame(() => articleRef.current?.focus({ preventScroll: true }));
    }, [articleRef]);

    const exec = useCallback(
        (input) => {
            const typed = input.trim();
            const nextHistory = typed ? [...history, typed] : history;
            const ctx = {
                page,
                projects,
                certificates: content.certificates,
                contacts: content.contacts,
                about: content.about,
                history: nextHistory,
            };
            const { lines, action } = run(input, ctx);
            setHistory(nextHistory);
            setCursor(-1);
            setLine("");

            if (action?.type === "clear") {
                setLog([]);
                return;
            }
            setLog((current) => [...current, { id: nextId(), prompt: promptFor(page), input, lines }].slice(-60));

            if (action?.type === "navigate") {
                navigate(href(action.page, action.project ? { p: action.project } : {}));
            } else if (action?.type === "mode") {
                if (action.mode === "toggle") toggleMode();
                else setMode(action.mode);
            } else if (action?.type === "close") {
                close();
            }
        },
        [history, page, projects, content, navigate, href, toggleMode, setMode, close],
    );

    const openShell = useCallback((command) => {
        setView("shell");
        if (command) exec(command);
        requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    }, [exec]);

    const openSearch = useCallback(() => {
        setView("search");
        requestAnimationFrame(() => searchRef.current?.focus({ preventScroll: true }));
    }, []);

    // less's keys, only while the page itself has focus
    useEffect(() => {
        const article = articleRef.current;
        if (!article) return undefined;
        const onKey = (event) => {
            if (event.ctrlKey || event.metaKey || event.altKey) return;
            if (event.target.closest?.("input, textarea, select, button")) return;
            const lh = lineHeight();
            const half = window.innerHeight / 2;
            const actions = {
                "/": openSearch,
                ":": () => openShell(),
                q: () => openShell(),
                h: () => openShell("help"),
                j: () => window.scrollBy({ top: lh, behavior: "instant" }),
                k: () => window.scrollBy({ top: -lh, behavior: "instant" }),
                d: () => window.scrollBy({ top: half, behavior: "instant" }),
                u: () => window.scrollBy({ top: -half, behavior: "instant" }),
                g: () => window.scrollTo({ top: 0, behavior: "instant" }),
                G: () => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }),
            };
            const act = actions[event.key];
            if (!act) return;
            event.preventDefault();
            act();
        };
        article.addEventListener("keydown", onKey);
        return () => article.removeEventListener("keydown", onKey);
    }, [articleRef, lineHeight, openSearch, openShell]);

    // keep the newest output in view
    useEffect(() => {
        const box = logRef.current;
        if (box) box.scrollTop = box.scrollHeight;
    }, [log, view]);

    // a new page clears the search
    useEffect(() => {
        paint([], -1);
        rangesRef.current = [];
    }, [page, title]);

    useEffect(() => () => paint([], -1), []);

    const onShellKey = (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            exec(line);
        } else if (event.key === "Tab") {
            event.preventDefault();
            const result = complete(line, { projects });
            setLine(result.line);
            if (result.options.length) {
                setLog((current) => [...current, { id: nextId(), prompt: promptFor(page), input: line, lines: [result.options.join("   ")] }]);
            }
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            if (!history.length) return;
            const next = cursor === -1 ? history.length - 1 : Math.max(0, cursor - 1);
            setCursor(next);
            setLine(history[next]);
        } else if (event.key === "ArrowDown") {
            event.preventDefault();
            if (cursor === -1) return;
            const next = cursor + 1;
            if (next >= history.length) {
                setCursor(-1);
                setLine("");
            } else {
                setCursor(next);
                setLine(history[next]);
            }
        } else if (event.key === "Escape") {
            event.preventDefault();
            close();
        } else if (event.ctrlKey && (event.key === "l" || event.key === "L")) {
            event.preventDefault();
            setLog([]);
        } else if (event.ctrlKey && (event.key === "c" || event.key === "C") && !window.getSelection()?.toString()) {
            event.preventDefault();
            setLog((current) => [...current, { id: nextId(), prompt: promptFor(page), input: `${line}^C`, lines: [] }]);
            setLine("");
        }
    };

    const search = (value) => {
        setTerm(value);
        const ranges = findAll(articleRef.current, value);
        rangesRef.current = ranges;
        setFound({ count: ranges.length, at: ranges.length ? 0 : -1 });
        paint(ranges, ranges.length ? 0 : -1);
        ranges[0]?.startContainer.parentElement?.scrollIntoView({ block: "center", behavior: "instant" });
    };

    const onSearchKey = (event) => {
        if (event.key === "Escape") {
            event.preventDefault();
            close();
        } else if (event.key === "Enter") {
            event.preventDefault();
            const ranges = rangesRef.current;
            if (!ranges.length) return;
            const at = (found.at + (event.shiftKey ? -1 : 1) + ranges.length) % ranges.length;
            setFound({ count: ranges.length, at });
            paint(ranges, at);
            ranges[at].startContainer.parentElement?.scrollIntoView({ block: "center", behavior: "instant" });
        }
    };

    return (
        <>
            {view === "status" && (
                <button type="button" className="mp-status" onClick={() => openShell()}>
                    <span className="mp-status-pos">
                        <span className="mp-status-mp">Manual page </span>
                        {title} line {pos.line}/{pos.total}
                        {pos.end && " (END)"}
                    </span>
                    <span className="mp-status-hint">(press h for help, / to search, : for a prompt)</span>
                    <span className="mp-status-tap">· tap for a prompt</span>
                </button>
            )}

            {view === "search" && (
                <div className="mp-status mp-status-search">
                    <label htmlFor="mp-find">/</label>
                    <input
                        id="mp-find"
                        ref={searchRef}
                        value={term}
                        onChange={(event) => search(event.target.value)}
                        onKeyDown={onSearchKey}
                        onBlur={() => !term && close()}
                        autoComplete="off"
                        spellCheck={false}
                        aria-describedby="mp-find-count"
                    />
                    <span id="mp-find-count" className="mp-find-count" role="status">
                        {term && (found.count ? `${found.at + 1} of ${found.count}` : "Pattern not found")}
                    </span>
                </div>
            )}

            {view === "shell" && (
                <section className="mp-shell" aria-label="Shell">
                    <div className="mp-log" ref={logRef} role="log" aria-live="polite">
                        {log.map((entry) => (
                            <div className="mp-entry" key={entry.id}>
                                {entry.prompt && (
                                    <div className="mp-line">
                                        <b>{entry.prompt}</b> {entry.input}
                                    </div>
                                )}
                                {entry.lines.map((output, index) => (
                                    <div className="mp-line mp-out" key={index} style={{ "--i": index }}>
                                        {Array.isArray(output)
                                            ? output.map((part, at) => <Part key={at} part={part} onRun={exec} />)
                                            : output || " "}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                    <div className="mp-prompt">
                        <label htmlFor="mp-cmd">{promptFor(page)}</label>
                        <input
                            id="mp-cmd"
                            ref={inputRef}
                            value={line}
                            onChange={(event) => setLine(event.target.value)}
                            onKeyDown={onShellKey}
                            autoComplete="off"
                            autoCapitalize="off"
                            spellCheck={false}
                            enterKeyHint="go"
                        />
                        <button type="button" className="mp-shell-close" onClick={close} aria-label="Close the prompt">
                            q
                        </button>
                    </div>
                </section>
            )}
        </>
    );
}

export default Pager;
