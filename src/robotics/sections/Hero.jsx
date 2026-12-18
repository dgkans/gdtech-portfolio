import { useState } from "react";
import { buttonCls } from "../components/styles.js";
import { FaGithub } from "react-icons/fa";
import { roboticsProfile as P } from "../data/roboticsProfile.js";
import { roboticsMedia } from "../data/roboticsMedia.js";
import { MediaVideo } from "../components/Media.jsx";
import { ViewModeToggle } from "../components/viewMode.jsx";
import { routes } from "../../lib/paths.js";


function HeroMedia() {
  const media = roboticsMedia.robomotionDisturbed;
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <figure className="relative overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-[0_30px_80px_-40px_rgba(0,0,0,0.6)]">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <span className="r-label text-[0.65rem] text-accent">RoboMotion · recorded simulation</span>
        <span className="font-mono text-[0.68rem] text-subtle">MuJoCo 4.1.0 · 500 Hz</span>
      </div>
      <MediaVideo media={media} priority onUnavailable={() => setHidden(true)} />
      <figcaption className="border-t border-line px-4 py-3">
        <p className="text-sm text-fg">
          Franka Panda (7-DOF) reaching over a wall — then absorbing a 30 N push.
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Collision-free RRT-Connect plan, shortcut-smoothed and time-scaled, tracked by a PD +
          gravity-compensation torque controller in physics simulation.{" "}
          <a href={routes.roboticsProject("robomotion")} className="r-focus rounded text-accent underline-offset-2 hover:underline">
            How it works →
          </a>
        </p>
      </figcaption>
    </figure>
  );
}

export const Hero = () => (
  <section id="top" aria-labelledby="hero-title" className="relative overflow-hidden pt-28 pb-14 sm:pt-32 lg:pb-20">
    <div aria-hidden="true" className="r-grid-bg pointer-events-none absolute inset-0" />
    <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.02fr_1fr] lg:gap-14">
      <div>
        <p className="r-label flex items-center gap-2 text-accent">
          <span aria-hidden="true" className="inline-block h-px w-6 bg-accent" />
          {P.eyebrow}
        </p>
        <h1 id="hero-title" className="mt-5 text-4xl font-semibold tracking-tight text-fg sm:text-5xl lg:text-[3.4rem] lg:leading-[1.05]">
          Hi, I'm {P.name}
        </h1>
        <p className="mt-3 text-xl font-medium text-muted sm:text-2xl">{P.title}</p>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-[1.05rem]">{P.intro}</p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a href="#projects" className={buttonCls.primary}>
            Explore Projects
            <span aria-hidden="true">↓</span>
          </a>
          <a href={P.github} target="_blank" rel="noopener noreferrer" className={buttonCls.secondary}>
            <FaGithub aria-hidden className="h-4 w-4" />
            View GitHub
          </a>
          <a href="#contact" className={buttonCls.secondary}>
            Contact Me
          </a>
          {P.resumeUrl && (
            <a href={P.resumeUrl} download className={buttonCls.ghost}>
              Download Resume
            </a>
          )}
        </div>

        <ViewModeToggle className="mt-8" />
      </div>

      <HeroMedia />
    </div>
  </section>
);
