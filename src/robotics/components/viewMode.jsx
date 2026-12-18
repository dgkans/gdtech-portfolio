import { useCallback, useEffect, useState } from "react";
import { ViewModeContext, useViewMode } from "../hooks/useViewMode.js";

/**
 * Recruiter / Engineer reading mode, shared with the software portfolio's
 * Recruiter / Developer toggle (same localStorage key: "story" | "terminal").
 *
 * Recruiter: plain-language explanations first, technical detail on demand.
 * Engineer:  technical points, equations and algorithm internals shown inline.
 */
const VIEW_KEY = "gd_hero_view";

function readStored() {
  try {
    return localStorage.getItem(VIEW_KEY) === "terminal" ? "engineer" : "recruiter";
  } catch {
    return "recruiter";
  }
}

export function ViewModeProvider({ children }) {
  const [mode, setModeState] = useState(readStored);

  const setMode = useCallback((next) => {
    setModeState(next);
    try {
      localStorage.setItem(VIEW_KEY, next === "engineer" ? "terminal" : "story");
    } catch {
      // ignore
    }
  }, []);

  // Keep multiple tabs in sync.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === VIEW_KEY) setModeState(readStored());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <ViewModeContext.Provider value={{ mode, setMode }}>{children}</ViewModeContext.Provider>
  );
}

export function ViewModeToggle({ className = "" }) {
  const { mode, setMode } = useViewMode();
  const options = [
    { id: "recruiter", label: "Recruiter", hint: "Plain-language overview" },
    { id: "engineer", label: "Engineer", hint: "Algorithms, math and internals" },
  ];
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <span className="r-label text-subtle" id="view-mode-label">
        Read as
      </span>
      <div
        role="radiogroup"
        aria-labelledby="view-mode-label"
        className="inline-flex rounded-full border border-line bg-surface p-0.5"
      >
        {options.map((o) => {
          const active = mode === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={active}
              title={o.hint}
              onClick={() => setMode(o.id)}
              className={`r-focus rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active ? "bg-fg text-bg" : "text-muted hover:text-fg"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
