/**
 * URL helpers that respect Vite's deployment base (`/gdtech-portfolio/` on
 * GitHub Pages). Always build internal links and public-asset URLs through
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
 * Robotics routes only. The software and robotics portfolios are deliberately
 * not linked to each other; `tests/separation.test.js` enforces this.
 */
export const routes = {
  robotics: withBase("robotics/"),
  roboticsProject: (slug) => withBase(`robotics/projects/${slug}/`),
};
