import test from "node:test";
import assert from "node:assert/strict";
import { run, complete } from "./shell.js";

const ctx = {
    page: "home",
    projects: [
        { slug: "fico", name: "FiCo", type: "Finance app", statusKey: "complete" },
        { slug: "toda-go-mobile", name: "TODA-GO Mobile", type: "Ride app", statusKey: "complete" },
        { slug: "toda-go-admin", name: "TODA-GO Admin", type: "Admin", statusKey: "complete" },
        { slug: "beya", name: "BEYA", type: "Teacher assistant", statusKey: "planned" },
    ],
    certificates: [{ title: "Networking Basics", issuer: "Cisco" }],
    contacts: [{ label: "Email", value: "hi@example.com", href: "mailto:hi@example.com" }],
    about: { description: "I build things." },
    history: ["ls", "cd projects"],
};

const text = (result) =>
    result.lines.map((line) => (Array.isArray(line) ? line.map((part) => (typeof part === "string" ? part : part.text)).join("") : line)).join("\n");

test("cd goes to a real page, and home from ~, / or nothing", () => {
    assert.deepEqual(run("cd projects", ctx).action, { type: "navigate", page: "projects" });
    assert.deepEqual(run("cd certs", ctx).action, { type: "navigate", page: "certificates" });
    assert.deepEqual(run("cd", ctx).action, { type: "navigate", page: "home" });
    assert.deepEqual(run("cd ~", ctx).action, { type: "navigate", page: "home" });
    assert.deepEqual(run("cd ..", ctx).action, { type: "navigate", page: "home" });
});

test("cd to nowhere explains itself and goes nowhere", () => {
    const result = run("cd attic", ctx);
    assert.equal(result.action, null);
    assert.match(text(result), /no such file or directory: attic/);
});

test("open and man take you to a project's own page", () => {
    assert.deepEqual(run("open fico", ctx).action, { type: "navigate", page: "projects", project: "fico" });
    assert.deepEqual(run("man FiCo", ctx).action, { type: "navigate", page: "projects", project: "fico" });
    assert.match(text(run("open", ctx)), /usage: open <project>/);
    assert.match(text(run("open nope", ctx)), /open: no such project: nope/);
});

test("man knows the site's own pages", () => {
    assert.deepEqual(run("man ivhel", ctx).action, { type: "navigate", page: "home" });
    assert.deepEqual(run("man 7 ivhel", ctx).action, { type: "navigate", page: "about" });
    assert.deepEqual(run("man mail", ctx).action, { type: "navigate", page: "contact" });
    assert.match(text(run("man nope", ctx)), /No manual entry for nope/);
});

test("ls lists the pages, the projects and the certificates", () => {
    assert.match(text(run("ls", ctx)), /projects\/\s+certificates\/\s+about\s+contact/);
    const projects = text(run("ls projects", ctx));
    for (const slug of ["fico", "toda-go-mobile", "toda-go-admin", "beya"]) assert.match(projects, new RegExp(slug));
    assert.match(text(run("ls certs", ctx)), /networking-basics\.pem/);
    assert.match(text(run("ls attic", ctx)), /cannot access 'attic'/);
});

test("cat prints the contact details and the about text", () => {
    assert.match(text(run("cat contact", ctx)), /hi@example\.com/);
    assert.match(text(run("cat about", ctx)), /I build things\./);
});

test("theme, clear and exit hand the style an action", () => {
    assert.deepEqual(run("theme dark", ctx).action, { type: "mode", mode: "dark" });
    assert.deepEqual(run("theme", ctx).action, { type: "mode", mode: "toggle" });
    assert.deepEqual(run("clear", ctx).action, { type: "clear" });
    assert.deepEqual(run("q", ctx).action, { type: "close" });
});

test("unknown commands, blank lines, sudo and history", () => {
    assert.match(text(run("frobnicate now", ctx)), /^frobnicate: command not found$/);
    assert.deepEqual(run("   ", ctx), { lines: [], action: null });
    assert.match(text(run("sudo rm -rf /", ctx)), /not in the sudoers file/);
    assert.match(text(run("history", ctx)), /1\s+ls\n\s*2\s+cd projects/);
});

test("tab completes commands, pages and project slugs", () => {
    assert.deepEqual(complete("op", ctx), { line: "open ", options: [] });
    assert.deepEqual(complete("open f", ctx), { line: "open fico ", options: [] });
    assert.deepEqual(complete("cd ce", ctx), { line: "cd certificates ", options: [] });
    assert.deepEqual(complete("open toda", ctx), { line: "open toda-go-", options: ["toda-go-admin", "toda-go-mobile"] });
    assert.deepEqual(complete("xyz", ctx), { line: "xyz", options: [] });
    assert.deepEqual(complete("c", ctx), { line: "c", options: ["cat", "cd", "clear"] });
});
