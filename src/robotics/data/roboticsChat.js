import { roboticsProjects, getProject } from "./roboticsProjects.js";
import { roboticsSkills } from "./roboticsSkills.js";
import { roboticsProfile } from "./roboticsProfile.js";
import { withBase } from "../../lib/paths.js";

/**
 * Knowledge base + suggested questions for the robotics chatbot.
 * Built entirely from the verified robotics data files, so answers can never
 * drift from what the page shows.
 */

const home = (anchor) => withBase(`robotics/#${anchor}`);
const caseStudy = (slug) => withBase(`robotics/projects/${slug}/`);

export const roboticsSeedQuestions = [
  "Tell me about RoboMotion",
  "How does your motion planner work?",
  "Explain your inverse kinematics implementation",
  "What is FusionTrack3D?",
  "Which robotics algorithms have you implemented?",
  "Tell me about your C++ experience",
  "Have you worked with physical robots or simulation?",
];

export function buildRoboticsCorpus() {
  const chunks = [];
  const push = (c) => chunks.push({ id: `r${chunks.length + 1}`, ...c });

  for (const p of roboticsProjects) {
    const src = { section: "Project", project: p.title, link: home(p.slug) };
    push({ ...src, title: `${p.title} — overview`, text: `${p.title} (${p.subtitle}): ${p.description} ${p.plainSummary} Stack: ${p.stack.join(", ")}. Scope: ${p.scope}.` });
    push({ ...src, title: `${p.title} — capabilities`, text: `${p.title} implements: ${p.capabilities.join("; ")}.` });
    for (const s of p.sections) {
      push({ ...src, link: caseStudy(p.slug), title: `${p.title} — ${s.title}`, text: `${p.title} ${s.title}: ${s.plain} ${s.points.join(" ")}` });
    }
    push({
      ...src,
      link: caseStudy(p.slug),
      title: `${p.title} — results`,
      text: `${p.title} results: ${p.results.rows.map((r) => `${r.metric}: ${r.value} (${r.detail})`).join("; ")}. ${p.results.context}`,
    });
    push({ ...src, link: caseStudy(p.slug), title: `${p.title} — limitations`, text: `${p.title} limitations: ${p.limitations.join(" ")}` });
    push({
      ...src,
      link: caseStudy(p.slug),
      title: `${p.title} — challenges`,
      text: `${p.title} engineering challenges: ${p.challenges.map((c) => `${c.title}: ${c.body}`).join(" ")}`,
    });
  }

  for (const g of roboticsSkills) {
    push({ section: "Skills", title: g.title, text: `Robotics skills — ${g.title}: ${g.items.join(", ")}.`, link: home("skills") });
  }

  push({ section: "Projects", title: "Hardware vs simulation", text: `${roboticsProfile.projectScope} Physical robot hardware, real robot deployment.`, link: home("education") });
  push({
    section: "Contact",
    title: "Contact",
    text: `Contact, email, hire, reach out, opportunities: ${roboticsProfile.contact.body} Email ${roboticsProfile.email}; GitHub ${roboticsProfile.github}. The contact form on this page goes straight to his inbox.`,
    link: home("contact"),
  });
  for (const ed of roboticsProfile.education) {
    push({ section: "Education", title: ed.school, text: `${ed.degree}, ${ed.school}, GPA ${ed.gpa}, ${ed.start} – ${ed.end}.`, link: home("education") });
  }
  push({ section: "Playground", title: "Robotics Playground", text: "The Robotics Playground on this page runs an interactive RRT / RRT-Connect planner and a 2-D arm inverse-kinematics demo in the browser. They are separate JavaScript educational implementations, not the C++ RoboMotion code; all metrics are measured live.", link: home("playground") });

  return chunks;
}

/* ------------------------------ curated answers ---------------------------- */

const rm = () => getProject("robomotion");
const ft = () => getProject("fusiontrack3d");
const src = (slug, title, anchor) => ({
  id: `${slug}-${anchor || "home"}`,
  section: "Project",
  project: title,
  title,
  link: anchor === "case" ? caseStudy(slug) : home(anchor || slug),
});

export const roboticsAnswers = {
  hardware: () => ({
    text:
      "For the projects on this site: **simulation and recorded datasets, not physical hardware.** RoboMotion runs entirely in MuJoCo with a simulated Franka Panda — it has never driven a real robot, and its near-zero tracking errors come from using the simulator's own exact model, which wouldn't hold on hardware. FusionTrack3D runs offline on recorded nuScenes sensor data, not on a vehicle.\n\nWhat carries over is the engineering: kinematics validated against MuJoCo to ~1e-15 m, controllers tested under disturbances, and planners evaluated on a held-out benchmark.",
    sources: [{ id: "scope", section: "Projects", title: "Project scope", link: home("education") }],
  }),
  robomotion: () => ({
    text:
      `**RoboMotion** is a C++17 framework for a simulated 7-DOF Franka Emika Panda in MuJoCo. Given a target gripper pose it solves inverse kinematics (adaptive damped least squares, 16 seeded starts), plans a collision-free path with RRT or RRT-Connect, shortcut-smooths it, time-scales it with quintic segments within velocity/acceleration limits, and tracks it with a PD + gravity-compensation torque controller at 500 Hz.\n\nOn a held-out benchmark run once after a protocol freeze: RRT-Connect solved **96 / 96** planning problems (p50 0.34 ms), and PD + gravity succeeded **20 / 20** even with a 30 N push, while plain PD succeeded 0 / 20. It's simulation-only. Source: ${rm().repo}`,
    sources: [src("robomotion", "RoboMotion"), src("robomotion", "RoboMotion case study", "case")],
    follow: "robomotion",
  }),
  planner: () => ({
    text:
      "In **RoboMotion**, planning happens in the arm's 7-D joint space. First a straight-line 'direct' move is checked — on the held-out set it only works 23 / 48 times. Otherwise **RRT-Connect** grows two trees (from start and goal) toward each other with 0.35 rad steps, swapping trees each iteration, until they join. Every edge is collision-checked with MuJoCo at 0.02 rad resolution using 13 mm padding.\n\nThe found path is shortcut-smoothed (200 seeded attempts), time-scaled with quintic segments, and then independently re-validated at 0.005 rad with a 10 mm clearance. Held-out: RRT-Connect 96 / 96 solved (p50 0.34 ms) vs RRT 79 / 96 (p50 2.45 ms). You can try a 2-D version in the Robotics Playground.",
    sources: [src("robomotion", "RoboMotion — Motion Planning", "case"), { id: "pg", section: "Playground", title: "Robotics Playground", link: home("playground") }],
    follow: "robomotion",
  }),
  ik: () => ({
    text:
      "RoboMotion's IK is **weighted damped least squares**: Δq = Jᵀ(JJᵀ + λ²I)⁻¹e on the 6-D pose error, with the geometric Jacobian computed alongside a hand-written forward-kinematics chain (agrees with MuJoCo to ≤ 1.2e-15 m). Damping is **adaptive** — it grows as the smallest singular value of J drops below 0.05, which keeps steps bounded near singularities. Steps are capped at 0.3 rad and clamped to joint limits, and because that isn't monotone the solver returns its best iterate.\n\nIt runs **16 seeded starts** and keeps the collision-free solution nearest the current pose. Held-out: 48 / 50 targets solved; the other 2 had only colliding solutions.",
    sources: [src("robomotion", "RoboMotion — Kinematics", "case")],
    follow: "robomotion",
  }),
  control: () => ({
    text:
      "Control runs every MuJoCo step (500 Hz): τ = Kp(q_des − q) + Kd(q̇_des − q̇) + τ_comp, clamped to ±87 / ±12 N·m, with τ_comp = 0 (PD only), g(q) (gravity) or c(q, q̇) + g(q) (bias) from MuJoCo inverse dynamics. Gravity compensation is what makes it work: on the held-out set PD + gravity succeeded 20 / 20 (and 20 / 20 with a 30 N push) while plain PD succeeded 0 / 20. Caveat: compensation uses the simulator's exact model, so accuracy is idealised.",
    sources: [src("robomotion", "RoboMotion — Dynamics and Control", "case")],
    follow: "robomotion",
  }),
  fusion: () => ({
    text:
      `**FusionTrack3D** is an offline Python pipeline on the nuScenes v1.0-mini dataset. A YOLO11n detector (ONNX Runtime, CPU) finds objects in the front camera; LiDAR points that fall inside each box — after occlusion ordering, depth clustering and MAD outlier rejection — give the 3D position. A world-frame constant-velocity Kalman filter with Hungarian assignment tracks each object over time.\n\nOn held-out scenes the robust fusion had a BEV position MAE of **1.32 m** vs 2.66 m for a naive baseline, and fused 3D tracking reached MOTA 0.307 vs 0.101 for a camera-only tracker (13 vs 73 ID switches). These are custom subset metrics, not official nuScenes benchmark numbers, and it has never run on a real vehicle. Source: ${ft().repo}`,
    sources: [src("fusiontrack3d", "FusionTrack3D"), src("fusiontrack3d", "FusionTrack3D case study", "case")],
    follow: "fusiontrack3d",
  }),
  algorithms: () => ({
    text:
      "Implemented across the two projects:\n• **Kinematics:** forward kinematics, geometric Jacobian, adaptive damped-least-squares IK with multi-start (RoboMotion)\n• **Planning:** RRT, RRT-Connect, MuJoCo collision checking, random shortcut smoothing, quintic time scaling with velocity/acceleration limits (RoboMotion)\n• **Control:** PD torque control with gravity and Coriolis + gravity compensation (RoboMotion)\n• **Perception:** RANSAC ground removal, time-synchronised camera–LiDAR transforms, frustum association with depth clustering and MAD filtering (FusionTrack3D)\n• **Tracking:** constant-velocity Kalman filter (Joseph form), Mahalanobis gating, Hungarian assignment, CLEAR-MOT / IDF1 evaluation (FusionTrack3D)",
    sources: [src("robomotion", "RoboMotion"), src("fusiontrack3d", "FusionTrack3D")],
  }),
  cpp: () => ({
    text:
      "Gaurav's main C++ robotics work is **RoboMotion**, written in **C++17** with Eigen, built with CMake + Ninja, and integrated with the MuJoCo C API (mjSpec model edits, scratch mjData for collision checks, mj_step execution). It includes 12 C++ test programs with 2,043 checks — FK vs MuJoCo, Jacobians vs finite differences, planners on an analytic 2-D world, and real-physics controller tests — recorded passing locally on macOS.",
    sources: [src("robomotion", "RoboMotion"), { id: "skills", section: "Skills", title: "Robotics skills", link: home("skills") }],
  }),
  ros: () => ({
    text:
      "Neither project uses ROS 2, MoveIt, Nav2 or Gazebo — RoboMotion deliberately lists ROS as out of scope and implements planning and control directly on MuJoCo. ROS 2 / MoveIt integration is listed as a next step on this page. To be clear about scope: no ROS experience is claimed here.",
    sources: [src("robomotion", "RoboMotion — limitations", "case")],
  }),
  results: () => ({
    text:
      "Headline results (all from held-out evaluations in the repos):\n• **RoboMotion:** RRT-Connect 96 / 96 solved (p50 0.34 ms) vs RRT 79 / 96; IK 48 / 50; PD + gravity 20 / 20 with a 30 N push vs 0 / 20 for plain PD; 9 / 9 impossible requests rejected.\n• **FusionTrack3D:** fusion BEV MAE 1.32 m vs 2.66 m naive; MOTA 0.307 vs 0.101 camera-only; 26.3 ms/frame end to end on a laptop CPU.\nBoth are simulation / offline-dataset results.",
    sources: [src("robomotion", "RoboMotion results", "case"), src("fusiontrack3d", "FusionTrack3D results", "case")],
  }),
  playground: () => ({
    text:
      "The **Robotics Playground** has two browser demos: an RRT / RRT-Connect planner where you can drag obstacles, start and goal and compare nodes, collision checks, compute time and path length; and a 3-link arm IK demo using damped least squares with joint limits. They're separate JavaScript implementations for teaching — not the C++ RoboMotion code — and every number is measured live.",
    sources: [{ id: "pg", section: "Playground", title: "Robotics Playground", link: home("playground") }],
  }),
};

/** Extra detail for "tell me more" after a project answer. */
export const roboticsFollowUps = {
  robomotion: () => {
    const p = rm();
    return {
      text: `More on **RoboMotion** — engineering challenges:\n${p.challenges.map((c) => `• **${c.title}:** ${c.body}`).join("\n")}\n\nLimitations: ${p.limitations.slice(0, 3).join(" ")}`,
      sources: [src("robomotion", "RoboMotion case study", "case")],
    };
  },
  fusiontrack3d: () => {
    const p = ft();
    return {
      text: `More on **FusionTrack3D** — engineering challenges:\n${p.challenges.map((c) => `• **${c.title}:** ${c.body}`).join("\n")}\n\nLimitations: ${p.limitations.slice(0, 3).join(" ")}`,
      sources: [src("fusiontrack3d", "FusionTrack3D case study", "case")],
    };
  },
};
