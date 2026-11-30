// ============================================================
// MAN PAGE: the little shell behind the prompt
// ============================================================
//
// Pure: run(line, ctx) → { lines, action }, complete(line, ctx)
// → { line, options }. A line is a string or an array of parts,
// where a part is a string or { text, to } (a page link) or
// { text, href } (an outside link). The style turns actions
// into navigation, mode flips, clearing and closing.
// ============================================================

const HOME = new Set(["", "~", "~/", "/", "..", "home", "ivhel"]);

const PAGE_NAMES = {
    projects: "projects",
    "projects/": "projects",
    work: "projects",
    certificates: "certificates",
    "certificates/": "certificates",
    certs: "certificates",
    "certs/": "certificates",
    about: "about",
    contact: "contact",
    mail: "contact",
};

const CD_TARGETS = ["about", "certificates", "contact", "projects"];

const MODES = {
    complete: "-rwxr-xr-x",
    incomplete: "-rw-r--r--",
    planned: "----------",
};

const HELP = [
    ["ls [projects|certs]", "list pages, projects or certificates"],
    ["cd <page>", "go to a page: projects, certs, about, contact"],
    ["open <project>", "read a project's own manual page"],
    ["man <topic>", "ivhel, projects, certs, mail, 7 ivhel, or a project"],
    ["cat <about|contact>", "print it here"],
    ["theme [light|dark]", "flip the paper"],
    ["clear, history, pwd, whoami, date, echo", "the usual"],
    ["q", "back to the page (Esc works too)"],
];

const slugify = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const certFile = (certificate) => `${slugify(certificate.title)}.pem`;

const findProject = (ctx, word) => {
    const needle = String(word || "").toLowerCase();
    return (ctx.projects || []).find((project) => project.slug.toLowerCase() === needle || String(project.name).toLowerCase() === needle);
};

const pageOf = (word) => (HOME.has(word) ? "home" : PAGE_NAMES[word] || null);

const out = (...lines) => ({ lines, action: null });
const go = (page, extra = {}) => ({ lines: [], action: { type: "navigate", page, ...extra } });

const COMMANDS = {
    help: () => out("Commands:", ...HELP.map(([command, what]) => `  ${command.padEnd(40)}${what}`), "Tab completes. Up and Down walk your history."),

    ls: (args, ctx) => {
        const target = args.find((arg) => !arg.startsWith("-"));
        if (!target || HOME.has(target)) {
            return out([
                { text: "projects/", to: { page: "projects" } }, "  ",
                { text: "certificates/", to: { page: "certificates" } }, "  ",
                { text: "about", to: { page: "about" } }, "  ",
                { text: "contact", to: { page: "contact" } },
            ]);
        }
        const page = pageOf(target);
        if (page === "projects") {
            return out(
                `total ${ctx.projects.length}`,
                ...ctx.projects.map((project) => [
                    `${MODES[project.statusKey] || MODES.complete}  `,
                    { text: project.slug, to: { page: "projects", project: project.slug } },
                    `${" ".repeat(Math.max(2, 22 - project.slug.length))}${project.type || ""}`,
                ]),
            );
        }
        if (page === "certificates") {
            return out(
                `total ${ctx.certificates.length}`,
                ...ctx.certificates.map((certificate) => [
                    "-r--r--r--  ",
                    { text: certFile(certificate), to: { page: "certificates" } },
                    `${" ".repeat(Math.max(2, 38 - certFile(certificate).length))}${certificate.issuer || ""}`,
                ]),
            );
        }
        if (page) {
            return out([{ text: target, to: { page } }]);
        }
        return out(`ls: cannot access '${target}': No such file or directory`);
    },

    cd: (args) => {
        const target = args[0] ?? "";
        const page = pageOf(target);
        return page ? go(page) : out(`cd: no such file or directory: ${target}`);
    },

    open: (args, ctx) => {
        if (!args[0]) return out("usage: open <project>   (try: ls projects)");
        const project = findProject(ctx, args[0]);
        return project ? go("projects", { project: project.slug }) : out(`open: no such project: ${args[0]}`);
    },

    man: (args, ctx) => {
        const words = args.filter((arg) => !/^\d$/.test(arg));
        const section = args.find((arg) => /^\d$/.test(arg));
        const topic = (words[0] || "").toLowerCase();
        if (!topic) return out("What manual page do you want?", "For example, try 'man ivhel'.");
        if (topic === "ivhel") return go(section === "7" ? "about" : "home");
        const page = PAGE_NAMES[topic];
        if (page) return go(page);
        const project = findProject(ctx, topic);
        if (project) return go("projects", { project: project.slug });
        return out(`No manual entry for ${words[0]}`);
    },

    cat: (args, ctx) => {
        const target = (args[0] || "").toLowerCase();
        if (target === "contact") {
            return out(...ctx.contacts.map((link) => [`${link.label}: `, { text: link.value || link.href, href: link.href }]));
        }
        if (target === "about") {
            return out(ctx.about?.description || "");
        }
        const project = findProject(ctx, target);
        if (project) return out(`${project.name} - ${project.type || ""}`);
        return out(`cat: ${args[0] || ""}: No such file or directory`);
    },

    theme: (args) => {
        const mode = (args[0] || "").toLowerCase();
        if (!mode) return { lines: [], action: { type: "mode", mode: "toggle" } };
        if (mode === "light" || mode === "dark") return { lines: [], action: { type: "mode", mode } };
        return out(`theme: unknown theme: ${args[0]} (try light or dark)`);
    },

    clear: () => ({ lines: [], action: { type: "clear" } }),
    history: (args, ctx) => out(...(ctx.history || []).map((line, index) => `${String(index + 1).padStart(5)}  ${line}`)),
    pwd: (args, ctx) => out(ctx.page && ctx.page !== "home" ? `/home/ivhel/${ctx.page}` : "/home/ivhel"),
    whoami: () => out("ivhel"),
    date: () => out(new Date().toString()),
    echo: (args) => out(args.join(" ")),
    mail: () => go("contact"),
    sudo: () => out("ivhel is not in the sudoers file. This incident will be reported."),
    exit: () => ({ lines: [], action: { type: "close" } }),
};
COMMANDS.q = COMMANDS.exit;
COMMANDS.quit = COMMANDS.exit;

export const COMMAND_NAMES = Object.keys(COMMANDS).filter((name) => name !== "quit").sort();

export const run = (line, ctx) => {
    const words = String(line).trim().split(/\s+/).filter(Boolean);
    if (!words.length) return { lines: [], action: null };
    const [name, ...args] = words;
    const command = COMMANDS[name.toLowerCase()];
    return command ? command(args, ctx) : out(`${name}: command not found`);
};

const commonPrefix = (words) =>
    words.reduce((prefix, word) => {
        let i = 0;
        while (i < prefix.length && prefix[i] === word[i]) i += 1;
        return prefix.slice(0, i);
    });

const candidatesFor = (command, ctx) => {
    const slugs = (ctx.projects || []).map((project) => project.slug);
    if (command === "cd" || command === "ls") return CD_TARGETS;
    if (command === "open") return slugs;
    if (command === "man") return ["ivhel", "projects", "certs", "mail", ...slugs];
    if (command === "cat") return ["about", "contact", ...slugs];
    if (command === "theme") return ["dark", "light"];
    return [];
};

export const complete = (line, ctx) => {
    const text = String(line);
    const space = text.lastIndexOf(" ");
    const head = text.slice(0, space + 1);
    const word = text.slice(space + 1);
    const words = head.trim().split(/\s+/).filter(Boolean);
    const pool = words.length === 0 ? COMMAND_NAMES : candidatesFor(words[0].toLowerCase(), ctx);
    const matches = [...new Set(pool.filter((candidate) => candidate.startsWith(word.toLowerCase())))].sort();

    if (matches.length === 0) return { line: text, options: [] };
    if (matches.length === 1) return { line: `${head}${matches[0]} `, options: [] };
    return { line: `${head}${commonPrefix(matches)}`, options: matches };
};
