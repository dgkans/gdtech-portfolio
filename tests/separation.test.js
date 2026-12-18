import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/*
 * The software portfolio (GitHub Pages, /gdtech-portfolio/) and the robotics
 * portfolio (its own site, built by vite.robotics.config.js) are shared
 * independently and must not link to each other. These checks scan the source so a new robotics project page
 * (or a software change) can't add a cross-link by accident.
 */
const ROOT = fileURLToPath(new URL("..", import.meta.url));

function files(dir, exts = [".js", ".jsx", ".html", ".css"]) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...files(p, exts));
    else if (exts.some((e) => p.endsWith(e))) out.push(p);
  }
  return out;
}
const read = (p) => readFileSync(p, "utf8");
const rel = (p) => relative(ROOT, p);

const roboticsFiles = [...files(join(ROOT, "src/robotics")), ...files(join(ROOT, "robotics"))];

// Shared helpers used by both portfolios; they hold no links.
const SHARED = new Set(["src/lib/paths.js", "src/lib/contact.js", "src/lib/retrieval.js", "src/components/ChatBot.jsx", "src/components/ThemeToggle.jsx", "src/components/ThemeProvider.jsx", "src/hooks/useTheme.js"]);
const softwareFiles = [
  join(ROOT, "index.html"),
  ...files(join(ROOT, "public"), [".html", ".xml", ".txt"]),
  join(ROOT, "src/App.jsx"),
  join(ROOT, "src/main.jsx"),
  join(ROOT, "src/index.css"),
  ...files(join(ROOT, "src/components")),
  ...files(join(ROOT, "src/data")),
  ...files(join(ROOT, "src/hooks")),
  ...files(join(ROOT, "src/lib")),
].filter((p) => !SHARED.has(rel(p)));

// Any reference to where the software portfolio is hosted.
const SOFTWARE_LINK = /gdtech-portfolio|dgkans\.github\.io|routes\.software/;

test("robotics pages contain no link to the software portfolio", () => {
  const offenders = roboticsFiles.filter((p) => SOFTWARE_LINK.test(read(p))).map(rel);
  assert.deepEqual(offenders, []);
});

test("software pages contain no link or reference to the robotics portfolio", () => {
  const offenders = softwareFiles
    .filter((p) => /robotics|PortfolioSwitcher/i.test(read(p)))
    .map(rel);
  assert.deepEqual(offenders, []);
});

test("the shared chat UI bundles no portfolio's data by default", () => {
  const src = read(join(ROOT, "src/components/ChatBot.jsx"));
  assert.doesNotMatch(src, /from "\.\.\/data\/|chatCorpus|chatBrain|robotics\//);
});

test("every robotics page is a robotics entry point", () => {
  const pages = [join(ROOT, "robotics/index.html"), ...files(join(ROOT, "robotics/projects"), [".html"])];
  for (const p of pages) {
    assert.match(read(p), /src\/robotics\//, `${rel(p)} should load the robotics app`);
  }
});

test("robotics pages link to project repositories, never to the GitHub profile", () => {
  // A profile URL is github.com/<user> with nothing after it; repo links carry a repo name.
  const PROFILE = /github\.com\/(\$\{[^}]+\}|[\w-]+)\/?(["'`)\s]|$)|\b(P|roboticsProfile)\.github\b(?!User)/m;
  const offenders = roboticsFiles.filter((p) => PROFILE.test(read(p))).map(rel);
  assert.deepEqual(offenders, []);
});

test("the robotics site never displays an email address", () => {
  const offenders = roboticsFiles
    .filter((p) => !p.endsWith("roboticsProfile.js")) // the one place the address is stored
    .filter((p) => /mailto:|[\w.+-]+@[\w-]+\.[a-z]{2,}|\b(P|roboticsProfile|siteConfig)\.email\b/i.test(read(p).replaceAll("you@company.com", "")))
    .map(rel);
  assert.deepEqual(offenders, []);
});
