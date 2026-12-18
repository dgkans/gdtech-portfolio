/**
 * 2-D sampling-based motion planning for the browser playground.
 *
 * A genuine, self-contained implementation of RRT and RRT-Connect for a
 * point (or disc) robot among axis-aligned rectangular obstacles. It is an
 * educational re-implementation in JavaScript, independent of the C++
 * RoboMotion planners (which plan in 7-D joint space with MuJoCo collision
 * checks).
 *
 * The planner is stepwise so the UI can animate it: call `step()` (or
 * `stepMany(n)`) until `status` is no longer "running". All metrics are
 * measured from this actual execution.
 */
import { createRng } from "./random.js";

/* ------------------------------- geometry -------------------------------- */

export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function pathLength(path) {
  let len = 0;
  for (let i = 1; i < path.length; i++) len += dist(path[i - 1], path[i]);
  return len;
}

function inflate(rect, r) {
  return { x: rect.x - r, y: rect.y - r, w: rect.w + 2 * r, h: rect.h + 2 * r };
}

function pointInRect(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

/** Exact segment vs axis-aligned box test (Liang–Barsky slab clipping). */
export function segmentIntersectsRect(a, b, r) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  const clip = (p, q) => {
    if (p === 0) return q >= 0; // parallel: inside iff on the inner side
    const t = q / p;
    if (p < 0) {
      if (t > t1) return false;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return false;
      if (t < t1) t1 = t;
    }
    return true;
  };
  return (
    clip(-dx, a.x - r.x) &&
    clip(dx, r.x + r.w - a.x) &&
    clip(-dy, a.y - r.y) &&
    clip(dy, r.y + r.h - a.y) &&
    t0 <= t1
  );
}

/**
 * Collision checker over a world `{ width, height, obstacles }`.
 * `robotRadius` inflates every obstacle (configuration-space obstacles for a
 * disc robot). Every query increments `checks`.
 */
export function createCollisionChecker(world, robotRadius = 0) {
  const rects = world.obstacles.map((o) => inflate(o, robotRadius));
  const r = robotRadius;
  const checker = {
    checks: 0,
    inBounds(p) {
      return p.x >= r && p.y >= r && p.x <= world.width - r && p.y <= world.height - r;
    },
    pointFree(p) {
      checker.checks += 1;
      if (!checker.inBounds(p)) return false;
      for (const rect of rects) if (pointInRect(p, rect)) return false;
      return true;
    },
    /** The workspace is convex, so in-bounds endpoints imply an in-bounds segment. */
    segmentFree(a, b) {
      checker.checks += 1;
      if (!checker.inBounds(a) || !checker.inBounds(b)) return false;
      for (const rect of rects) if (segmentIntersectsRect(a, b, rect)) return false;
      return true;
    },
  };
  return checker;
}

/* --------------------------------- trees --------------------------------- */

function createTree(root) {
  return { nodes: [{ x: root.x, y: root.y, parent: -1 }] };
}

function nearestIndex(tree, p) {
  let best = 0;
  let bestD = Infinity;
  const nodes = tree.nodes;
  for (let i = 0; i < nodes.length; i++) {
    const dx = nodes[i].x - p.x;
    const dy = nodes[i].y - p.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

function steer(from, to, step) {
  const d = dist(from, to);
  if (d <= step) return { x: to.x, y: to.y, reached: true };
  const s = step / d;
  return { x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s, reached: false };
}

function pathToRoot(tree, index) {
  const out = [];
  let i = index;
  while (i !== -1) {
    const n = tree.nodes[i];
    out.push({ x: n.x, y: n.y });
    i = n.parent;
  }
  return out.reverse();
}

/* -------------------------------- planner -------------------------------- */

export const ALGORITHMS = ["rrt", "rrt-connect"];

/**
 * @param {object} opts
 * @param {"rrt"|"rrt-connect"} opts.algorithm
 * @param {{width:number,height:number,obstacles:Array<{x,y,w,h}>}} opts.world
 * @param {{x,y}} opts.start
 * @param {{x,y}} opts.goal
 * @param {number} opts.stepSize       max edge length
 * @param {number} [opts.goalBias]     RRT only: probability of sampling the goal
 * @param {number} [opts.maxIterations]
 * @param {number} [opts.robotRadius]
 * @param {number} [opts.seed]
 * @param {() => number} [opts.now]    clock (ms), injectable for tests
 */
export function createPlanner({
  algorithm = "rrt-connect",
  world,
  start,
  goal,
  stepSize = 4,
  goalBias = 0.05,
  maxIterations = 4000,
  robotRadius = 0,
  seed = 1,
  now = () => (typeof performance !== "undefined" ? performance.now() : Date.now()),
}) {
  if (!ALGORITHMS.includes(algorithm)) throw new Error(`Unknown algorithm: ${algorithm}`);
  if (!(stepSize > 0)) throw new Error("stepSize must be positive");

  const rng = createRng(seed);
  const checker = createCollisionChecker(world, robotRadius);

  const state = {
    algorithm,
    status: "running", // running | success | failure
    reason: null,
    iterations: 0,
    computeMs: 0,
    path: null,
    rawPath: null,
    startTree: createTree(start),
    goalTree: algorithm === "rrt-connect" ? createTree(goal) : null,
    lastSample: null,
    get collisionChecks() {
      return checker.checks;
    },
    get nodeCount() {
      return state.startTree.nodes.length + (state.goalTree ? state.goalTree.nodes.length : 0);
    },
  };

  // Validate endpoints up front.
  if (!checker.pointFree(start)) {
    state.status = "failure";
    state.reason = "Start is in collision or outside the workspace";
  } else if (!checker.pointFree(goal)) {
    state.status = "failure";
    state.reason = "Goal is in collision or outside the workspace";
  }

  let treeA = state.startTree; // RRT-Connect: tree being extended this iteration
  let treeB = state.goalTree;

  function sampleFree() {
    const r = robotRadius;
    return {
      x: r + rng() * (world.width - 2 * r),
      y: r + rng() * (world.height - 2 * r),
    };
  }

  /** Extend `tree` one step toward `target`. Returns Trapped | Advanced | Reached. */
  function extend(tree, target) {
    const ni = nearestIndex(tree, target);
    const near = tree.nodes[ni];
    if (dist(near, target) < 1e-9) return { result: "Reached", index: ni };
    const q = steer(near, target, stepSize);
    if (!checker.segmentFree(near, q)) return { result: "Trapped", index: -1 };
    tree.nodes.push({ x: q.x, y: q.y, parent: ni });
    return { result: q.reached ? "Reached" : "Advanced", index: tree.nodes.length - 1 };
  }

  function finish(path) {
    state.status = "success";
    state.rawPath = path;
    state.path = path;
  }

  function stepRrt() {
    const sample = rng() < goalBias ? { x: goal.x, y: goal.y } : sampleFree();
    state.lastSample = sample;
    const { result, index } = extend(state.startTree, sample);
    if (result === "Trapped") return;
    const q = state.startTree.nodes[index];
    if (dist(q, goal) <= stepSize && checker.segmentFree(q, goal)) {
      if (dist(q, goal) > 1e-9) state.startTree.nodes.push({ x: goal.x, y: goal.y, parent: index });
      finish(pathToRoot(state.startTree, state.startTree.nodes.length - 1));
    }
  }

  function stepRrtConnect() {
    const sample = sampleFree();
    state.lastSample = sample;
    const ext = extend(treeA, sample);
    if (ext.result !== "Trapped") {
      const qNew = treeA.nodes[ext.index];
      // Connect: greedily extend the other tree toward qNew.
      let con = { result: "Advanced", index: -1 };
      let guard = 0;
      while (con.result === "Advanced" && guard++ < 100000) con = extend(treeB, qNew);
      if (con.result === "Reached") {
        const pathA = pathToRoot(treeA, ext.index);
        const pathB = pathToRoot(treeB, con.index).reverse();
        // Junction node appears at the end of pathA and start of pathB.
        const joined = pathA.concat(pathB.slice(1));
        finish(treeA === state.startTree ? joined : joined.reverse());
        return;
      }
    }
    const tmp = treeA;
    treeA = treeB;
    treeB = tmp;
  }

  function step() {
    if (state.status !== "running") return state;
    const t0 = now();
    state.iterations += 1;
    if (algorithm === "rrt") stepRrt();
    else stepRrtConnect();
    if (state.status === "running" && state.iterations >= maxIterations) {
      state.status = "failure";
      state.reason = `No path within ${maxIterations} iterations`;
    }
    state.computeMs += now() - t0;
    return state;
  }

  function stepMany(n) {
    for (let i = 0; i < n && state.status === "running"; i++) step();
    return state;
  }

  function runToCompletion() {
    while (state.status === "running") step();
    return state;
  }

  /** Random-shortcut smoothing of the found path (seeded, never lengthens). */
  function smooth(iterations = 120) {
    if (!state.rawPath) return null;
    const t0 = now();
    const path = state.rawPath.map((p) => ({ x: p.x, y: p.y }));
    for (let k = 0; k < iterations && path.length > 2; k++) {
      const i = Math.floor(rng() * (path.length - 2));
      const j = i + 2 + Math.floor(rng() * (path.length - i - 2));
      if (j >= path.length) continue;
      if (checker.segmentFree(path[i], path[j])) path.splice(i + 1, j - i - 1);
    }
    state.computeMs += now() - t0;
    state.path = path;
    return path;
  }

  return { state, step, stepMany, runToCompletion, smooth, checker };
}

/* -------------------------- environment generation ------------------------ */

/**
 * Random rectangular obstacles that keep `keepClear` points free
 * (with a margin). Seeded for reproducibility.
 */
export function randomObstacles({ width, height, count = 7, seed = 1, keepClear = [], margin = 6 }) {
  const rng = createRng(seed);
  const obstacles = [];
  let attempts = 0;
  while (obstacles.length < count && attempts++ < count * 60) {
    const w = 6 + rng() * (width * 0.22);
    const h = 6 + rng() * (height * 0.32);
    const rect = {
      x: rng() * (width - w),
      y: rng() * (height - h),
      w,
      h,
    };
    const grown = inflate(rect, margin);
    if (keepClear.some((p) => pointInRect(p, grown))) continue;
    obstacles.push(rect);
  }
  return obstacles;
}

/**
 * Random obstacle field that is known to be solvable: each candidate map is
 * checked with a quick RRT-Connect run (a few ms) and rejected if no path is
 * found. Falls back to the last candidate after `tries` attempts, which the
 * UI then reports honestly as a failed plan.
 */
export function randomSolvableObstacles({ width, height, start, goal, seed = 1, tries = 25, robotRadius = 1, stepSize = 3, ...opts }) {
  let obstacles = [];
  for (let k = 0; k < tries; k++) {
    obstacles = randomObstacles({ width, height, keepClear: [start, goal], seed: seed + k * 7919, ...opts });
    const probe = createPlanner({
      algorithm: "rrt-connect",
      world: { width, height, obstacles },
      start,
      goal,
      stepSize,
      maxIterations: 6000,
      robotRadius,
      seed: seed + k,
    }).runToCompletion();
    if (probe.status === "success") return { obstacles, solvable: true };
  }
  return { obstacles, solvable: false };
}
