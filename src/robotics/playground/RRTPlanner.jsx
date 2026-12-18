import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPlanner, pathLength, randomSolvableObstacles } from "../lib/rrt.js";
import { randomSeed } from "../lib/random.js";
import { prefersReducedMotion, useInView } from "../hooks/useInView.js";
import { useViewMode } from "../hooks/useViewMode.js";
import { useTheme } from "../../hooks/useTheme";

/* World units: 100 × 62.5 (16:10). Canvas y points down. */
const W = 100;
const H = 62.5;
const ROBOT_RADIUS = 1;
const MAX_ITERATIONS = 6000;
const HANDLE_R = 2.2;

const DEFAULT_ENV = {
  start: { x: 7, y: 55 },
  goal: { x: 93, y: 7 },
  obstacles: [
    { x: 24, y: 0, w: 6, h: 38 },
    { x: 24, y: 46, w: 6, h: 16.5 },
    { x: 42, y: 10, w: 9, h: 9 },
    { x: 56, y: 22, w: 7, h: 40.5 },
    { x: 72, y: 26, w: 15, h: 9 },
    { x: 76, y: 0, w: 5, h: 15 },
  ],
};

const SPEEDS = [
  { id: "slow", label: "Slow", perFrame: 1 },
  { id: "normal", label: "Normal", perFrame: 4 },
  { id: "fast", label: "Fast", perFrame: 24 },
  { id: "instant", label: "Instant", perFrame: Infinity },
];

const STATUS_TEXT = {
  idle: "Ready",
  running: "Planning…",
  paused: "Paused",
  success: "Path found",
  failure: "No path found",
};

function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (n) => cs.getPropertyValue(n).trim();
  return {
    bg: v("--r-surface"),
    grid: v("--r-grid"),
    line: v("--r-line-strong"),
    obstacle: v("--r-raised"),
    fg: v("--r-fg"),
    muted: v("--r-muted"),
    accent: v("--r-accent"),
    amber: v("--r-amber"),
  };
}

function hitTest(env, p) {
  if (Math.hypot(p.x - env.start.x, p.y - env.start.y) <= HANDLE_R + 1) return { type: "start" };
  if (Math.hypot(p.x - env.goal.x, p.y - env.goal.y) <= HANDLE_R + 1) return { type: "goal" };
  for (let i = env.obstacles.length - 1; i >= 0; i--) {
    const o = env.obstacles[i];
    if (p.x >= o.x && p.x <= o.x + o.w && p.y >= o.y && p.y <= o.y + o.h) return { type: "obstacle", index: i };
  }
  return null;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function drawTree(ctx, tree, color, s) {
  if (!tree) return;
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const nodes = tree.nodes;
  for (let i = 1; i < nodes.length; i++) {
    const n = nodes[i];
    const p = nodes[n.parent];
    ctx.moveTo(p.x * s, p.y * s);
    ctx.lineTo(n.x * s, n.y * s);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawPath(ctx, path, s, { color, width, dash }) {
  if (!path || path.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.setLineDash(dash || []);
  ctx.beginPath();
  ctx.moveTo(path[0].x * s, path[0].y * s);
  for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x * s, path[i].y * s);
  ctx.stroke();
  ctx.setLineDash([]);
}

export default function RRTPlanner() {
  const { mode } = useViewMode();
  const { resolvedTheme } = useTheme();
  const reduced = useMemo(() => prefersReducedMotion(), []);

  const [env, setEnv] = useState(DEFAULT_ENV);
  const [algorithm, setAlgorithm] = useState("rrt-connect");
  const [stepSize, setStepSize] = useState(4);
  const [speed, setSpeed] = useState(reduced ? "instant" : "normal");
  const [smoothing, setSmoothing] = useState(true);
  const [seed, setSeed] = useState(7);
  const [status, setStatus] = useState("idle");
  const [metrics, setMetrics] = useState(null);
  const [selected, setSelected] = useState({ type: "start" });
  const [focused, setFocused] = useState(false);

  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const plannerRef = useRef(null);
  const rafRef = useRef(0);
  const sizeRef = useRef({ w: 0, s: 1, dpr: 1 });
  const colorsRef = useRef(null);
  const dragRef = useRef(null);
  const envRef = useRef(env);
  envRef.current = env;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const focusedRef = useRef(focused);
  focusedRef.current = focused;
  const [viewRef, inView] = useInView({ rootMargin: "100px" });

  /* ------------------------------ rendering ------------------------------ */

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { w, s, dpr } = sizeRef.current;
    if (!w) return;
    const c = colorsRef.current || (colorsRef.current = readColors());
    const e = envRef.current;
    const selected = selectedRef.current;
    const focused = focusedRef.current;
    const st = plannerRef.current?.state;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, W * s, H * s);

    // grid every 5 units
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 5; x < W; x += 5) {
      ctx.moveTo(Math.round(x * s) + 0.5, 0);
      ctx.lineTo(Math.round(x * s) + 0.5, H * s);
    }
    for (let y = 5; y < H; y += 5) {
      ctx.moveTo(0, Math.round(y * s) + 0.5);
      ctx.lineTo(W * s, Math.round(y * s) + 0.5);
    }
    ctx.stroke();

    // obstacles
    e.obstacles.forEach((o, i) => {
      ctx.fillStyle = c.obstacle;
      ctx.fillRect(o.x * s, o.y * s, o.w * s, o.h * s);
      const sel = selected.type === "obstacle" && selected.index === i;
      ctx.strokeStyle = sel ? c.accent : c.line;
      ctx.lineWidth = sel ? 2 : 1;
      ctx.setLineDash(sel ? [5, 4] : []);
      ctx.strokeRect(o.x * s + 0.5, o.y * s + 0.5, o.w * s - 1, o.h * s - 1);
      ctx.setLineDash([]);
    });

    if (st) {
      drawTree(ctx, st.startTree, c.accent, s);
      drawTree(ctx, st.goalTree, c.amber, s);
      if (st.status === "running" && st.lastSample) {
        ctx.fillStyle = c.muted;
        ctx.beginPath();
        ctx.arc(st.lastSample.x * s, st.lastSample.y * s, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (st.rawPath && st.path !== st.rawPath) {
        drawPath(ctx, st.rawPath, s, { color: c.muted, width: 1.5, dash: [4, 4] });
      }
      drawPath(ctx, st.path, s, { color: c.fg, width: 3 });
    }

    // start / goal handles
    const handle = (p, color, label, isSel) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x * s, p.y * s, HANDLE_R * s, 0, Math.PI * 2);
      ctx.fill();
      if (isSel) {
        ctx.strokeStyle = c.fg;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x * s, p.y * s, HANDLE_R * s + 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = c.bg;
      ctx.font = `600 ${Math.max(9, HANDLE_R * s)}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, p.x * s, p.y * s + 0.5);
    };
    handle(e.start, c.accent, "S", focused && selected.type === "start");
    handle(e.goal, c.amber, "G", focused && selected.type === "goal");
  }, []);

  // Size the canvas to its container (crisp on HiDPI).
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const resize = () => {
      const w = wrap.getBoundingClientRect().width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const s = w / W;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(H * s * dpr);
      canvas.style.height = `${H * s}px`;
      sizeRef.current = { w, s, dpr };
      draw();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [draw]);

  useEffect(() => {
    colorsRef.current = null;
    draw();
  }, [resolvedTheme, draw]);

  useEffect(() => {
    draw();
  }, [env, selected, focused, draw]);

  /* ------------------------------ planning ------------------------------- */

  const snapshot = useCallback(() => {
    const st = plannerRef.current?.state;
    if (!st) return setMetrics(null);
    setMetrics({
      nodes: st.nodeCount,
      iterations: st.iterations,
      checks: st.collisionChecks,
      ms: st.computeMs,
      rawLength: st.rawPath ? pathLength(st.rawPath) : null,
      length: st.path ? pathLength(st.path) : null,
      waypointsRaw: st.rawPath?.length ?? null,
      waypoints: st.path?.length ?? null,
      reason: st.reason,
    });
  }, []);

  const stopLoop = () => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  };

  const finishIfDone = useCallback(() => {
    const p = plannerRef.current;
    if (!p || p.state.status === "running") return false;
    if (p.state.status === "success" && smoothing) p.smooth(120);
    setStatus(p.state.status);
    snapshot();
    draw();
    return true;
  }, [smoothing, snapshot, draw]);

  const loop = useCallback(() => {
    const p = plannerRef.current;
    if (!p) return;
    const per = SPEEDS.find((x) => x.id === speed)?.perFrame ?? 4;
    p.stepMany(per);
    draw();
    snapshot();
    if (finishIfDone()) {
      stopLoop();
      return;
    }
    rafRef.current = requestAnimationFrame(loop);
  }, [speed, draw, snapshot, finishIfDone]);

  const newPlanner = useCallback(
    (useSeed = seed) =>
      createPlanner({
        algorithm,
        world: { width: W, height: H, obstacles: envRef.current.obstacles },
        start: envRef.current.start,
        goal: envRef.current.goal,
        stepSize,
        goalBias: 0.05,
        maxIterations: MAX_ITERATIONS,
        robotRadius: ROBOT_RADIUS,
        seed: useSeed,
      }),
    [algorithm, stepSize, seed]
  );

  const start = useCallback(
    (useSeed) => {
      stopLoop();
      plannerRef.current = newPlanner(useSeed);
      if (finishIfDone()) return; // e.g. start/goal in collision
      if (speed === "instant") {
        plannerRef.current.runToCompletion();
        finishIfDone();
        return;
      }
      setStatus("running");
      rafRef.current = requestAnimationFrame(loop);
    },
    [newPlanner, finishIfDone, speed, loop]
  );

  const pause = () => {
    stopLoop();
    setStatus("paused");
  };
  const resume = () => {
    setStatus("running");
    rafRef.current = requestAnimationFrame(loop);
  };
  const reset = useCallback(() => {
    stopLoop();
    plannerRef.current = null;
    setStatus("idle");
    setMetrics(null);
    draw();
  }, [draw]);

  const regenerate = () => {
    const s = randomSeed();
    setSeed(s);
    start(s);
  };

  const randomizeMap = () => {
    reset();
    const s = randomSeed();
    setEnv((e) => ({
      ...e,
      obstacles: randomSolvableObstacles({
        width: W,
        height: H,
        start: e.start,
        goal: e.goal,
        count: 7,
        seed: s,
        margin: 4,
        robotRadius: ROBOT_RADIUS,
      }).obstacles,
    }));
    setSelected({ type: "start" });
  };

  const addObstacle = () => {
    reset();
    setEnv((e) => {
      for (let k = 0; k < 50; k++) {
        const o = { x: 8 + Math.random() * (W - 26), y: 4 + Math.random() * (H - 18), w: 10, h: 8 };
        const clear = [e.start, e.goal].every(
          (p) => p.x < o.x - 3 || p.x > o.x + o.w + 3 || p.y < o.y - 3 || p.y > o.y + o.h + 3
        );
        if (clear) {
          setSelected({ type: "obstacle", index: e.obstacles.length });
          return { ...e, obstacles: [...e.obstacles, o] };
        }
      }
      return e;
    });
  };

  const removeSelected = () => {
    if (selected.type !== "obstacle") return;
    reset();
    setEnv((e) => ({ ...e, obstacles: e.obstacles.filter((_, i) => i !== selected.index) }));
    setSelected({ type: "start" });
  };

  // Settings changes invalidate the current plan.
  const changeSetting = (setter) => (value) => {
    reset();
    setter(value);
  };
  const chooseAlgorithm = changeSetting(setAlgorithm);
  const chooseStepSize = changeSetting(setStepSize);
  const chooseSmoothing = changeSetting(setSmoothing);

  // Pause animation when scrolled out of view; stop on unmount.
  useEffect(() => {
    if (!inView && rafRef.current) pause();
  }, [inView]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopLoop(), []);

  /* ----------------------------- interaction ----------------------------- */

  const toWorld = (evt) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const s = sizeRef.current.s;
    return { x: (evt.clientX - rect.left) / s, y: (evt.clientY - rect.top) / s };
  };

  const onPointerDown = (evt) => {
    const p = toWorld(evt);
    const hit = hitTest(envRef.current, p);
    if (!hit) return;
    evt.preventDefault();
    canvasRef.current.setPointerCapture(evt.pointerId);
    if (plannerRef.current) reset();
    setSelected(hit);
    const e = envRef.current;
    const origin = hit.type === "obstacle" ? e.obstacles[hit.index] : e[hit.type];
    dragRef.current = { ...hit, dx: p.x - origin.x, dy: p.y - origin.y };
  };

  const onPointerMove = (evt) => {
    const canvas = canvasRef.current;
    const p = toWorld(evt);
    const d = dragRef.current;
    if (!d) {
      canvas.style.cursor = hitTest(envRef.current, p) ? "grab" : "default";
      return;
    }
    canvas.style.cursor = "grabbing";
    setEnv((e) => {
      if (d.type === "obstacle") {
        const o = e.obstacles[d.index];
        const moved = { ...o, x: clamp(p.x - d.dx, 0, W - o.w), y: clamp(p.y - d.dy, 0, H - o.h) };
        return { ...e, obstacles: e.obstacles.map((x, i) => (i === d.index ? moved : x)) };
      }
      return { ...e, [d.type]: { x: clamp(p.x - d.dx, 1.5, W - 1.5), y: clamp(p.y - d.dy, 1.5, H - 1.5) } };
    });
  };

  const onPointerUp = (evt) => {
    if (dragRef.current) canvasRef.current.releasePointerCapture?.(evt.pointerId);
    dragRef.current = null;
  };

  const onDoubleClick = (evt) => {
    const hit = hitTest(envRef.current, toWorld(evt));
    if (hit?.type === "obstacle") {
      reset();
      setEnv((e) => ({ ...e, obstacles: e.obstacles.filter((_, i) => i !== hit.index) }));
      setSelected({ type: "start" });
    }
  };

  const onKeyDown = (evt) => {
    const k = evt.key;
    const step = evt.shiftKey ? 5 : 1;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[k]) {
      evt.preventDefault();
      const [dx, dy] = moves[k];
      if (plannerRef.current) reset();
      setEnv((e) => {
        if (selected.type === "obstacle") {
          const o = e.obstacles[selected.index];
          if (!o) return e;
          const moved = { ...o, x: clamp(o.x + dx, 0, W - o.w), y: clamp(o.y + dy, 0, H - o.h) };
          return { ...e, obstacles: e.obstacles.map((x, i) => (i === selected.index ? moved : x)) };
        }
        const p = e[selected.type];
        return { ...e, [selected.type]: { x: clamp(p.x + dx, 1.5, W - 1.5), y: clamp(p.y + dy, 1.5, H - 1.5) } };
      });
    } else if (k === "s" || k === "S") setSelected({ type: "start" });
    else if (k === "g" || k === "G") setSelected({ type: "goal" });
    else if (k === "o" || k === "O") {
      const n = env.obstacles.length;
      if (n) {
        const next = selected.type === "obstacle" ? (selected.index + 1) % n : 0;
        setSelected({ type: "obstacle", index: next });
      }
    } else if (k === "Delete" || k === "Backspace") {
      evt.preventDefault();
      removeSelected();
    } else if (k === "n" || k === "N") addObstacle();
    else if (k === "Enter" || k === " ") {
      evt.preventDefault();
      if (status === "running") pause();
      else if (status === "paused") resume();
      else start();
    }
  };

  /* --------------------------------- UI ---------------------------------- */

  const running = status === "running";
  const selectedLabel =
    selected.type === "obstacle" ? `obstacle ${selected.index + 1}` : selected.type === "start" ? "start" : "goal";
  const fmt = (v, d = 1) => (v == null ? "—" : Number(v).toFixed(d));
  const controlCls =
    "r-focus cursor-pointer rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-fg transition hover:border-accent/60 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div ref={viewRef} className="grid gap-6 lg:grid-cols-[1fr_17rem]">
      <div>
        <div ref={wrapRef} className="relative overflow-hidden rounded-xl border border-line">
          <canvas
            ref={canvasRef}
            tabIndex={0}
            role="img"
            aria-label={`Motion planning workspace. ${STATUS_TEXT[status]}. ${env.obstacles.length} obstacles. Selected: ${selectedLabel}.`}
            aria-describedby="rrt-keys"
            className="r-focus block w-full touch-none"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onDoubleClick={onDoubleClick}
            onKeyDown={onKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
          />
          <div className="pointer-events-none absolute left-2 top-2 flex gap-1.5 font-mono text-[0.65rem]">
            <span className="rounded bg-bg/80 px-1.5 py-0.5 text-accent">start tree</span>
            {algorithm === "rrt-connect" && <span className="rounded bg-bg/80 px-1.5 py-0.5 text-amber">goal tree</span>}
          </div>
        </div>
        <p id="rrt-keys" className="mt-2 text-xs leading-relaxed text-subtle">
          Drag <span className="text-accent">S</span>, <span className="text-amber">G</span> or any obstacle. Double-click an
          obstacle to remove it. Keyboard: focus the canvas, then <kbd className="font-mono">S</kbd>/<kbd className="font-mono">G</kbd>/<kbd className="font-mono">O</kbd> to
          select, arrow keys to move (Shift = faster), <kbd className="font-mono">N</kbd> to add, <kbd className="font-mono">Delete</kbd> to
          remove, <kbd className="font-mono">Enter</kbd> to plan.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {status === "running" ? (
            <button type="button" onClick={pause} className={`${controlCls} border-accent/60`}>
              Pause
            </button>
          ) : status === "paused" ? (
            <button type="button" onClick={resume} className={`${controlCls} border-accent/60`}>
              Resume
            </button>
          ) : (
            <button
              type="button"
              onClick={() => start()}
              className="r-focus cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink transition hover:brightness-110"
            >
              {status === "idle" ? "Plan path" : "Plan again"}
            </button>
          )}
          <button type="button" onClick={reset} className={controlCls} disabled={status === "idle"}>
            Reset
          </button>
          <button type="button" onClick={regenerate} className={controlCls} title="Re-plan with a new random seed">
            Regenerate
          </button>
          <button type="button" onClick={randomizeMap} className={controlCls} disabled={running}>
            Random map
          </button>
          <button type="button" onClick={addObstacle} className={controlCls} disabled={running}>
            Add obstacle
          </button>
          <button
            type="button"
            onClick={removeSelected}
            className={controlCls}
            disabled={running || selected.type !== "obstacle"}
          >
            Remove selected
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <fieldset className="space-y-3 rounded-xl border border-line bg-surface p-4">
          <legend className="sr-only">Planner settings</legend>
          <div>
            <p className="r-label mb-1.5 text-[0.65rem] text-subtle" id="algo-label">Algorithm</p>
            <div role="radiogroup" aria-labelledby="algo-label" className="grid grid-cols-2 gap-1 rounded-lg bg-surface-2 p-1">
              {[
                ["rrt", "RRT"],
                ["rrt-connect", "RRT-Connect"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={algorithm === id}
                  disabled={running}
                  onClick={() => chooseAlgorithm(id)}
                  className={`r-focus cursor-pointer rounded-md px-2 py-1.5 text-xs font-medium transition ${
                    algorithm === id ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <label className="block">
            <span className="flex justify-between text-xs text-muted">
              <span>Step size</span>
              <span className="font-mono text-fg">{stepSize.toFixed(1)}</span>
            </span>
            <input
              type="range"
              min={1.5}
              max={9}
              step={0.5}
              value={stepSize}
              disabled={running}
              onChange={(e) => chooseStepSize(Number(e.target.value))}
              className="mt-1 w-full accent-[var(--r-accent)]"
            />
          </label>
          <label className="block">
            <span className="text-xs text-muted">Animation speed</span>
            <select
              value={speed}
              onChange={(e) => setSpeed(e.target.value)}
              disabled={running}
              className="r-focus mt-1 w-full rounded-md border border-line bg-surface-2 px-2 py-1.5 text-sm text-fg"
            >
              {SPEEDS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={smoothing}
              disabled={running}
              onChange={(e) => chooseSmoothing(e.target.checked)}
              className="accent-[var(--r-accent)]"
            />
            Shortcut smoothing after planning
          </label>
        </fieldset>

        <div className="rounded-xl border border-line bg-surface p-4" aria-live="polite">
          <div className="flex items-center justify-between">
            <span className="r-label text-[0.65rem] text-subtle">Measured in your browser</span>
          </div>
          <p
            className={`mt-2 text-sm font-semibold ${
              status === "success" ? "text-success" : status === "failure" ? "text-danger" : "text-fg"
            }`}
          >
            {STATUS_TEXT[status]}
          </p>
          {metrics?.reason && <p className="mt-0.5 text-xs text-muted">{metrics.reason}</p>}
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 font-mono text-xs">
            <dt className="text-subtle">Nodes</dt>
            <dd className="text-right text-fg">{metrics?.nodes ?? "—"}</dd>
            <dt className="text-subtle">Iterations</dt>
            <dd className="text-right text-fg">{metrics?.iterations ?? "—"}</dd>
            <dt className="text-subtle">Collision checks</dt>
            <dd className="text-right text-fg">{metrics?.checks ?? "—"}</dd>
            <dt className="text-subtle">Compute time</dt>
            <dd className="text-right text-fg">{metrics ? `${fmt(metrics.ms, 2)} ms` : "—"}</dd>
            <dt className="text-subtle">Path length</dt>
            <dd className="text-right text-fg">
              {metrics?.length == null
                ? "—"
                : smoothing && metrics.rawLength !== metrics.length
                  ? `${fmt(metrics.rawLength)} → ${fmt(metrics.length)}`
                  : fmt(metrics.length)}
            </dd>
            <dt className="text-subtle">Waypoints</dt>
            <dd className="text-right text-fg">
              {metrics?.waypoints == null
                ? "—"
                : smoothing && metrics.waypointsRaw !== metrics.waypoints
                  ? `${metrics.waypointsRaw} → ${metrics.waypoints}`
                  : metrics.waypoints}
            </dd>
            <dt className="text-subtle">Seed</dt>
            <dd className="text-right text-fg">{seed}</dd>
          </dl>
          <p className="mt-3 text-[0.68rem] leading-snug text-subtle">
            Compute time counts only planner work, not animation frames. Units are workspace units (100 × 62.5).
          </p>
        </div>
      </div>

      <div className="lg:col-span-2">
        {mode === "engineer" ? (
          <div className="grid gap-4 rounded-xl border border-line bg-surface p-4 text-sm text-muted sm:grid-cols-2 sm:p-5">
            <div>
              <p className="font-semibold text-fg">Implementation</p>
              <ul className="mt-2 space-y-1.5">
                <li>• Point robot with radius {ROBOT_RADIUS}: obstacles are inflated into configuration-space boxes.</li>
                <li>• Exact segment–box intersection (Liang–Barsky slab clipping); each point or edge query counts as one collision check.</li>
                <li>• RRT: 5 % goal bias; connects to the goal when within one step and the edge is free.</li>
                <li>• RRT-Connect: alternating extend / greedy connect, trees swapped every iteration, no goal bias.</li>
                <li>• Linear nearest-neighbour search (O(n) per query); seeded PRNG so runs are reproducible.</li>
                <li>• Smoothing: 120 seeded random-shortcut attempts; never lengthens the path.</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-fg">RRT-Connect, in pseudo-code</p>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-surface-2 p-3 font-mono text-[0.72rem] leading-relaxed text-fg">{`loop until budget:
  q_rand ← uniform sample
  if EXTEND(T_a, q_rand) ≠ Trapped:
    repeat EXTEND(T_b, q_new)
      while Advanced
    if Reached: return path(T_a) ⊕ path(T_b)
  swap(T_a, T_b)`}</pre>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-line bg-surface p-4 text-sm leading-relaxed text-muted sm:p-5">
            <p className="font-semibold text-fg">What you're seeing</p>
            <p className="mt-2">
              The planner doesn't know the map in advance. It throws random points into the space and grows a tree of
              short, collision-free moves from the start (cyan). <strong className="text-fg">RRT-Connect</strong> also
              grows a tree from the goal (amber) and repeatedly tries to join the two, which usually finds a path much
              faster than single-tree <strong className="text-fg">RRT</strong>. Once a path is found, shortcutting removes
              unnecessary detours. Try narrowing the gaps or switching algorithms and compare the numbers.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
