import { useState } from "react";
import { FaGithub } from "react-icons/fa";
import { useViewMode } from "../hooks/useViewMode.js";
import { TeX } from "./Disclosure.jsx";

export function StackChips({ stack, className = "" }) {
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`} aria-label="Technology stack">
      {stack.map((s) => (
        <li key={s} className="rounded-md border border-line bg-surface-2 px-2 py-1 font-mono text-[0.72rem] text-fg">
          {s}
        </li>
      ))}
    </ul>
  );
}

export function RepoLink({ project, className = "", label = "View source" }) {
  if (!project.repo) return null; // never render a placeholder GitHub link
  return (
    <a href={project.repo} target="_blank" rel="noopener noreferrer" className={className}>
      <FaGithub aria-hidden className="h-4 w-4" />
      {label}
    </a>
  );
}

export function KeyResults({ project, className = "" }) {
  return (
    <dl className={`grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line ${className}`}>
      {project.keyResults.map((r) => (
        <div key={r.label} className="bg-surface px-3.5 py-3">
          <dt className="sr-only">{r.label}</dt>
          <dd className="font-mono text-lg font-semibold text-fg">{r.value}</dd>
          <dd className="mt-0.5 text-xs leading-snug text-muted">{r.label}</dd>
          {r.note && <dd className="mt-1 font-mono text-[0.66rem] text-subtle">{r.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function ResultsTable({ results }) {
  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-surface-2 text-xs text-subtle">
              <th scope="col" className="px-3 py-2 font-medium">Metric</th>
              <th scope="col" className="px-3 py-2 font-medium">Result</th>
              <th scope="col" className="px-3 py-2 font-medium">Detail</th>
            </tr>
          </thead>
          <tbody>
            {results.rows.map((r) => (
              <tr key={r.metric} className="border-t border-line align-top">
                <th scope="row" className="px-3 py-2 font-medium text-fg">{r.metric}</th>
                <td className="whitespace-nowrap px-3 py-2 font-mono text-[0.8rem] text-accent">{r.value}</td>
                <td className="px-3 py-2 text-xs leading-relaxed text-muted">{r.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-subtle">
        {results.context} <span className="font-mono">Source: {results.source}</span>
      </p>
    </div>
  );
}

/** Body of an expandable technical section; ordering follows the view mode. */
export function TechSectionBody({ section }) {
  const { mode } = useViewMode();
  const [showMath, setShowMath] = useState(false);
  const engineer = mode === "engineer";
  const mathVisible = section.math?.length && (engineer || showMath);

  const plain = (
    <p className={`text-sm leading-relaxed ${engineer ? "text-muted" : "text-fg"}`}>
      {!engineer && <span className="r-label mr-2 text-[0.62rem] text-accent">In plain terms</span>}
      {section.plain}
    </p>
  );
  const points = (
    <ul className="space-y-1.5">
      {section.points.map((p) => (
        <li key={p} className="flex gap-2.5 text-sm leading-relaxed text-muted">
          <span aria-hidden="true" className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-accent" />
          <span>{p}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-3">
      {engineer ? (
        <>
          {points}
          {plain}
        </>
      ) : (
        <>
          {plain}
          {points}
        </>
      )}
      {section.math?.length > 0 && !engineer && (
        <button
          type="button"
          onClick={() => setShowMath((s) => !s)}
          aria-expanded={showMath}
          className="r-focus cursor-pointer rounded font-mono text-xs text-accent hover:underline"
        >
          {showMath ? "Hide the math" : `Show the math (${section.math.length})`}
        </button>
      )}
      {mathVisible ? (
        <div className="grid gap-2">
          {section.math.map((m) => (
            <TeX key={m.label} tex={m.tex} label={m.label} />
          ))}
        </div>
      ) : null}
      {section.source && (
        <p className="font-mono text-[0.68rem] text-subtle">Documented in: {section.source}</p>
      )}
    </div>
  );
}

export function ChallengeList({ challenges }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {challenges.map((c) => (
        <li key={c.title} className="rounded-lg border border-line bg-surface-2/50 p-3.5">
          <p className="text-sm font-semibold text-fg">{c.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">{c.body}</p>
        </li>
      ))}
    </ul>
  );
}

export function BulletList({ items, tone = "accent" }) {
  const dot = tone === "amber" ? "bg-amber" : "bg-accent";
  return (
    <ul className="space-y-1.5">
      {items.map((t) => (
        <li key={t} className="flex gap-2.5 text-sm leading-relaxed text-muted">
          <span aria-hidden="true" className={`mt-[0.55rem] h-1 w-1 shrink-0 rounded-full ${dot}`} />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

export function Capabilities({ items }) {
  return (
    <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((c) => (
        <li key={c} className="flex items-start gap-2 text-sm text-muted">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" className="mt-[3px] shrink-0 text-accent">
            <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>{c}</span>
        </li>
      ))}
    </ul>
  );
}
