import { Reveal } from "../components/Reveal.jsx";

/** Technical project specifications (all verifiable in the project repos). */
const HIGHLIGHTS = [
  { value: "7-DOF", title: "Robotic Manipulation", detail: "Franka Emika Panda" },
  { value: "500 Hz", title: "Physics Simulation", detail: "MuJoCo control loop" },
  { value: "3D", title: "Perception & Tracking", detail: "Camera–LiDAR sensor fusion" },
  { value: "C++17", title: "Robotics Development", detail: "Eigen and CMake" },
];

export const Highlights = () => (
  <section aria-label="Technical highlights" className="relative">
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
        {HIGHLIGHTS.map((h, i) => (
          <Reveal as="li" key={h.title} delay={i * 70} className="bg-surface px-5 py-5 sm:px-6 sm:py-6">
            <p className="font-mono text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{h.value}</p>
            <p className="mt-2 text-sm font-medium text-fg">{h.title}</p>
            <p className="mt-0.5 font-mono text-xs text-subtle">{h.detail}</p>
          </Reveal>
        ))}
      </ul>
    </div>
  </section>
);
