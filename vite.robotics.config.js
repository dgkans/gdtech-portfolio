import { existsSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Standalone build of the robotics portfolio (deployed to Cloudflare Workers static assets, see wrangler.jsonc,
 * separately from the software portfolio on GitHub Pages).
 *
 *   npm run dev:robotics      → http://localhost:5174/
 *   npm run build:robotics    → dist-robotics/
 *
 * Pages:
 *   /                         → robotics/index.html
 *   /projects/<slug>/         → robotics/projects/<slug>/index.html (auto-detected)
 *
 * The public URL is used for canonical / Open Graph tags, robots.txt and the
 * sitemap. Override it with the ROBOTICS_SITE_URL environment variable (e.g. in
 * the Cloudflare build variables) if the site lives somewhere else.
 */
const ROOT = dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = resolve(ROOT, "robotics");
const SITE_URL = (process.env.ROBOTICS_SITE_URL || "https://gaurav-robotics.brlakofacile.workers.dev").replace(/\/+$/, "");

function projectSlugs() {
  const dir = resolve(SITE_ROOT, "projects");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((slug) => existsSync(resolve(dir, slug, "index.html")));
}

function pageInputs() {
  const inputs = { index: resolve(SITE_ROOT, "index.html") };
  for (const slug of projectSlugs()) inputs[`project-${slug}`] = resolve(SITE_ROOT, "projects", slug, "index.html");
  return inputs;
}

/** Fills %SITE_URL% in the HTML and emits robots.txt + sitemap.xml. */
function siteUrlPlugin() {
  return {
    name: "robotics-site-url",
    transformIndexHtml: (html) => html.replaceAll("%SITE_URL%", SITE_URL),
    generateBundle() {
      const urls = ["/", ...projectSlugs().map((s) => `/projects/${s}/`)];
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source:
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
          urls.map((u) => `  <url><loc>${SITE_URL}${u}</loc></url>`).join("\n") +
          `\n</urlset>\n`,
      });
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n` });
    },
  };
}

export default defineConfig({
  root: SITE_ROOT,
  base: "/",
  envDir: ROOT,
  publicDir: resolve(SITE_ROOT, "public"),
  plugins: [react(), tailwindcss(), siteUrlPlugin()],
  server: { port: 5174, fs: { allow: [ROOT] } },
  preview: { port: 4174 },
  build: {
    outDir: resolve(ROOT, "dist-robotics"),
    emptyOutDir: true,
    rollupOptions: { input: pageInputs() },
  },
});
