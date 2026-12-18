import test from "node:test";
import assert from "node:assert/strict";
import {
  dlsStep,
  forwardKinematics,
  jacobian,
  sigmaMin,
  solveIK,
  solveIKMultiStart,
} from "../../src/robotics/lib/ik2d.js";

const L = [1.0, 0.8, 0.6];
const FREE = [
  [-Math.PI, Math.PI],
  [-Math.PI, Math.PI],
  [-Math.PI, Math.PI],
];
const LIMITED = [
  [-Math.PI, Math.PI],
  [-2.4, 2.4],
  [-2.4, 2.4],
];

test("forward kinematics of a straight arm", () => {
  const pts = forwardKinematics(L, [0, 0, 0]);
  assert.equal(pts.length, 4);
  assert.ok(Math.abs(pts[3].x - 2.4) < 1e-12);
  assert.ok(Math.abs(pts[3].y) < 1e-12);
  const up = forwardKinematics(L, [Math.PI / 2, 0, 0]);
  assert.ok(Math.abs(up[3].x) < 1e-12 && Math.abs(up[3].y - 2.4) < 1e-12);
});

test("Jacobian matches central finite differences", () => {
  const q = [0.3, -0.7, 1.1];
  const J = jacobian(L, q);
  const h = 1e-6;
  for (let k = 0; k < q.length; k++) {
    const qp = q.slice();
    const qm = q.slice();
    qp[k] += h;
    qm[k] -= h;
    const p = forwardKinematics(L, qp)[3];
    const m = forwardKinematics(L, qm)[3];
    assert.ok(Math.abs(J[0][k] - (p.x - m.x) / (2 * h)) < 1e-7);
    assert.ok(Math.abs(J[1][k] - (p.y - m.y) / (2 * h)) < 1e-7);
  }
});

test("smallest singular value vanishes at the stretched singularity", () => {
  assert.ok(sigmaMin(jacobian(L, [0, 0, 0])) < 1e-9);
  assert.ok(sigmaMin(jacobian(L, [0, 0.8, 0.8])) > 0.1);
});

test("multi-start IK reaches every FK-generated (hence reachable) target", () => {
  let seed = 1;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let singleStartReached = 0;
  for (let t = 0; t < 50; t++) {
    const qTrue = LIMITED.map(([lo, hi]) => lo + rnd() * (hi - lo));
    const target = forwardKinematics(L, qTrue)[3];
    if (solveIK(L, [0.2, 0.4, 0.4], target, LIMITED).status === "reached") singleStartReached++;
    const r = solveIKMultiStart(L, [0.2, 0.4, 0.4], target, LIMITED, { starts: 12, seed: 5 });
    assert.equal(r.status, "reached", `target ${t}: err ${r.error}`);
    assert.ok(r.error < 1e-3);
    for (let k = 0; k < 3; k++) {
      assert.ok(r.angles[k] >= LIMITED[k][0] - 1e-12 && r.angles[k] <= LIMITED[k][1] + 1e-12, "within limits");
    }
  }
  // Documents why multi-start exists: a single start gets stuck at joint limits sometimes.
  assert.ok(singleStartReached < 50);
});

test("multi-start keeps the current configuration when it already converges", () => {
  const current = [0.3, 0.5, -0.4];
  const target = forwardKinematics(L, [0.32, 0.5, -0.4])[3];
  const r = solveIKMultiStart(L, current, target, LIMITED, { starts: 8 });
  assert.equal(r.attempt, 0);
  assert.ok(r.jointDist < 0.2);
});

test("IK reports out-of-reach targets and stays finite near singularity", () => {
  const r = solveIK(L, [0.1, 0.1, 0.1], { x: 5, y: 0 }, FREE);
  assert.equal(r.status, "out_of_reach");
  assert.ok(r.angles.every(Number.isFinite));
  // End effector should point toward the target (stretched along +x).
  const end = forwardKinematics(L, r.angles)[3];
  assert.ok(end.x > 2.3);
});

test("a single DLS step is bounded and respects joint limits", () => {
  const r = dlsStep(L, [0, 2.39, 0], { x: -2, y: 0.5 }, LIMITED, { maxStep: 0.1 });
  assert.ok(r.angles[1] <= 2.4 + 1e-12);
  const delta = r.angles.map((a, k) => Math.abs(a - [0, 2.39, 0][k]));
  assert.ok(Math.max(...delta) <= 0.1 + 1e-12);
});
