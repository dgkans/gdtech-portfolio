import { useEffect, useState } from "react";
import { FaGithub } from "react-icons/fa";
import { getRepo } from "../../lib/github";
import { useRecentCommits } from "../../hooks/useGitHub";
import { roboticsProjects } from "../data/roboticsProjects.js";
import { roboticsProfile as P } from "../data/roboticsProfile.js";
import { SectionHeading } from "./Projects.jsx";

/**
 * Robotics repositories only (unrelated repos never appear here). Reuses the
 * shared GitHub helpers, which cache responses in localStorage for 30 min.
 * If the API is unavailable or rate-limited, the static project data below is
 * shown instead and the commit feed is simply omitted.
 */
const REPOS = roboticsProjects.filter((p) => p.repo).map((p) => ({
  name: p.repoName,
  url: p.repo,
  title: p.title,
  fallback: { description: p.description, language: p.stack[0] },
}));
const REPO_NAMES = REPOS.map((r) => r.name);

function relative(dateStr) {
  if (!dateStr) return "";
  const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}

function useRoboticsRepos() {
  const [repos, setRepos] = useState({});
  useEffect(() => {
    let alive = true;
    Promise.allSettled(REPOS.map((r) => getRepo(P.githubUser, r.name))).then((results) => {
      if (!alive) return;
      const out = {};
      results.forEach((res, i) => {
        if (res.status === "fulfilled") out[REPOS[i].name] = res.value;
      });
      setRepos(out);
    });
    return () => {
      alive = false;
    };
  }, []);
  return repos;
}

export const GitHubRobotics = () => {
  const live = useRoboticsRepos();
  const { data: commits } = useRecentCommits({
    username: P.githubUser,
    repoNames: REPO_NAMES,
    perRepo: 4,
    limit: 5,
  });

  return (
    <section id="github" aria-labelledby="github-title" className="scroll-mt-20 border-t border-line py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading id="github-title" eyebrow="Source code" title="On GitHub">
          Both projects are public, with build instructions, tests and the scripts that produced every result above.
        </SectionHeading>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1fr]">
          <ul className="grid gap-4">
            {REPOS.map((r) => {
              const d = live[r.name];
              const desc = d?.description || r.fallback.description;
              const lang = d?.language || r.fallback.language;
              const stats = [
                d?.stargazers_count > 0 && `★ ${d.stargazers_count}`,
                d?.forks_count > 0 && `${d.forks_count} forks`,
              ].filter(Boolean);
              return (
                <li key={r.name}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="r-focus group block rounded-xl border border-line bg-surface p-5 transition hover:border-accent/50"
                  >
                    <div className="flex items-center gap-2.5">
                      <FaGithub aria-hidden className="h-4 w-4 text-muted" />
                      <span className="font-mono text-sm font-semibold text-fg">
                        {P.githubUser}/{r.name}
                      </span>
                      <span aria-hidden="true" className="ml-auto text-subtle transition group-hover:translate-x-0.5 group-hover:text-accent">
                        ↗
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted">{desc}</p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-subtle">
                      {lang && <span>{lang}</span>}
                      {d?.license?.spdx_id && d.license.spdx_id !== "NOASSERTION" && <span>{d.license.spdx_id}</span>}
                      {d?.pushed_at && <span>updated {relative(d.pushed_at)}</span>}
                      {stats.map((s) => (
                        <span key={s}>{s}</span>
                      ))}
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="rounded-xl border border-line bg-surface p-5">
            <h3 className="text-base font-semibold text-fg">Recent commits</h3>
            {commits && commits.length > 0 ? (
              <ol className="mt-4 space-y-3">
                {commits.map((c) => (
                  <li key={c.sha}>
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="r-focus -mx-2 block rounded-lg px-2 py-1.5 transition hover:bg-surface-2"
                    >
                      <p className="line-clamp-2 text-sm text-fg">{c.message}</p>
                      <p className="mt-0.5 font-mono text-[0.7rem] text-subtle">
                        {c.repo} · {c.shortSha} · {relative(c.date)}
                      </p>
                    </a>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Commit history is available directly on GitHub:{" "}
                {REPOS.map((r, i) => (
                  <span key={r.name}>
                    <a href={`${r.url}/commits`} target="_blank" rel="noopener noreferrer" className="r-focus rounded text-accent hover:underline">
                      {r.title}
                    </a>
                    {i < REPOS.length - 1 ? " · " : ""}
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
