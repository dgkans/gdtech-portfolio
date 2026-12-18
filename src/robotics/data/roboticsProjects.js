/**
 * Robotics projects — single source of truth for the showcase, case studies,
 * GitHub section and chatbot.
 *
 * ACCURACY RULES (please keep when editing):
 *  - Every number must come from the project repository (README / RESULTS /
 *    docs). The `source` fields say where.
 *  - RoboMotion is simulation-only. Never imply hardware deployment.
 *  - Leave `repo` null for projects without a public repository; the UI then
 *    hides every GitHub button for that project.
 *
 * Verified against:
 *  - https://github.com/dgkans/RoboMotion     (commit 034ec69, Dec 2026)
 *  - https://github.com/dgkans/FusionTrack3D  (commit 91c1920, Dec 2026)
 */

/* -------------------------------------------------------------------------- */
/* RoboMotion                                                                  */
/* -------------------------------------------------------------------------- */

const robomotion = {
  slug: "robomotion",
  title: "RoboMotion",
  subtitle: "Robotic Manipulation, Motion Planning & Control",
  repo: "https://github.com/dgkans/RoboMotion",
  repoName: "RoboMotion",
  license: "MIT",
  scope: "Simulation only · MuJoCo 4.1.0 · Franka Emika Panda (MuJoCo Menagerie model)",
  description:
    "A C++17 robotics framework implementing kinematics, collision-aware motion planning, trajectory generation, and torque control for a simulated Franka Emika Panda 7-DOF robotic arm using MuJoCo.",
  plainSummary:
    "You tell a simulated robot arm where its gripper should go. RoboMotion works out which joint angles get it there, plans a path around the table and obstacles, smooths and times that path within the motors' limits, and computes the torque each motor needs to follow it — even when the arm is pushed mid-motion. The math is written from scratch in C++; MuJoCo only provides the physics.",
  stack: ["C++17", "Eigen", "MuJoCo", "CMake", "Ninja", "Python"],
  heroMedia: "robomotionDisturbed",
  gallery: [
    "robomotionDisturbed",
    "robomotionPdOnly",
    "robomotionTreesRrtConnect",
    "robomotionTreesRrt",
    "robomotionExecution",
    "robomotionRuntimeCdf",
    "robomotionTrackingError",
    "robomotionShortcut",
  ],

  /** Headline numbers for the showcase card (held-out benchmark unless noted). */
  keyResults: [
    { value: "96 / 96", label: "RRT-Connect planning problems solved", note: "held-out, p50 0.34 ms" },
    { value: "20 / 20", label: "PD + gravity runs succeeded with a 30 N push", note: "PD only: 0 / 20" },
    { value: "48 / 50", label: "IK targets solved", note: "other 2 had only colliding solutions" },
    { value: "9 / 9", label: "Impossible requests rejected", note: "unreachable, blocked, invalid start" },
  ],

  capabilities: [
    "Forward kinematics",
    "Geometric Jacobian computation",
    "Adaptive damped least-squares inverse kinematics",
    "Joint-limit enforcement",
    "Multiple seeded IK solutions (16 starts)",
    "Collision-aware goal selection",
    "RRT",
    "RRT-Connect",
    "Random shortcut path smoothing",
    "Quintic trajectory time scaling",
    "Joint velocity and acceleration constraints",
    "PD torque control",
    "Gravity compensation",
    "Coriolis + gravity (bias) compensation",
    "Physics-based simulation at 500 Hz",
  ],

  architecture: {
    title: "Planning-to-control pipeline",
    description:
      "From a target pose to motor torques. Collision checking is a shared service: IK, both planners and the shortcutter all query it. The controller closes the loop on measured joint state every 2 ms.",
    nodes: [
      { id: "target", label: "Target pose", sub: "pose from YAML config", detail: "Input from a YAML config: start joint angles, target gripper position (m) and orientation (quaternion), the scene, and which planner and controller to use." },
      { id: "ik", label: "Inverse kinematics", sub: "Adaptive DLS · 16 seeds", detail: "Weighted damped least-squares with damping that grows near singularities, clamped to joint limits, returning the best iterate. 16 seeded starts; the collision-free solution nearest the current pose wins. Success: ≤ 1 mm and ≤ 0.5°." },
      { id: "collision", label: "Collision checking", sub: "MuJoCo contacts · 10 mm", detail: "Writes a configuration into a scratch mjData and runs mj_kinematics + mj_collision. Robot–obstacle contacts closer than the padding are forbidden. Plans with 13 mm padding; every final path is independently re-checked with 10 mm clearance at 0.005 rad resolution." },
      { id: "planning", label: "Motion planning", sub: "RRT · RRT-Connect", detail: "Sampling-based planners in 7-D joint space: 0.35 rad steps, Euclidean nearest neighbour, 20,000-iteration budget. A straight-line 'direct' baseline is reported for every problem so the planner's value is visible." },
      { id: "smoothing", label: "Path smoothing", sub: "Random shortcutting", detail: "200 seeded iterations that drop intermediate waypoints whenever the direct edge between two waypoints is collision-free. Endpoints never move and length never increases (tested)." },
      { id: "trajectory", label: "Trajectory generation", sub: "Quintic time scaling", detail: "Stop-at-waypoint quintic segments. Each segment gets the shortest duration that respects every joint's velocity and acceleration limit, plus a 5 % margin, and is re-checked for collisions every 2 ms." },
      { id: "controller", label: "Torque controller", sub: "PD + gravity / bias", detail: "τ = Kp(q_des − q) + Kd(q̇_des − q̇) + τ_comp, clamped to ±87 / ±12 N·m. τ_comp comes from MuJoCo inverse dynamics: none (PD only), g(q), or c(q, q̇) + g(q)." },
      { id: "physics", label: "MuJoCo physics", sub: "mj_step · 500 Hz", detail: "Franka Panda from MuJoCo Menagerie with the arm actuators converted to pure torque motors. 2 ms timestep. Safety monitors abort a run on forbidden contact, joint-limit, velocity or tracking-error violations." },
      { id: "feedback", label: "State feedback", sub: "q, q̇ every 2 ms", detail: "Measured joint positions and velocities are fed back to the controller at every physics step. Torques, errors and contacts are logged for plots and the replay video." },
    ],
    edges: [
      ["target", "ik"],
      ["ik", "collision"],
      ["collision", "planning"],
      ["planning", "smoothing"],
      ["smoothing", "trajectory"],
      ["trajectory", "controller"],
      ["controller", "physics"],
      ["physics", "feedback"],
      ["feedback", "controller", { loop: true, label: "closed loop · 500 Hz" }],
    ],
    layouts: {
      wide: {
        cols: 5,
        rows: 2,
        flow: "h",
        at: {
          target: [0, 0], ik: [1, 0], collision: [2, 0], planning: [3, 0], smoothing: [4, 0],
          trajectory: [4, 1], controller: [3, 1], physics: [2, 1], feedback: [1, 1],
        },
      },
      narrow: {
        cols: 1,
        rows: 9,
        flow: "v",
        at: {
          target: [0, 0], ik: [0, 1], collision: [0, 2], planning: [0, 3], smoothing: [0, 4],
          trajectory: [0, 5], controller: [0, 6], physics: [0, 7], feedback: [0, 8],
        },
      },
    },
  },

  /** Expandable technical sections (showcase + case study). */
  sections: [
    {
      id: "kinematics",
      title: "Kinematics",
      plain:
        "Forward kinematics answers “if the joints are at these angles, where is the gripper?”. Inverse kinematics answers the reverse question, carefully handling awkward poses where the arm loses mobility.",
      points: [
        "Hand-written link-transform chain using the Franka modified-DH constants from the MJCF body tree; agrees with MuJoCo to ≤ 1.2 × 10⁻¹⁵ m over 200 seeded states.",
        "Geometric Jacobian computed in the same pass; matches mj_jacSite to ≤ 3.1 × 10⁻¹⁵ and central finite differences to ≤ 3.8 × 10⁻¹⁰.",
        "Weighted damped least-squares IK (orientation weight 0.5 m/rad) with damping that grows as the smallest singular value approaches 0.05.",
        "Each step is limited to 0.3 rad and clamped to joint limits; because damping + clamping is not monotone the solver returns the best iterate.",
        "16 seeded starts (the first is the current pose); converged solutions are filtered by the collision checker and the one nearest the start is chosen.",
      ],
      math: [
        { label: "Forward kinematics", tex: String.raw`T_{\text{world}\leftarrow\text{tcp}}(q) = \prod_{i=1}^{7}\big(T_{\text{fixed},i}\,R_z(q_i)\big)\,T_{\text{hand}}\,T_{\text{tcp}}` },
        { label: "Jacobian column for revolute joint i", tex: String.raw`J_i = \begin{bmatrix} z_i \times (p_{\text{tcp}} - o_i) \\ z_i \end{bmatrix}` },
        { label: "Damped least-squares step", tex: String.raw`\Delta q = J_w^{\top}\left(J_w J_w^{\top} + \lambda^{2} I\right)^{-1} e_w` },
        { label: "Adaptive damping", tex: String.raw`\lambda^{2} = \begin{cases} \lambda_{\mathrm{min}}^{2} + \left(1 - (\sigma_{\mathrm{min}}/\varepsilon)^{2}\right)\lambda_{\mathrm{max}}^{2} & \sigma_{\mathrm{min}} < \varepsilon \\ \lambda_{\mathrm{min}}^{2} & \text{otherwise} \end{cases}` },
      ],
      source: "docs/kinematics.md",
    },
    {
      id: "planning",
      title: "Motion Planning",
      plain:
        "The planner randomly explores possible arm configurations and grows a tree of safe moves until it reaches the goal. RRT-Connect grows two trees — one from each end — toward each other, which is much faster.",
      points: [
        "RRT: goal bias 0.05, step 0.35 rad, linear nearest-neighbour search over flat node storage.",
        "RRT-Connect: extend/connect with tree swapping every iteration and a duplicate-free join.",
        "Same budget, seeds, metric and edge checker for both planners, so comparisons are paired.",
        "Held-out: RRT-Connect solved 96 / 96 (p50 0.34 ms); RRT solved 79 / 96 (p50 2.45 ms), with all 17 failures from the iteration limit — 10 of them in narrow slots.",
        "A straight-line joint move would have worked in only 23 / 48 held-out problems.",
      ],
      source: "docs/planning.md, RESULTS.md §3",
    },
    {
      id: "collision",
      title: "Collision Checking",
      plain:
        "Before any move is accepted, the virtual arm is placed in each pose along it and MuJoCo is asked whether it touches anything. A safety margin keeps the arm at least 1 cm from obstacles.",
      points: [
        "State check in a scratch mjData so planning never disturbs execution state (tested).",
        "mj_kinematics + mj_collision produces the same contact set as mj_forward (0 mismatches over 500 random states).",
        "Padding implemented by compiling the planning model from the spec with geom margins — editing margins on a compiled model leaves the broadphase stale (a real bug found during development).",
        "Edges are checked by discrete sampling at 0.02 rad; final paths are re-checked at 0.005 rad. This is not continuous collision detection.",
      ],
      source: "docs/planning.md",
    },
    {
      id: "trajectory",
      title: "Trajectory Generation",
      plain:
        "A path is just a list of poses. Trajectory generation adds timing: each segment starts and stops smoothly and is never faster than the motors' speed and acceleration limits allow.",
      points: [
        "Quintic profile with zero velocity and acceleration at every waypoint.",
        "Segment duration is the minimum that satisfies every joint's velocity and acceleration limit, plus 5 %.",
        "Every trajectory is sampled every 2 ms and checked for limits and collisions.",
        "Held-out: worst peak velocity ratio 0.952 and acceleration ratio 0.907 of the limits; shortcutting cut the median RRT-Connect motion time from 7.92 s to 3.70 s.",
      ],
      math: [
        { label: "Quintic time scaling", tex: String.raw`s(\tau) = 10\tau^{3} - 15\tau^{4} + 6\tau^{5}, \qquad \tau = t / T` },
        { label: "Minimum segment duration", tex: String.raw`T = 1.05\,\max\!\left(0.1,\ \max_j \frac{1.875\,|D_j|}{v_j},\ \max_j \sqrt{\frac{5.7735\,|D_j|}{a_j}}\right)` },
      ],
      source: "docs/planning.md",
    },
    {
      id: "control",
      title: "Dynamics and Control",
      plain:
        "500 times a second the controller computes motor torques: a spring-and-damper pull toward the planned pose, plus exactly the torque needed to hold the arm up against gravity.",
      points: [
        "Arm actuators converted to pure torque motors at load time (±87 / ±12 N·m limits).",
        "Three compensation modes: none (PD only), gravity g(q), and bias c(q, q̇) + g(q), from MuJoCo inverse dynamics in a scratch mjData.",
        "Gains Kp = (400, 400, 400, 400, 150, 100, 40) N·m/rad and Kd = (40, 40, 40, 40, 15, 10, 4) N·m·s/rad, chosen on dev scenes and then frozen.",
        "Held-out: PD + gravity succeeded 20 / 20, and 20 / 20 with a 30 N push; plain PD succeeded 0 / 20 (12 collisions, 8 stopped short). No run saturated the torque limits.",
      ],
      math: [
        { label: "Control law", tex: String.raw`\tau = K_p\,(q_d - q) + K_d\,(\dot q_d - \dot q) + \tau_{\text{comp}}, \qquad \tau_{\text{comp}} \in \{\,0,\ g(q),\ c(q,\dot q) + g(q)\,\}` },
      ],
      source: "docs/control.md",
    },
    {
      id: "simulation",
      title: "Simulation and Validation",
      plain:
        "One demo can be lucky, so RoboMotion ships a seeded benchmark: random start/goal problems in five kinds of scene, with a separate held-out set that was run exactly once after all settings were frozen.",
      points: [
        "Dev split (20 scenarios) for tuning; held-out split (50 scenarios + 9 known-impossible requests) run once after the protocol freeze.",
        "Five scene categories: free space, single box, multiple boxes, narrow slot, near joint limits.",
        "Every run writes a reproducible folder: summary JSON, paths, timed reference, execution logs, search trees, scene XML and config.",
        "Recorded in the repo: 12 C++ test programs (2,043 checks) and 24 Python workflow tests passing locally on macOS (Apple Silicon). The Linux build is not yet verified.",
      ],
      source: "RESULTS.md §2–4, docs/evaluation.md",
    },
  ],

  /** Results table rows — copied from RESULTS.md (held-out split). */
  results: {
    context:
      "Held-out benchmark: 50 scenarios + 9 known negatives, run once after all parameters were frozen. MuJoCo 4.1.0, Apple M5, single thread. Timings are wall-clock on one machine and will vary; counts are deterministic.",
    rows: [
      { metric: "IK success", value: "48 / 50 (96 %)", detail: "2 failures: every converged solution was in collision" },
      { metric: "Straight-line baseline", value: "23 / 48", detail: "Why a real planner is needed" },
      { metric: "RRT-Connect", value: "96 / 96 · p50 0.34 ms", detail: "p95 14.37 ms" },
      { metric: "RRT", value: "79 / 96 · p50 2.45 ms", detail: "17 iteration-limit failures, mostly narrow slots" },
      { metric: "Paired path length", value: "RRT-Connect shorter in 63 / 79", detail: "median 3.38 vs 4.81 rad" },
      { metric: "Shortcutting (RRT-Connect)", value: "−16.2 % length", detail: "median motion time 7.92 s → 3.70 s; 175 / 175 smoothed paths re-validated" },
      { metric: "PD + gravity", value: "20 / 20 · 20 / 20 pushed", detail: "tracking RMSE p50 3.91 mrad (5.65 with push)" },
      { metric: "PD only", value: "0 / 20", detail: "12 forbidden contacts, 8 final-pose misses" },
      { metric: "Known negatives rejected", value: "9 / 9", detail: "unreachable, blocked goal, invalid start" },
    ],
    source: "RESULTS.md",
  },

  challenges: [
    { title: "A silently ignored safety margin", body: "Editing collision margins on an already-compiled MuJoCo model left the broadphase's body margins stale, so near pairs were silently dropped. Fixed by compiling the planning model from the spec with the margins applied." },
    { title: "Sub-millimetre intrusions between samples", body: "The dense 0.005 rad re-check rejected 2 / 40 dev paths for 0.1–0.4 mm intrusions into the 10 mm zone between 0.02 rad edge samples. Planning with 13 mm and validating with an independent 10 mm checker fixed it without relying on the extra padding." },
    { title: "IK that got worse before it got better", body: "Damping plus joint-limit clamping is not monotone, so returning the last iterate could discard a better earlier solution. The solver now tracks and returns the best iterate." },
    { title: "Rotation log near π", body: "so3_log lost about 10⁻⁶ rad near π. Using the symmetric part of the rotation matrix and atan2 instead of acos restored precision." },
  ],

  limitations: [
    "Simulation only — this software has never driven a real robot.",
    "Gravity compensation uses the simulator's own exact model, so the near-zero final errors would not occur on real hardware; no model-mismatch study was done.",
    "Collision checking is discrete sampling (0.005 rad / 2 ms), not continuous collision detection.",
    "Small benchmark (50 held-out scenarios, 20 execution scenarios), so confidence intervals are wide.",
    "Stop-at-waypoint timing is conservative, not time-optimal.",
    "Out of scope: perception, ROS, grasping and real-time control. Linux build not yet verified.",
  ],

  /** Next steps derived from the documented limitations above. */
  future: [
    "Blended or time-optimal trajectory timing instead of stopping at every waypoint.",
    "A model-mismatch study: compensation with perturbed masses and sensor noise.",
    "Inertial feed-forward (M q̈_des) in the control law.",
    "Continuous collision checking along edges.",
    "Verify the Linux build and get the CI workflow passing on both platforms.",
    "ROS 2 / MoveIt integration and perception-driven targets.",
  ],

  caseStudy: {
    testingSection: "simulation",
    problem:
      "Moving a 7-joint arm to a target is not just geometry. The joint angles that reach the target may collide with the scene, a straight-line move may pass through obstacles, the path must respect motor limits, and the motors must actually produce the torques to follow it under gravity and disturbances. RoboMotion builds and measures that whole chain end to end in simulation.",
    objectives: [
      "Implement kinematics, IK, planning, smoothing, timing and torque control from scratch in C++17, using MuJoCo only for physics and contacts.",
      "Validate every component against analytic answers or MuJoCo itself.",
      "Measure planners and controllers honestly: paired comparisons, a frozen protocol and a held-out split run once.",
      "Make every result reproducible from a config file and a seed.",
    ],
    decisions: [
      { decision: "Hand-written FK chain instead of reading poses from MuJoCo", why: "Forces a real understanding of the kinematic chain and gives an independent check against the simulator (agreement ≤ 1.2 × 10⁻¹⁵ m)." },
      { decision: "Unmodified Menagerie Panda, all changes made in code", why: "Torque motors, TCP site, table and obstacles are added through mjSpec edits at load time, so every change is explicit and reviewable." },
      { decision: "Plan with 13 mm padding, validate with 10 mm", why: "Discrete edge sampling can miss sub-millimetre intrusions; an independent, denser validator judges every reported path." },
      { decision: "Protocol freeze before the held-out run", why: "No gain, limit, threshold or scenario rule changed after the dev benchmark, so held-out numbers are not tuned to the test set." },
    ],
    tradeoffs: [
      { choice: "Linear nearest-neighbour search", tradeoff: "Simple and fast enough for the observed tree sizes (p50 14–107 nodes), but would need a k-d tree for much larger trees." },
      { choice: "Stop-at-waypoint quintic timing", tradeoff: "Easy to verify against limits, but slower than blended or time-optimal profiles; shortcutting reduces the number of stops." },
      { choice: "Exact model-based gravity compensation", tradeoff: "Isolates the planning-and-control pipeline, but overstates achievable accuracy compared with a real robot." },
    ],
  },
};

/* -------------------------------------------------------------------------- */
/* FusionTrack3D                                                               */
/* -------------------------------------------------------------------------- */

const fusiontrack3d = {
  slug: "fusiontrack3d",
  title: "FusionTrack3D",
  subtitle: "3D Perception, Sensor Fusion & Object Tracking",
  repo: "https://github.com/dgkans/FusionTrack3D",
  repoName: "FusionTrack3D",
  license: "AGPL-3.0",
  scope: "Offline · nuScenes v1.0-mini · laptop CPU · CI passing on Ubuntu and macOS",
  description:
    "An offline Python pipeline that fuses front-camera detections with roof LiDAR from the nuScenes self-driving dataset to estimate where cars and pedestrians are in 3D, then tracks each one over time with a world-frame Kalman filter.",
  plainSummary:
    "The camera tells you what an object is; the LiDAR tells you how far away it is. FusionTrack3D joins the two: a YOLO11n detector finds objects in the image, LiDAR points inside each box give the distance, and a Kalman filter follows every object from frame to frame with a stable ID and a velocity. An evaluator then scores everything against the dataset's ground truth.",
  stack: ["Python", "NumPy", "SciPy", "OpenCV", "ONNX Runtime", "YOLO11n", "Matplotlib", "pytest"],
  heroMedia: "fusionSynthetic",
  gallery: ["fusionSynthetic", "fusionErrorByRange", "fusionRobustness", "fusionLatency"],

  keyResults: [
    { value: "1.32 m", label: "BEV position MAE, robust fusion", note: "naive baseline 2.66 m" },
    { value: "0.307", label: "2D MOTA, fused 3D tracker", note: "camera-only IoU tracker 0.101" },
    { value: "13 vs 73", label: "ID switches, fused vs camera-only", note: "IoU ≥ 0.5" },
    { value: "26.3 ms", label: "End-to-end p50 per frame (CPU)", note: "Apple M5, I/O excluded" },
  ],

  capabilities: [
    "Front-camera 2D detection with YOLO11n (ONNX Runtime CPU; CoreML and PyTorch optional)",
    "LiDAR ROI cropping and RANSAC ground removal",
    "Time-synchronised camera–LiDAR transforms through the world frame",
    "Occlusion-ordered frustum association",
    "Foreground depth clustering and MAD outlier rejection",
    "Explicit failure states instead of invented positions",
    "World-frame constant-velocity Kalman filter (Joseph-form update)",
    "Hungarian assignment with Mahalanobis + class gating",
    "Track lifecycle: tentative → confirmed → coasting → deleted",
    "Camera-only IoU tracker baseline",
    "Custom CLEAR-MOT / IDF1 evaluator and AP@0.5",
    "Seeded robustness perturbations (dropout, noise, miscalibration)",
    "Overlay + bird's-eye-view video and JSONL/CSV track export",
  ],

  /** Sensor & data facts shown in the case study. */
  facts: [
    { label: "Dataset", value: "nuScenes v1.0-mini (official mini_train / mini_val split)" },
    { label: "Sensors", value: "CAM_FRONT camera + LIDAR_TOP (32-beam) keyframes, ego poses, calibration" },
    { label: "Held-out", value: "scene-0103 and scene-0916, 81 keyframes" },
    { label: "Classes", value: "car, truck, bus, pedestrian" },
    { label: "Hardware", value: "Laptop CPU (Apple M5); no GPU required" },
  ],

  architecture: {
    title: "Late-fusion perception pipeline",
    description:
      "Camera and LiDAR are processed separately, aligned through time-synchronised transforms, fused per detection, then tracked in the world frame. A camera-only tracker runs alongside as a baseline.",
    nodes: [
      { id: "cam", label: "Front camera", sub: "CAM_FRONT", detail: "nuScenes front-camera keyframes (1600 × 900), letterboxed to 640 × 640 for the detector." },
      { id: "lidar", label: "LiDAR", sub: "LIDAR_TOP", detail: "32-beam roof LiDAR keyframes at 2 Hz, transformed into the ego frame." },
      { id: "poses", label: "Calib + poses", sub: "per-sensor time", detail: "Sensor calibration and per-message ego poses. Camera and LiDAR keyframes are tens of ms apart; the offset is measured per frame and frames over 0.1 s are excluded." },
      { id: "det", label: "2D detection", sub: "YOLO11n · ONNX", detail: "YOLO11n via ONNX Runtime on CPU, with shared letterbox, decode and NMS for every backend so backend comparisons isolate the forward pass. Score threshold 0.35." },
      { id: "pc", label: "Point cloud", sub: "ROI · RANSAC", detail: "ROI crop (x −5…80 m, y ±40 m), then a RANSAC ground plane among low points with a 0.2 m inlier band; low obstacles above the plane survive." },
      { id: "tf", label: "Transforms", sub: "LiDAR→world→cam", detail: "Points go LiDAR → ego(t_lidar) → world → ego(t_cam) → camera, compensating ego motion between the two capture times. No intra-scan deskewing." },
      { id: "fusion", label: "Late fusion", sub: "frustum · MAD", detail: "Points inside each shrunk box; nearer detections claim their points first; nearest substantial depth cluster; MAD outlier rejection; median position pushed back by a class-size prior. Failure states: no_lidar, too_few_points, ambiguous_depth." },
      { id: "track", label: "3D tracking", sub: "Kalman + Hungarian", detail: "6-state constant-velocity Kalman filter in the world frame, so velocities exclude ego motion. Gating: class group, 5 m, Mahalanobis d² ≤ 13.8. Confirmed after 2 hits; deleted after 1.6 s without updates." },
      { id: "base", label: "Camera-only", sub: "IoU baseline", detail: "Hungarian association on 1 − IoU with the same lifecycle but no motion model — the baseline the fused tracker is compared against." },
      { id: "out", label: "Outputs", sub: "video · JSONL/CSV", detail: "Camera overlay + bird's-eye-view MP4, tracks as JSONL and CSV, per-frame timing, calibration overlays and a run manifest." },
      { id: "eval", label: "Evaluation", sub: "AP · MOTA · IDF1", detail: "AP@0.5 against projected-3D-box ground truth, BEV fusion error, and a custom CLEAR-MOT / IDF1 implementation (unit-tested on hand examples). Ground truth is used by the evaluator only." },
    ],
    edges: [
      ["cam", "det"],
      ["lidar", "pc"],
      ["poses", "tf"],
      ["det", "fusion"],
      ["pc", "fusion"],
      ["tf", "fusion"],
      ["fusion", "track"],
      ["det", "base"],
      ["track", "out"],
      ["track", "eval"],
      ["base", "eval"],
    ],
    layouts: {
      wide: {
        cols: 5,
        rows: 3,
        flow: "h",
        at: {
          cam: [0, 0], det: [1, 0], base: [3, 0], eval: [4, 0],
          lidar: [0, 1], pc: [1, 1], fusion: [2, 1], track: [3, 1], out: [4, 1],
          poses: [0, 2], tf: [1, 2],
        },
      },
      narrow: {
        cols: 3,
        rows: 5,
        flow: "v",
        at: {
          cam: [0, 0], lidar: [1, 0], poses: [2, 0],
          det: [0, 1], pc: [1, 1], tf: [2, 1],
          base: [0, 2], fusion: [1, 2],
          track: [1, 3],
          eval: [0, 4], out: [2, 4],
        },
      },
    },
  },

  sections: [
    {
      id: "frames",
      title: "Coordinate Frames & Synchronisation",
      plain:
        "Camera and LiDAR don't capture at exactly the same moment while the car is moving. Every LiDAR point is carried through the world frame so it lands where the camera actually saw it.",
      points: [
        "Transforms follow a T_a_from_b convention and compose right to left.",
        "Camera–LiDAR offset is measured per frame and recorded; frames with |offset| > 0.1 s are excluded.",
        "The transform chain is covered by a hand-built table test with known answers.",
      ],
      math: [
        { label: "LiDAR (at t_ℓ) into the camera (at t_c)", tex: String.raw`T_{\text{cam}\leftarrow\text{ego}(t_\ell)} = T_{\text{ego}\leftarrow\text{cam}}^{-1}\; T_{\text{world}\leftarrow\text{ego}(t_c)}^{-1}\; T_{\text{world}\leftarrow\text{ego}(t_\ell)}` },
      ],
      source: "docs/algorithms.md",
    },
    {
      id: "fusion",
      title: "Camera–LiDAR Late Fusion",
      plain:
        "A box in the image also contains road, background and things in front of the object. The fusion step picks out the LiDAR points that belong to the object itself and ignores the rest.",
      points: [
        "Frustum points inside the detection box shrunk by 10 % to reduce edge bleeding.",
        "Detections processed near-to-far by box bottom edge; each claims its foreground points so occluders can't leak into objects behind them.",
        "Nearest depth cluster with ≥ 3 points and ≥ 30 % of the largest cluster, then MAD outlier rejection and a median.",
        "Object centre approximated with a class-size prior — this is not a 3D box regression (no size or yaw).",
        "Held-out: robust estimate BEV MAE 1.32 m (median 0.74 m, 88.9 % coverage) vs 2.66 m for the naive frustum median.",
      ],
      math: [
        { label: "MAD outlier test on depth (k = 3)", tex: String.raw`|d_i - \tilde d| \le k\,\sigma, \qquad \sigma = \max\!\big(1.4826\,\operatorname{median}_i |d_i - \tilde d|,\ 0.067\,\text{m}\big)` },
      ],
      source: "docs/algorithms.md, results/nuscenes/RESULTS.md",
    },
    {
      id: "tracking",
      title: "Multi-Object Tracking",
      plain:
        "Each object gets a filter that predicts where it will be next and corrects itself with every new measurement, so it keeps the same ID over time and gets a speed estimate.",
      points: [
        "State [x y z vx vy vz] in the world frame with white-noise acceleration; Joseph-form covariance update.",
        "Hungarian assignment (SciPy) on Mahalanobis distance with class-group and 5 m BEV gates.",
        "Lost tracks coast as predictions and keep their ID if re-associated within 1.6 s.",
        "Held-out (BEV, ≤ 2 m): MOTA 0.383, IDF1 0.545, 6 ID switches.",
        "Velocity MAE 0.72 m/s is worse than a zero-velocity guess (0.61 m/s), because most held-out objects are parked.",
      ],
      math: [
        { label: "Mahalanobis gate (≈ χ²₃ 99.7 %)", tex: String.raw`d^{2} = \mathbf{y}^{\top} S^{-1}\,\mathbf{y} \le 13.8, \qquad \mathbf{y} = \mathbf{z} - H\hat{\mathbf{x}}` },
        { label: "Joseph-form covariance update", tex: String.raw`P^{+} = (I - KH)\,P\,(I - KH)^{\top} + K R K^{\top}` },
      ],
      source: "docs/algorithms.md",
    },
    {
      id: "evaluation",
      title: "Evaluation & Robustness",
      plain:
        "The pipeline is scored against human-labelled ground truth on scenes it never saw during development, and stress-tested with simulated sensor faults.",
      points: [
        "Scene-level split fixed before any tuning: mini_train for sanity checks, mini_val held out.",
        "Custom-subset metrics on CAM_FRONT keyframes — explicitly not official nuScenes benchmark numbers.",
        "Seeded perturbations: point dropout, point noise, missing LiDAR, dropped detections, calibration and timestamp errors.",
        "A 1° camera-yaw error raises BEV MAE from 1.32 m to 2.39 m — the most damaging perturbation tested.",
        "Backend parity: torch-cpu and torch-mps match ONNX CPU (min IoU ≥ 0.99998); CoreML fails the pre-set tolerance and is not the reference.",
      ],
      source: "docs/evaluation.md, results/nuscenes/RESULTS.md",
    },
  ],

  results: {
    context:
      "nuScenes v1.0-mini held-out scenes 0103 and 0916 (81 keyframes), onnx-cpu backend. Custom subset metrics on CAM_FRONT keyframes — not official nuScenes benchmark numbers. Latency measured on one Apple M5 laptop.",
    rows: [
      { metric: "2D detection AP@0.5", value: "mean 0.555", detail: "car 0.650 · truck 0.704 · pedestrian 0.311" },
      { metric: "Fusion BEV error (robust)", value: "MAE 1.32 m", detail: "median 0.74 m · 88.9 % coverage (n = 335)" },
      { metric: "Fusion BEV error (naive baseline)", value: "MAE 2.66 m", detail: "median 1.36 m · 2.23 m on the common subset" },
      { metric: "2D tracking, fused vs camera-only", value: "MOTA 0.307 vs 0.101", detail: "IDF1 0.487 vs 0.303 · ID switches 13 vs 73" },
      { metric: "BEV tracking (≤ 2 m)", value: "MOTA 0.383", detail: "IDF1 0.545 · 6 ID switches" },
      { metric: "Velocity (world frame)", value: "MAE 0.72 m/s", detail: "worse than zero-velocity baseline (0.61 m/s): most objects parked" },
      { metric: "End-to-end latency p50", value: "26.3 ms / frame", detail: "detector ~17 ms, point cloud 8.2 ms, fusion 0.8 ms, tracking 0.2 ms" },
    ],
    source: "README.md, results/nuscenes/RESULTS.md",
  },

  challenges: [
    { title: "Occluders stealing depth", body: "On the synthetic fixture, a far car's box absorbed an occluding car's LiDAR points, giving 14 m errors. Ordering by LiDAR depth was circular, so detections are now processed near-to-far by the 2D box's bottom edge." },
    { title: "Sensors that don't fire together", body: "Camera and LiDAR keyframes are tens of milliseconds apart on a moving car. Composing transforms through the world frame with per-sensor ego poses compensates the motion between them." },
    { title: "Camera-only tracking at 2 Hz", body: "Boxes move too far between keyframes for IoU association (73 ID switches). Tracking fused 3D positions with a motion model cut that to 13." },
    { title: "Backend parity", body: "A fixed letterbox and shared decode/NMS across ONNX, CoreML and PyTorch made backend comparisons measure only the forward pass — which exposed CoreML's reduced precision (min IoU 0.925)." },
  ],

  limitations: [
    "Not a self-driving system; no safety claims; never run on a real vehicle.",
    "No 3D box size or yaw — position and uncertainty only, centre from a class-size prior.",
    "Front camera only, 2 Hz keyframes, no LiDAR scan deskewing.",
    "30 % of fused detections end as too_few_points on distant or small objects.",
    "Pedestrian AP is lowest (0.31), partly because projected-3D-box ground truth is loose for thin objects.",
    "Custom subset metrics, not official nuScenes benchmark numbers.",
  ],

  future: [
    "Estimate 3D box size and yaw instead of a class-size prior.",
    "LiDAR scan deskewing and use of the 20 Hz sweeps between keyframes.",
    "Multi-camera coverage beyond the front camera.",
    "Cross-check the transform chain against the official nuScenes devkit (noted as an optional follow-up).",
    "Compare against a learned BEV fusion model.",
  ],

  caseStudy: {
    testingSection: "evaluation",
    problem:
      "A camera detector knows what an object is and where it is in the image, but not how far away it is. LiDAR measures distance precisely but doesn't label objects. Combining them correctly requires handling timing offsets, occlusion, background clutter and noisy measurements — and then keeping identities stable over time.",
    objectives: [
      "Fuse 2D detections with LiDAR depth in an explainable, inspectable way — no training required.",
      "Track objects in the world frame so velocities are absolute, not relative to the moving car.",
      "Measure against ground truth on held-out scenes with a pre-registered protocol, including honest baselines.",
      "Run end to end on a laptop CPU.",
    ],
    decisions: [
      { decision: "Late (geometric) fusion", why: "Explainable and needs no training; every failure is an explicit state. A learned BEV network would regress full 3D boxes but needs GPUs and data and is harder to debug." },
      { decision: "nuScenes v1.0-mini with the official scene split", why: "Has per-sensor ego poses, calibration and 3D boxes with instance IDs; splitting by whole scenes prevents neighbouring frames leaking between dev and held-out." },
      { decision: "NumPy/SciPy instead of Open3D", why: "The needed point-cloud operations are short and testable, avoiding a ~400 MB dependency." },
      { decision: "ONNX Runtime CPU as the reference backend", why: "Small install and deterministic; PyTorch is an optional extra used only for export, parity and native timing." },
    ],
    tradeoffs: [
      { choice: "Class-size prior for the object centre", tradeoff: "Simple and honest about what is estimated, but gives no box size or orientation." },
      { choice: "2 Hz keyframes only", tradeoff: "Uses annotated frames for evaluation, but large inter-frame motion makes association harder." },
      { choice: "Custom CLEAR-MOT / IDF1 evaluator", tradeoff: "Avoids heavy dependencies and is unit-tested, but results are not directly comparable to official leaderboards." },
    ],
  },
};

export const roboticsProjects = [robomotion, fusiontrack3d];

export function getProject(slug) {
  return roboticsProjects.find((p) => p.slug === slug) || null;
}
