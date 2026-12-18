/**
 * URL helpers that respect Vite's deployment base (`/` for the robotics site
 * on Cloudflare Pages, `/gdtech-portfolio/` for the software site). Always build internal links and public-asset URLs through
 * these helpers so the site works under any base path.
 *
 * Guarded so the module can also be imported from Node unit tests, where
 * `import.meta.env` is undefined.
 */
const RAW_BASE =
  (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/";

export const BASE_URL = RAW_BASE.endsWith("/") ? RAW_BASE : `${RAW_BASE}/`;

/** Join a path (no leading slash needed) onto the deployment base. */
export function withBase(path = "") {
  return `${BASE_URL}${String(path).replace(/^\/+/, "")}`;
}

/**
 * Robotics site routes. The robotics site is its own deployment (see
 * vite.robotics.config.js), so its home is the base path itself. The software
 * and robotics portfolios are not linked to each other; `tests/separation.test.js`
 * enforces this.
 */
export const routes = {
  robotics: withBase(""),
  roboticsProject: (slug) => withBase(`projects/${slug}/`),
};
