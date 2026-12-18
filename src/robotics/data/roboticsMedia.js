import { withBase } from "../../lib/paths.js";

/**
 * Central registry of robotics media. Files live in `public/robotics/media/`
 * and are served unhashed at `<base>/robotics/media/...`.
 *
 * Every entry is real project output copied from the project repositories.
 * `provenance` is shown next to the media so visitors know exactly what they
 * are looking at. To add a recording, drop the file into the folder and add
 * an entry here — components handle missing files gracefully (they hide
 * themselves instead of showing a broken player).
 *
 * Entry shape:
 *   kind: "video" | "image"
 *   src / sources: URL, or [{ src, type }] for multiple video encodings
 *   poster: still frame shown before playback / when a video fails
 *   fallbackImage: shown if no video source can be played (e.g. old Safari + WebM)
 *   width/height: intrinsic size (prevents layout shift)
 *   paper: true for white-background matplotlib figures
 */
const m = (path) => withBase(`robotics/media/${path}`);

export const roboticsMedia = {
  /* ------------------------------ RoboMotion ----------------------------- */
  robomotionDisturbed: {
    kind: "video",
    sources: [{ src: m("robomotion/demo_rrt_connect_disturbed.mp4"), type: "video/mp4" }],
    poster: m("robomotion/demo_still_t1.1.png"),
    width: 960,
    height: 540,
    title: "Reach over a wall with a 30 N push",
    caption:
      "RRT-Connect path, PD + gravity compensation. A 30 N push hits the hand at t = 1.0–1.2 s; the arm absorbs it and still reaches the target.",
    provenance:
      "Recorded MuJoCo simulation, rendered from logged states by RoboMotion's replay script",
  },
  robomotionNominal: {
    kind: "video",
    sources: [{ src: m("robomotion/demo_rrt_connect_nominal.mp4"), type: "video/mp4" }],
    poster: m("robomotion/demo_still_t1.1.png"),
    width: 960,
    height: 540,
    title: "Nominal run (no disturbance)",
    caption: "Same smoothed RRT-Connect trajectory executed with PD + gravity compensation.",
    provenance: "Recorded MuJoCo simulation",
  },
  robomotionPdOnly: {
    kind: "video",
    sources: [{ src: m("robomotion/demo_pd_only_nominal.mp4"), type: "video/mp4" }],
    poster: m("robomotion/demo_pd_only_contact.png"),
    width: 960,
    height: 540,
    title: "Failure case: PD control only",
    caption:
      "Without gravity compensation the arm sags behind its plan; the hand contacts the wall at t = 2.664 s and the safety monitor stops the run.",
    provenance: "Recorded MuJoCo simulation (intentional controller comparison)",
  },
  robomotionTreesRrtConnect: {
    kind: "image",
    src: m("robomotion/plots/rrt_connect_paths_task_space.png"),
    width: 1350,
    height: 600,
    paper: true,
    title: "RRT-Connect trees and paths",
    caption:
      "The two search trees (blue from the start, green from the goal), the raw path (dashed) and the shortcut path (orange), projected into task space. Grey bar: the wall.",
    provenance: "Plot generated from the demo run (configs/demo.yaml)",
  },
  robomotionTreesRrt: {
    kind: "image",
    src: m("robomotion/plots/rrt_paths_task_space.png"),
    width: 1350,
    height: 600,
    paper: true,
    title: "RRT exploration on the same demo",
    caption:
      "Single-tree RRT on the same problem needed 15,057 nodes (vs 78 for RRT-Connect) before reaching the goal.",
    provenance: "Plot generated from the demo run with --planner rrt",
  },
  robomotionExecution: {
    kind: "image",
    src: m("robomotion/plots/rrt_connect_execution_disturbed.png"),
    width: 1500,
    height: 900,
    paper: true,
    title: "Joint tracking and torques under a push",
    caption:
      "The yellow band marks the 30 N push. Tracking error peaks at about 23 mrad and returns to zero; torques stay well inside the 87 N·m limit.",
    provenance: "Plot generated from the logged execution (mj_step at 500 Hz)",
  },
  robomotionPdOnlyExecution: {
    kind: "image",
    src: m("robomotion/plots/pd_only_execution_nominal.png"),
    width: 1500,
    height: 900,
    paper: true,
    title: "PD-only execution (failure)",
    caption: "Plain PD lags the reference under gravity until the contact monitor aborts the run.",
    provenance: "Plot generated from the logged execution",
  },
  robomotionRuntimeCdf: {
    kind: "image",
    src: m("robomotion/plots/planner_runtime_cdf.png"),
    width: 960,
    height: 540,
    paper: true,
    title: "Planner runtime (held-out, 48 problems × 2 seeds)",
    caption: "Share of planning problems solved within a given time. RRT-Connect solves almost everything in a few milliseconds.",
    provenance: "Held-out benchmark (configs/heldout.yaml), run once after the protocol freeze",
  },
  robomotionTrackingError: {
    kind: "image",
    src: m("robomotion/plots/execution_tracking_error.png"),
    width: 960,
    height: 540,
    paper: true,
    title: "Worst tracking error per run, by controller",
    caption: "Adding gravity compensation cuts the worst-case tracking error about 5×.",
    provenance: "Held-out benchmark, 20 execution scenarios × 4 conditions",
  },
  robomotionShortcut: {
    kind: "image",
    src: m("robomotion/plots/shortcut_lengths.png"),
    width: 720,
    height: 630,
    paper: true,
    title: "Path length before and after shortcutting",
    caption: "Shortcutting never lengthens a path; median RRT-Connect length change −16.2 %.",
    provenance: "Held-out benchmark",
  },

  /* ----------------------------- FusionTrack3D ---------------------------- */
  fusionSynthetic: {
    kind: "video",
    sources: [{ src: m("fusiontrack3d/fusiontrack3d_synthetic.webm"), type: "video/webm" }],
    fallbackImage: m("fusiontrack3d/demo_synthetic.gif"),
    poster: m("fusiontrack3d/fusiontrack3d_synthetic_poster.png"),
    width: 808,
    height: 320,
    title: "Pipeline output on the synthetic test scene",
    caption:
      "Left: camera view with tracked boxes, IDs, class, score and fused range. Right: bird's-eye view with measured (filled) and predicted (ring) tracks. Fixed 2 FPS replay.",
    provenance:
      "Synthetic test scene, not real sensor data — nuScenes imagery cannot be redistributed. Real-data numbers are in the results below.",
    synthetic: true,
  },
  fusionErrorByRange: {
    kind: "image",
    src: m("fusiontrack3d/plots/fusion_error_by_range.png"),
    width: 768,
    height: 432,
    paper: true,
    title: "Fusion error by range (nuScenes held-out)",
    caption: "BEV position error of the robust fused estimate vs the naive frustum median, binned by distance.",
    provenance: "nuScenes v1.0-mini held-out scenes 0103 and 0916 (custom subset metric)",
  },
  fusionRobustness: {
    kind: "image",
    src: m("fusiontrack3d/plots/robustness.png"),
    width: 1080,
    height: 432,
    paper: true,
    title: "Robustness to seeded sensor perturbations",
    caption: "A 1° camera-yaw miscalibration hurts fusion most; missing LiDAR frames hurt tracking most.",
    provenance: "Same held-out frames with seeded software perturbations",
  },
  fusionLatency: {
    kind: "image",
    src: m("fusiontrack3d/plots/latency.png"),
    width: 768,
    height: 384,
    paper: true,
    title: "Detector latency by backend (Apple M5)",
    caption: "p50 inference time per 640×640 frame for each inference backend.",
    provenance: "Single-machine measurement; preloaded frames, I/O excluded",
  },
};
