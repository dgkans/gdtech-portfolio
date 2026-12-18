import { useEffect, useRef, useState } from "react";
import { FaGithub } from "react-icons/fa";
import { ThemeToggle } from "../../components/ThemeToggle";
import { routes } from "../../lib/paths.js";
import { roboticsProfile } from "../data/roboticsProfile.js";

const SECTIONS = [
  { id: "projects", label: "Projects" },
  { id: "playground", label: "Playground" },
  { id: "skills", label: "Skills" },
  { id: "education", label: "Education" },
  { id: "contact", label: "Contact" },
];

/**
 * @param {{ onHome?: boolean }} props  onHome: true on /robotics/ (links are
 *   in-page anchors); false on case-study pages (links go back to /robotics/).
 */
export const RoboticsNav = ({ onHome = true }) => {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const buttonRef = useRef(null);
  const href = (id) => (onHome ? `#${id}` : `${routes.robotics}#${id}`);

  useEffect(() => {
    if (panelRef.current) panelRef.current.inert = !open;
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onResize = () => window.innerWidth >= 1024 && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl supports-[backdrop-filter]:bg-bg/70">
      <a
        href="#main"
        className="r-focus sr-only rounded-md bg-accent px-3 py-2 text-sm font-medium text-accent-ink focus:not-sr-only focus:absolute focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <a href={routes.robotics} className="r-focus flex items-baseline rounded-md font-mono text-lg font-bold text-fg">
          <span>
            Gaurav<span className="text-accent">.tech</span>
          </span>
          <span className="ml-1.5 hidden font-mono text-xs font-normal text-subtle sm:inline">/robotics</span>
        </a>

        <div className="flex items-center gap-2">
          <nav aria-label="Robotics sections" className="hidden items-center gap-1 lg:flex">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={href(s.id)}
                className="r-focus rounded-md px-2.5 py-1.5 text-sm text-muted transition-colors hover:text-fg"
              >
                {s.label}
              </a>
            ))}
          </nav>
          <a
            href={roboticsProfile.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Gaurav Desai on GitHub"
            className="r-focus inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-accent/50 hover:text-fg"
          >
            <FaGithub className="h-[18px] w-[18px]" aria-hidden />
          </a>
          <ThemeToggle className="max-sm:hidden" />
          <button
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls="robotics-mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
            className="r-focus inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-fg lg:hidden"
          >
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
              {open ? (
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              ) : (
                <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      <div
        id="robotics-mobile-menu"
        ref={panelRef}
        className={`overflow-hidden border-t border-line bg-bg/95 backdrop-blur-xl transition-[max-height,opacity] duration-300 lg:hidden ${
          open ? "max-h-[32rem] opacity-100" : "max-h-0 opacity-0 border-transparent"
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 pb-5 pt-3 sm:px-6">
          <nav aria-label="Robotics sections (mobile)" className="grid grid-cols-2 gap-1 sm:grid-cols-5">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={href(s.id)}
                onClick={() => setOpen(false)}
                className="r-focus rounded-lg px-3 py-2.5 text-sm font-medium text-fg hover:bg-surface-2"
              >
                {s.label}
              </a>
            ))}
          </nav>
          <ThemeToggle className="mt-3 sm:hidden" />
        </div>
      </div>
    </header>
  );
};
