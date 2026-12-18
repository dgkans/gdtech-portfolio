import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/*
 * The software portfolio (/gdtech-portfolio/) and the robotics portfolio
 * (/gdtech-portfolio/robotics/…) are shared independently and must not link
 * to each other. These checks scan the source so a new robotics project page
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
  join(ROOT, "src/App.jsx"),
  join(ROOT, "src/main.jsx"),
  join(ROOT, "src/index.css"),
  ...files(join(ROOT, "src/components")),
  ...files(join(ROOT, "src/data")),
  ...files(join(ROOT, "src/hooks")),
  ...files(join(ROOT, "src/lib")),
].filter((p) => !SHARED.has(rel(p)));

// A link to the software home: the bare base path, with or without "#section".
const SOFTWARE_LINK = /href=["'`{][^"'`}]*?\/gdtech-portfolio\/?(#[^"'`}]*)?["'`}]|withBase\(\s*["'`]{2}\s*\)|withBase\(\s*\)|routes\.software|dgkans\.github\.io\/gdtech-portfolio\/?["'`<]/;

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

test("every robotics project page is a robotics entry point", () => {
  for (const p of files(join(ROOT, "robotics"), [".html"])) {
    assert.match(read(p), /src\/robotics\//, `${rel(p)} should load the robotics app`);
  }
});
