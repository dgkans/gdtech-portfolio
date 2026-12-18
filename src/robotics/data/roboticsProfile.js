import { siteConfig } from "../../data/config.js";

/**
 * Web3Forms access key for the robotics contact form, registered to the robotics
 * inbox (gaurav.des.717@gmail.com). Public by design, like every Web3Forms key.
 * `VITE_ROBOTICS_WEB3FORMS_KEY` overrides it without editing this file.
 */
const ROBOTICS_FORM_KEY = "a7c2d593-df78-4469-88dd-4699fe6613b8";
const roboticsFormKey =
  String(import.meta.env?.VITE_ROBOTICS_WEB3FORMS_KEY ?? "").trim() || ROBOTICS_FORM_KEY;

/**
 * Robotics-portfolio identity and copy.
 *
 * `email` is the robotics contact address. It is deliberately never rendered:
 * visitors reach out through the contact form, and Web3Forms delivers each
 * message to the inbox that `web3formsKey` was created for.
 */
export const roboticsProfile = {
  name: "Gaurav Desai",
  eyebrow: "Robotics & Autonomous Systems",
  title: "Robotics Software Engineer",
  intro:
    "I build robotics software for perception, motion planning, and control using C++ and Python. My work explores 3D sensor fusion, robotic manipulation, collision-aware planning, and physics-based simulation.",

  githubUser: siteConfig.github,
  email: "gaurav.des.717@gmail.com",
  web3formsKey: roboticsFormKey,

  /**
   * Résumé download. Only set this to a robotics-specific résumé file once one
   * exists (e.g. `withBase("Gaurav_Desai_Robotics_Resume.pdf")` with the PDF in
   * `robotics/public/`). While null, no download button is rendered.
   */
  resumeUrl: null,

  /**
   * Plain statement of what the projects on this page run on, used by the
   * Education section and the chatbot. It describes the projects only.
   */
  projectScope:
    "RoboMotion and FusionTrack3D are independent projects: RoboMotion runs in physics simulation (MuJoCo) and FusionTrack3D on recorded sensor data (nuScenes). Neither has been deployed on physical hardware.",

  contact: {
    heading: "Let's Build Intelligent Systems",
    body:
      "I'm interested in robotics software engineering, autonomous systems, perception, motion planning, simulation, and control opportunities across the United States.",
  },

  education: [
    {
      school: "California State University, Fullerton",
      degree: "Master of Science in Computer Science",
      // GPA as provided for the robotics portfolio. Note: the PDF résumé lists 3.93.
      gpa: "3.94 / 4.0",
      start: "Aug 2024",
      end: "May 2026",
    },
  ],
};
