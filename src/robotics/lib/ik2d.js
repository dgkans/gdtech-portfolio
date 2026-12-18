/**
 * Planar n-link arm kinematics + damped least-squares IK for the browser
 * playground. Mirrors the *approach* used in RoboMotion (adaptive damping
 * from the smallest singular value, step bound, joint-limit clamping,
 * best-iterate tracking) on a 2-D position-only problem.
 *
 * Angles are relative joint angles in radians; the base sits at `base`.
 */

/** Joint positions [base, j1, …, end-effector]. */
export function forwardKinematics(lengths, angles, base = { x: 0, y: 0 }) {
  const pts = [{ x: base.x, y: base.y }];
  let phi = 0;
  let x = base.x;
  let y = base.y;
  for (let i = 0; i < lengths.length; i++) {
    phi += angles[i];
    x += lengths[i] * Math.cos(phi);
    y += lengths[i] * Math.sin(phi);
    pts.push({ x, y });
  }
  return pts;
}

/** 2 × n positional Jacobian, returned as [row0[], row1[]]. */
export function jacobian(lengths, angles) {
  const n = lengths.length;
  const phis = [];
  let phi = 0;
  for (let i = 0; i < n; i++) {
    phi += angles[i];
    phis.push(phi);
  }
  const jx = new Array(n).fill(0);
  const jy = new Array(n).fill(0);
  for (let j = 0; j < n; j++) {
    for (let i = j; i < n; i++) {
      jx[j] -= lengths[i] * Math.sin(phis[i]);
      jy[j] += lengths[i] * Math.cos(phis[i]);
    }
  }
  return [jx, jy];
}

/** Smallest singular value of a 2 × n matrix via the eigenvalues of J Jᵀ. */
export function sigmaMin([jx, jy]) {
  let a = 0;
  let b = 0;
  let c = 0;
  for (let k = 0; k < jx.length; k++) {
    a += jx[k] * jx[k];
    b += jx[k] * jy[k];
    c += jy[k] * jy[k];
  }
  const tr = a + c;
  const det = a * c - b * b;
  const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  return Math.sqrt(Math.max(0, tr / 2 - disc));
}

export const DEFAULT_IK = {
  lambdaMin: 1e-3,
  lambdaMax: 0.25,
  epsilon: 0.08,
  maxStep: 0.12, // rad per iteration (keeps the animation smooth)
  tolerance: 1e-3,
  stallIterations: 40,
};

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

/**
 * One damped least-squares step.
 * Δθ = Jᵀ (J Jᵀ + λ² I)⁻¹ e, scaled so max|Δθ| ≤ maxStep, then clamped to limits.
 */
export function dlsStep(lengths, angles, target, limits, opts = {}) {
  const o = { ...DEFAULT_IK, ...opts };
  const base = opts.base || { x: 0, y: 0 };
  const pts = forwardKinematics(lengths, angles, base);
  const end = pts[pts.length - 1];
  const ex = target.x - end.x;
  const ey = target.y - end.y;

  const J = jacobian(lengths, angles);
  const s = sigmaMin(J);
  const lambda2 =
    s < o.epsilon
      ? o.lambdaMin ** 2 + (1 - (s / o.epsilon) ** 2) * o.lambdaMax ** 2
      : o.lambdaMin ** 2;

  // A = J Jᵀ + λ² I (2 × 2); solve A w = e in closed form.
  const [jx, jy] = J;
  let a = lambda2;
  let b = 0;
  let c = lambda2;
  for (let k = 0; k < jx.length; k++) {
    a += jx[k] * jx[k];
    b += jx[k] * jy[k];
    c += jy[k] * jy[k];
  }
  const det = a * c - b * b;
  const wx = (c * ex - b * ey) / det;
  const wy = (-b * ex + a * ey) / det;

  let dq = jx.map((_, k) => jx[k] * wx + jy[k] * wy);
  const maxAbs = Math.max(...dq.map(Math.abs));
  if (maxAbs > o.maxStep) dq = dq.map((d) => (d * o.maxStep) / maxAbs);

  let clamped = false;
  const next = angles.map((q, k) => {
    const v = q + dq[k];
    const [lo, hi] = limits[k];
    const cv = clamp(v, lo, hi);
    if (cv !== v) clamped = true;
    return cv;
  });

  return { angles: next, error: Math.hypot(ex, ey), lambda: Math.sqrt(lambda2), sigmaMin: s, clamped };
}

/** Position error of the end effector for a given configuration. */
export function endEffectorError(lengths, angles, target, base = { x: 0, y: 0 }) {
  const pts = forwardKinematics(lengths, angles, base);
  const end = pts[pts.length - 1];
  return Math.hypot(target.x - end.x, target.y - end.y);
}

/**
 * Iterate DLS until converged, stalled or out of iterations; returns the best
 * iterate seen (damping + clamping is not monotone).
 */
export function solveIK(lengths, initial, target, limits, opts = {}) {
  const o = { ...DEFAULT_IK, maxIterations: 500, ...opts };
  const base = opts.base || { x: 0, y: 0 };
  let angles = initial.slice();
  let best = { angles: angles.slice(), error: endEffectorError(lengths, angles, target, base) };
  let sinceImprove = 0;
  let iterations = 0;
  let clampedLast = false;

  while (iterations < o.maxIterations && best.error > o.tolerance && sinceImprove < o.stallIterations) {
    const r = dlsStep(lengths, angles, target, limits, o);
    angles = r.angles;
    clampedLast = r.clamped;
    iterations += 1;
    const err = endEffectorError(lengths, angles, target, base);
    if (err < best.error - 1e-9) {
      best = { angles: angles.slice(), error: err };
      sinceImprove = 0;
    } else {
      sinceImprove += 1;
    }
  }

  const reach = lengths.reduce((s, l) => s + l, 0);
  const targetDist = Math.hypot(target.x - base.x, target.y - base.y);
  let status = "reached";
  if (best.error > o.tolerance) {
    if (targetDist > reach) status = "out_of_reach";
    else if (clampedLast) status = "joint_limited";
    else status = "not_converged";
  }
  return { angles: best.angles, error: best.error, iterations, status };
}

/**
 * Multi-start IK (as in RoboMotion): attempt 0 starts from the current pose;
 * further attempts start from seeded random configurations inside the limits.
 * Among converged solutions the one nearest the current pose wins, so the arm
 * doesn't flip configuration unnecessarily.
 */
export function solveIKMultiStart(lengths, current, target, limits, opts = {}) {
  const { starts = 8, seed = 1, ...rest } = opts;
  let s = seed >>> 0 || 1;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const tol = rest.tolerance ?? DEFAULT_IK.tolerance;

  let bestConverged = null;
  let bestAny = null;
  let totalIterations = 0;
  for (let k = 0; k < starts; k++) {
    const init = k === 0 ? current.slice() : limits.map(([lo, hi]) => lo + rnd() * (hi - lo));
    const r = solveIK(lengths, init, target, limits, rest);
    totalIterations += r.iterations;
    const jointDist = Math.hypot(...r.angles.map((a, i) => a - current[i]));
    const cand = { ...r, attempt: k, jointDist };
    if (!bestAny || r.error < bestAny.error) bestAny = cand;
    if (r.error <= tol && (!bestConverged || jointDist < bestConverged.jointDist)) bestConverged = cand;
    if (k === 0 && r.error <= tol) break; // current pose already works: keep continuity
  }
  const out = bestConverged || bestAny;
  return { ...out, totalIterations };
}
