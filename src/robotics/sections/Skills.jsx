import { roboticsSkills } from "../data/roboticsSkills.js";
import { Reveal } from "../components/Reveal.jsx";
import { SectionHeading } from "./Projects.jsx";

export const Skills = () => (
  <section id="skills" aria-labelledby="skills-title" className="scroll-mt-20 border-t border-line py-20 sm:py-24">
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <SectionHeading id="skills-title" eyebrow="Toolbox" title="Robotics skills">
        Grouped by area.
      </SectionHeading>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {roboticsSkills.map((g, i) => (
          <Reveal key={g.id} delay={(i % 3) * 60} className="flex flex-col rounded-xl border border-line bg-surface p-5">
            <h3 className="text-base font-semibold text-fg">{g.title}</h3>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {g.items.map((s) => (
                <li key={s} className="rounded-md bg-surface-2 px-2 py-1 text-[0.8rem] text-fg">
                  {s}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </div>
  </section>
);
