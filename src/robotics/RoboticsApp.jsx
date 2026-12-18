import { RoboticsShell } from "./components/RoboticsShell.jsx";
import { Hero } from "./sections/Hero.jsx";
import { Highlights } from "./sections/Highlights.jsx";
import { Projects } from "./sections/Projects.jsx";
import { Playground } from "./sections/Playground.jsx";
import { Skills } from "./sections/Skills.jsx";
import { Education } from "./sections/Education.jsx";
import { GitHubRobotics } from "./sections/GitHubRobotics.jsx";
import { Contact } from "./sections/Contact.jsx";

export default function RoboticsApp() {
  return (
    <RoboticsShell onHome>
      <Hero />
      <Highlights />
      <Projects />
      <Playground />
      <Skills />
      <Education />
      <GitHubRobotics />
      <Contact />
    </RoboticsShell>
  );
}
