import { lazy, Suspense, useRef, useState } from "react";
import { useInView } from "../hooks/useInView.js";
import { SectionHeading } from "./Projects.jsx";

// Code-split: the demos (and their canvas code) load only near the viewport.
const RRTPlanner = lazy(() => import("../playground/RRTPlanner.jsx"));
const ArmIK = lazy(() => import("../playground/ArmIK.jsx"));

const TABS = [
  { id: "rrt", label: "Motion planner", sub: "RRT · RRT-Connect", Comp: RRTPlanner },
  { id: "ik", label: "Arm inverse kinematics", sub: "Damped least squares", Comp: ArmIK },
];

function Loading() {
  return (
    <div className="grid aspect-[16/10] w-full place-items-center rounded-xl border border-line bg-surface">
      <span className="font-mono text-xs text-subtle">Loading demo…</span>
    </div>
  );
}

export const Playground = () => {
  const [ref, near] = useInView({ rootMargin: "600px", once: true });
  const [tab, setTab] = useState("rrt");
  const tabRefs = useRef({});
  const Active = TABS.find((t) => t.id === tab).Comp;

  const onTabKey = (e, i) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = TABS[(i + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length];
    setTab(next.id);
    tabRefs.current[next.id]?.focus();
  };

  return (
    <section id="playground" ref={ref} aria-labelledby="playground-title" className="scroll-mt-20 border-t border-line bg-surface-2/30 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading id="playground-title" eyebrow="Interactive" title="Robotics Playground">
          Two core robotics algorithms you can run and break in your browser. Move the obstacles, the start and the goal,
          then compare how the planners behave.
        </SectionHeading>

        <p className="mt-5 inline-flex max-w-3xl items-start gap-2 rounded-lg border border-amber/30 bg-amber-soft px-3 py-2 text-xs leading-relaxed text-fg">
          <span aria-hidden="true" className="mt-[3px] inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />
          <span>
            <strong className="font-semibold">Browser-based educational demonstration.</strong> These are separate
            JavaScript implementations written for this page — not the C++ RoboMotion code. Every number shown is computed
            live from the run in your browser.
          </span>
        </p>

        <div role="tablist" aria-label="Playground demos" className="mt-8 flex flex-wrap gap-2">
          {TABS.map((t, i) => {
            const active = t.id === tab;
            return (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[t.id] = el;
                }}
                id={`tab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`panel-${t.id}`}
                tabIndex={active ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={`r-focus cursor-pointer rounded-xl border px-4 py-2.5 text-left transition ${
                  active ? "border-accent/60 bg-accent-soft" : "border-line bg-surface hover:border-line-strong"
                }`}
              >
                <span className={`block text-sm font-semibold ${active ? "text-fg" : "text-muted"}`}>{t.label}</span>
                <span className="block font-mono text-[0.68rem] text-subtle">{t.sub}</span>
              </button>
            );
          })}
        </div>

        <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-6">
          {near ? (
            <Suspense fallback={<Loading />}>
              <Active key={tab} />
            </Suspense>
          ) : (
            <Loading />
          )}
        </div>
      </div>
    </section>
  );
};
