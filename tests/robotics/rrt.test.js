import test from "node:test";
import assert from "node:assert/strict";
import {
  createCollisionChecker,
  createPlanner,
  pathLength,
  randomObstacles,
  randomSolvableObstacles,
  segmentIntersectsRect,
} from "../../src/robotics/lib/rrt.js";

// A wall with a gap at the top: the straight line start → goal is blocked.
const WALL_WORLD = {
  width: 100,
  height: 60,
  obstacles: [{ x: 45, y: 0, w: 10, h: 45 }],
};
const START = { x: 10, y: 10 };
const GOAL = { x: 90, y: 10 };

function assertPathValid(path, world, robotRadius = 0) {
  const checker = createCollisionChecker(world, robotRadius);
  assert.ok(path.length >= 2, "path has at least two points");
  for (let i = 1; i < path.length; i++) {
    assert.ok(checker.segmentFree(path[i - 1], path[i]), `segment ${i} is collision-free`);
  }
}

test("segment vs rectangle intersection", () => {
  const r = { x: 0, y: 0, w: 10, h: 10 };
  assert.equal(segmentIntersectsRect({ x: -5, y: 5 }, { x: 15, y: 5 }, r), true); // crosses
  assert.equal(segmentIntersectsRect({ x: -5, y: 15 }, { x: 15, y: 15 }, r), false); // above
  assert.equal(segmentIntersectsRect({ x: 2, y: 2 }, { x: 3, y: 3 }, r), true); // inside
  assert.equal(segmentIntersectsRect({ x: -5, y: -5 }, { x: -1, y: 20 }, r), false); // left
  assert.equal(segmentIntersectsRect({ x: -5, y: 5 }, { x: 5, y: -5 }, r), true); // clips corner region
  assert.equal(segmentIntersectsRect({ x: 11, y: -1 }, { x: 20, y: 5 }, r), false);
});

test("collision checker counts every query and respects robot radius", () => {
  const checker = createCollisionChecker(WALL_WORLD, 2);
  assert.equal(checker.pointFree({ x: 44, y: 20 }), false); // inside inflated wall
  assert.equal(checker.pointFree({ x: 40, y: 20 }), true);
  assert.equal(checker.pointFree({ x: 1, y: 20 }), false); // too close to the border
  assert.equal(checker.segmentFree(START, GOAL), false); // blocked by the wall
  assert.equal(checker.checks, 4);
});

for (const algorithm of ["rrt", "rrt-connect"]) {
  test(`${algorithm} finds a valid detour around a wall`, () => {
    const planner = createPlanner({
      algorithm,
      world: WALL_WORLD,
      start: START,
      goal: GOAL,
      stepSize: 4,
      maxIterations: 20000,
      seed: 7,
    });
    const s = planner.runToCompletion();
    assert.equal(s.status, "success", s.reason || "");
    assert.deepEqual(s.path[0], START);
    assert.deepEqual(s.path[s.path.length - 1], GOAL);
    assertPathValid(s.path, WALL_WORLD);
    // Edges never exceed the step size (except none: goal connection is ≤ step too).
    for (let i = 1; i < s.path.length; i++) {
      const d = Math.hypot(s.path[i].x - s.path[i - 1].x, s.path[i].y - s.path[i - 1].y);
      assert.ok(d <= 4 + 1e-9, `edge ${i} length ${d} ≤ step`);
    }
    // Must go over the wall (top of wall at y = 45).
    assert.ok(s.path.some((p) => p.y > 45), "path passes through the gap");
    assert.ok(s.collisionChecks > 0);
    assert.ok(s.nodeCount >= s.path.length);
  });

  test(`${algorithm} is reproducible for a fixed seed`, () => {
    const run = () =>
      createPlanner({ algorithm, world: WALL_WORLD, start: START, goal: GOAL, stepSize: 4, maxIterations: 20000, seed: 42 })
        .runToCompletion();
    const a = run();
    const b = run();
    assert.equal(a.iterations, b.iterations);
    assert.equal(a.nodeCount, b.nodeCount);
    assert.deepEqual(a.path, b.path);
  });

  test(`${algorithm} fails cleanly when the goal is enclosed`, () => {
    const world = {
      width: 100,
      height: 60,
      obstacles: [
        { x: 80, y: 0, w: 2, h: 60 }, // full-height wall: goal side unreachable
      ],
    };
    const s = createPlanner({ algorithm, world, start: START, goal: GOAL, stepSize: 4, maxIterations: 1500, seed: 3 })
      .runToCompletion();
    assert.equal(s.status, "failure");
    assert.match(s.reason, /iterations/);
    assert.equal(s.iterations, 1500);
  });

  test(`${algorithm} rejects a start inside an obstacle`, () => {
    const s = createPlanner({ algorithm, world: WALL_WORLD, start: { x: 50, y: 10 }, goal: GOAL, seed: 1 }).state;
    assert.equal(s.status, "failure");
    assert.match(s.reason, /Start/);
  });
}

test("shortcut smoothing keeps endpoints, validity and never lengthens", () => {
  const planner = createPlanner({
    algorithm: "rrt",
    world: WALL_WORLD,
    start: START,
    goal: GOAL,
    stepSize: 3,
    maxIterations: 20000,
    seed: 11,
  });
  const s = planner.runToCompletion();
  assert.equal(s.status, "success");
  const rawLen = pathLength(s.rawPath);
  const smoothed = planner.smooth(200);
  assert.deepEqual(smoothed[0], START);
  assert.deepEqual(smoothed[smoothed.length - 1], GOAL);
  assert.ok(pathLength(smoothed) <= rawLen + 1e-9);
  assert.ok(smoothed.length <= s.rawPath.length);
  assertPathValid(smoothed, WALL_WORLD);
});

test("RRT-Connect typically needs far fewer iterations than RRT on the wall world", () => {
  let rrtIters = 0;
  let connectIters = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const opts = { world: WALL_WORLD, start: START, goal: GOAL, stepSize: 4, maxIterations: 20000, seed };
    rrtIters += createPlanner({ ...opts, algorithm: "rrt" }).runToCompletion().iterations;
    connectIters += createPlanner({ ...opts, algorithm: "rrt-connect" }).runToCompletion().iterations;
  }
  assert.ok(connectIters < rrtIters, `${connectIters} < ${rrtIters}`);
});

test("random environments keep start and goal clear", () => {
  for (let seed = 1; seed <= 25; seed++) {
    const obstacles = randomObstacles({ width: 100, height: 60, count: 8, seed, keepClear: [START, GOAL] });
    const checker = createCollisionChecker({ width: 100, height: 60, obstacles }, 1);
    assert.ok(checker.pointFree(START), `seed ${seed}: start clear`);
    assert.ok(checker.pointFree(GOAL), `seed ${seed}: goal clear`);
  }
});

test("'Random map' environments are verified solvable before use", () => {
  const start = { x: 8, y: 31 };
  const goal = { x: 92, y: 31 };
  let solvable = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const res = randomSolvableObstacles({ width: 100, height: 62.5, start, goal, count: 7, seed, margin: 4 });
    if (!res.solvable) continue;
    solvable++;
    // An independent planner run (different seed, plain RRT) must also succeed.
    const st = createPlanner({
      algorithm: "rrt",
      world: { width: 100, height: 62.5, obstacles: res.obstacles },
      start,
      goal,
      stepSize: 3,
      maxIterations: 40000,
      robotRadius: 1,
      seed: 1000 + seed,
    }).runToCompletion();
    assert.equal(st.status, "success", `seed ${seed}`);
  }
  assert.equal(solvable, 30);
});
