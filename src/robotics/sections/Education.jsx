import { roboticsProfile as P } from "../data/roboticsProfile.js";
import { Reveal } from "../components/Reveal.jsx";
import { SectionHeading } from "./Projects.jsx";

export const Education = () => (
  <section id="education" aria-labelledby="education-title" className="scroll-mt-20 border-t border-line py-20 sm:py-24">
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <SectionHeading id="education-title" eyebrow="Background" title="Education" />

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {P.education.map((ed) => (
          <Reveal key={ed.school} className="rounded-xl border border-line bg-surface p-5">
            <p className="text-base font-semibold text-fg">{ed.degree}</p>
            <p className="mt-1 text-sm text-muted">{ed.school}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs">
              <span className="text-accent">GPA {ed.gpa}</span>
              <span className="text-subtle">
                {ed.start} – {ed.end}
              </span>
            </div>
          </Reveal>
        ))}

        <Reveal className="rounded-xl border border-amber/30 bg-amber-soft p-5">
          <p className="r-label text-[0.65rem] text-amber">Project scope</p>
          <p className="mt-2 text-sm leading-relaxed text-fg">{P.projectScope}</p>
        </Reveal>
      </div>
    </div>
  </section>
);
