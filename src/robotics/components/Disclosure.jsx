import { useEffect, useId, useState } from "react";

let katexPromise;
function loadKatex() {
  if (!katexPromise) katexPromise = import("katex").then((m) => m.default || m);
  return katexPromise;
}

/**
 * Display equation. KaTeX is loaded on demand and renders to native MathML
 * (no KaTeX CSS/fonts needed). The raw TeX stays available as a fallback.
 */
export function TeX({ tex, label }) {
  const [html, setHtml] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    loadKatex()
      .then((katex) => {
        if (!alive) return;
        setHtml(
          katex.renderToString(tex, {
            displayMode: true,
            output: "mathml",
            throwOnError: false,
            strict: "ignore",
          })
        );
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [tex]);

  return (
    <div className="rounded-lg border border-line bg-surface-2/50 px-3 py-2.5">
      {label && <p className="r-label mb-1 text-[0.65rem] text-subtle">{label}</p>}
      {html && !error ? (
        <div className="r-math overflow-x-auto text-fg" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-xs text-muted" aria-busy={!error}>
          {tex}
        </pre>
      )}
    </div>
  );
}

/**
 * Accessible expandable panel. Content mounts on first open, so heavy
 * children (e.g. equations) cost nothing until requested.
 */
export function Disclosure({ title, meta, defaultOpen = false, children, className = "", headingLevel = 3 }) {
  const [open, setOpen] = useState(defaultOpen);
  const [everOpened, setEverOpened] = useState(defaultOpen);
  const id = useId();
  const Heading = `h${headingLevel}`;

  useEffect(() => {
    setOpen(defaultOpen);
    if (defaultOpen) setEverOpened(true);
  }, [defaultOpen]);

  const toggle = () => {
    setOpen((o) => !o);
    setEverOpened(true);
  };

  return (
    <div className={`rounded-xl border border-line bg-surface transition-colors ${open ? "border-line-strong" : ""} ${className}`}>
      <Heading className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={toggle}
          className="r-focus flex w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-3.5 text-left sm:px-5"
        >
          <svg
            viewBox="0 0 16 16"
            width="14"
            height="14"
            aria-hidden="true"
            className={`shrink-0 text-accent transition-transform ${open ? "rotate-90" : ""}`}
          >
            <path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="flex-1 text-[0.95rem] font-semibold text-fg">{title}</span>
          {meta && <span className="hidden font-mono text-[0.7rem] text-subtle sm:inline">{meta}</span>}
        </button>
      </Heading>
      <div id={`${id}-panel`} hidden={!open} className="px-4 pb-4 sm:px-5 sm:pb-5">
        {everOpened && children}
      </div>
    </div>
  );
}
