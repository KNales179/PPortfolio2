// Prints resume/resume.html to public/Nales_Ivhel_Resume.pdf (the file the
// site's Resume button links to), using Chrome or Edge in headless mode.
// usage: npm run resume
// If the browser isn't found, set CHROME_PATH to its .exe.
import { execFileSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "resume/resume.html");
const target = resolve(root, "public/Nales_Ivhel_Resume.pdf");

const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
].filter(Boolean);
const browser = candidates.find((path) => existsSync(path));
if (!browser) {
    console.error("Couldn't find Chrome or Edge. Set CHROME_PATH to the browser's .exe and run it again.");
    process.exit(1);
}

execFileSync(browser, [
    "--headless",
    "--disable-gpu",
    "--no-pdf-header-footer",
    "--virtual-time-budget=5000",
    `--print-to-pdf=${target}`,
    pathToFileURL(source).href,
], { stdio: "ignore" });

console.log(`Resume saved: public/Nales_Ivhel_Resume.pdf (${Math.round(statSync(target).size / 1024)} KB)`);
