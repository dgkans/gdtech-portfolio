import { useCallback, useEffect, useRef, useState } from "react";
import { dlsStep, endEffectorError, forwardKinematics, solveIKMultiStart } from "../lib/ik2d.js";
import { useInView } from "../hooks/useInView.js";
import { useViewMode } from "../hooks/useViewMode.js";
import { useTheme } from "../../hooks/useTheme";

/* World: x ∈ [-2.7, 2.7], y ∈ [-1.69, 1.69] (16:10), y up, base at the origin. */
const XW = 5.4;
const YH = 3.375;
const LENGTHS = [1.0, 0.8, 0.6];
const REACH = LENGTHS.reduce((a, b) => a + b, 0);
const DEG = Math.PI / 180;
const LIMITS_ON = [
  [-Math.PI, Math.PI],
  [-135 * DEG, 135 * DEG],
  [-135 * DEG, 135 * DEG],
];
const LIMITS_OFF = [
  [-Math.PI, Math.PI],
  [-Math.PI, Math.PI],
  [-Math.PI, Math.PI],
];
const TOL = 1e-3;
const STEP_PER_FRAME = 0.05;

const STATUS = {
  reached: { text: "Target reached", tone: "text-success" },
  tracking: { text: "Tracking target…", tone: "text-fg" },
  reseeding: { text: "Stuck at a joint limit — re-seeding", tone: "text-amber" },
  out_of_reach: { text: "Out of reach — closest pose shown", tone: "text-danger" },
  joint_limited: { text: "Joint limits prevent reaching it", tone: "text-amber" },
};

function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (n) => cs.getPropertyValue(n).trim();
  return {
    bg: v("--r-surface"),
    grid: v("--r-grid"),
    line: v("--r-line-strong"),
    fg: v("--r-fg"),
    muted: v("--r-muted"),
    accent: v("--r-accent"),
    amber: v("--r-amber"),
    raised: v("--r-raised"),
  };
}

export default function ArmIK() {
  const { mode } = useViewMode();
  const { resolvedTheme } = useTheme();
  const [limitsOn, setLimitsOn] = useState(true);
  const [showFrames, setShowFrames] = useState(true);
  const [target, setTarget] = useState({ x: 1.3, y: 0.9 });
  const [readout, setReadout] = useState({ angles: [0.3, 0.9, 0.6], error: 0, status: "tracking", lambda: 0, sigma: 0, iterations: 0 });

  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const sizeRef = useRef({ s: 1, dpr: 1, w: 0 });
  const colorsRef = useRef(null);
  const anglesRef = useRef([0.3, 0.9, 0.6]);
  const targetRef = useRef(target);
  targetRef.current = target;
  const limitsRef = useRef(LIMITS_ON);
  limitsRef.current = limitsOn ? LIMITS_ON : LIMITS_OFF;
  const framesRef = useRef(showFrames);
  framesRef.current = showFrames;
  const solverRef = useRef({ best: Infinity, stall: 0, iterations: 0, interp: null, status: "tracking" });
  const rafRef = useRef(0);
  const dragging = useRef(false);
  const [viewRef, inView] = useInView({ rootMargin: "100px" });

  const toPx = (p) => {
    const { s } = sizeRef.current;
    return { x: (p.x + XW / 2) * s, y: (YH / 2 - p.y) * s };
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sizeRef.current.w) return;
    const ctx = canvas.getContext("2d");
    const { s, dpr } = sizeRef.current;
    const c = colorsRef.current || (colorsRef.current = readColors());
    const angles = anglesRef.current;
    const tgt = targetRef.current;
    const limits = limitsRef.current;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, XW * s, YH * s);

    // grid (0.25 units)
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -2.5; x <= 2.5; x += 0.25) {
      const px = Math.round(toPx({ x, y: 0 }).x) + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, YH * s);
    }
    for (let y = -1.5; y <= 1.5; y += 0.25) {
      const py = Math.round(toPx({ x: 0, y }).y) + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(XW * s, py);
    }
    ctx.stroke();

    // reach circle
    const o = toPx({ x: 0, y: 0 });
    ctx.strokeStyle = c.line;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(o.x, o.y, REACH * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const pts = forwardKinematics(LENGTHS, angles);

    // joint-limit wedges for joints 2 and 3 (relative to the previous link)
    if (limits !== LIMITS_OFF) {
      let phi = 0;
      for (let j = 0; j < LENGTHS.length; j++) {
        if (j > 0) {
          const p = toPx(pts[j]);
          const [lo, hi] = limits[j];
          ctx.fillStyle = c.amber;
          ctx.globalAlpha = 0.1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          // canvas angles are clockwise (y down), so negate
          ctx.arc(p.x, p.y, 0.32 * s, -(phi + lo), -(phi + hi), true);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        phi += angles[j];
      }
    }

    // links
    ctx.lineCap = "round";
    for (let i = 0; i < LENGTHS.length; i++) {
      const a = toPx(pts[i]);
      const b = toPx(pts[i + 1]);
      ctx.strokeStyle = c.fg;
      ctx.lineWidth = Math.max(6, 0.11 * s) - i * 1.5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // coordinate frames at each joint and the end effector
    if (framesRef.current) {
      // Frame i sits at joint i and rotates with link i (absolute angle φ_i);
      // the end-effector frame shares the last link's orientation.
      const phis = [];
      angles.reduce((acc, a) => {
        phis.push(acc + a);
        return acc + a;
      }, 0);
      const len = 0.22 * s;
      for (let i = 0; i <= LENGTHS.length; i++) {
        const p = toPx(pts[i]);
        const ang = phis[Math.min(i, LENGTHS.length - 1)];
        const axes = [
          [ang, c.accent],
          [ang + Math.PI / 2, c.amber],
        ];
        axes.forEach(([th, col]) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + Math.cos(th) * len, p.y - Math.sin(th) * len);
          ctx.stroke();
        });
      }
    }

    // joints
    pts.forEach((pt, i) => {
      const p = toPx(pt);
      ctx.fillStyle = i === pts.length - 1 ? c.accent : c.bg;
      ctx.strokeStyle = i === pts.length - 1 ? c.accent : c.fg;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, i === 0 ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // target crosshair
    const t = toPx(tgt);
    ctx.strokeStyle = c.amber;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 9, 0, Math.PI * 2);
    ctx.moveTo(t.x - 14, t.y);
    ctx.lineTo(t.x + 14, t.y);
    ctx.moveTo(t.x, t.y - 14);
    ctx.lineTo(t.x, t.y + 14);
    ctx.stroke();
  }, []);

  /* ------------------------------- solver ------------------------------- */

  const publish = useCallback((extra = {}) => {
    const st = solverRef.current;
    setReadout((r) => ({
      ...r,
      angles: anglesRef.current.slice(),
      error: endEffectorError(LENGTHS, anglesRef.current, targetRef.current),
      status: st.status,
      iterations: st.iterations,
      ...extra,
    }));
  }, []);

  const tick = useCallback(() => {
    const st = solverRef.current;
    const tgt = targetRef.current;
    const limits = limitsRef.current;
    let extra = {};

    if (st.interp) {
      // Joint-space interpolation to a re-seeded IK solution.
      const { from, to, k, n } = st.interp;
      const u = (k + 1) / n;
      const ease = u * u * (3 - 2 * u);
      anglesRef.current = from.map((a, i) => a + (to[i] - a) * ease);
      st.interp.k += 1;
      if (st.interp.k >= n) {
        st.interp = null;
        st.best = Infinity;
        st.stall = 0;
      }
    } else {
      const r = dlsStep(LENGTHS, anglesRef.current, tgt, limits, { maxStep: STEP_PER_FRAME });
      anglesRef.current = r.angles;
      st.iterations += 1;
      extra = { lambda: r.lambda, sigma: r.sigmaMin };
      const err = endEffectorError(LENGTHS, r.angles, tgt);
      if (err < st.best - 1e-6) {
        st.best = err;
        st.stall = 0;
      } else {
        st.stall += 1;
      }
      if (err <= TOL) {
        st.status = "reached";
      } else if (st.stall > 25) {
        const reachable = Math.hypot(tgt.x, tgt.y) <= REACH;
        if (!reachable) {
          st.status = "out_of_reach";
        } else if (!st.reseeded) {
          // Same strategy as RoboMotion: seeded multi-start, nearest valid solution.
          st.reseeded = true;
          const sol = solveIKMultiStart(LENGTHS, anglesRef.current, tgt, limits, { starts: 16, seed: 3 });
          if (sol.status === "reached") {
            st.status = "reseeding";
            st.interp = { from: anglesRef.current.slice(), to: sol.angles, k: 0, n: 40 };
          } else {
            st.status = "joint_limited";
          }
        } else {
          st.status = "joint_limited";
        }
      } else {
        st.status = "tracking";
      }
    }

    draw();
    publish(extra);
    const done = !st.interp && st.status !== "tracking" && st.status !== "reseeding" && !dragging.current;
    if (done) {
      rafRef.current = 0;
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [draw, publish]);

  const kick = useCallback(() => {
    const st = solverRef.current;
    st.best = Infinity;
    st.stall = 0;
    st.reseeded = false;
    st.interp = null;
    st.status = "tracking";
    if (!rafRef.current && inView) rafRef.current = requestAnimationFrame(tick);
  }, [tick, inView]);

  useEffect(() => {
    kick();
  }, [target, limitsOn, kick]);

  useEffect(() => {
    if (!inView && rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, [inView]);
  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  /* ------------------------------ canvas size ----------------------------- */

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const resize = () => {
      const w = wrap.getBoundingClientRect().width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const s = w / XW;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(YH * s * dpr);
      canvas.style.height = `${YH * s}px`;
      sizeRef.current = { s, dpr, w };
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
  }, [resolvedTheme, showFrames, draw]);

  /* ------------------------------ interaction ----------------------------- */

  const toWorld = (evt) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const { s } = sizeRef.current;
    return {
      x: Math.max(-XW / 2, Math.min(XW / 2, (evt.clientX - rect.left) / s - XW / 2)),
      y: Math.max(-YH / 2, Math.min(YH / 2, YH / 2 - (evt.clientY - rect.top) / s)),
    };
  };

  const onPointerDown = (evt) => {
    evt.preventDefault();
    canvasRef.current.setPointerCapture(evt.pointerId);
    dragging.current = true;
    setTarget(toWorld(evt));
  };
  const onPointerMove = (evt) => {
    if (dragging.current) setTarget(toWorld(evt));
  };
  const onPointerUp = (evt) => {
    dragging.current = false;
    canvasRef.current.releasePointerCapture?.(evt.pointerId);
  };
  const onKeyDown = (evt) => {
    const d = evt.shiftKey ? 0.25 : 0.05;
    const moves = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] };
    if (!moves[evt.key]) return;
    evt.preventDefault();
    const [dx, dy] = moves[evt.key];
    setTarget((t) => ({
      x: Math.max(-XW / 2, Math.min(XW / 2, t.x + dx)),
      y: Math.max(-YH / 2, Math.min(YH / 2, t.y + dy)),
    }));
  };

  const st = STATUS[readout.status] || STATUS.tracking;
  const deg = (r) => `${(r / DEG).toFixed(1)}°`;

  return (
    <div ref={viewRef} className="grid gap-6 lg:grid-cols-[1fr_17rem]">
      <div>
        <div ref={wrapRef} className="overflow-hidden rounded-xl border border-line">
          <canvas
            ref={canvasRef}
            tabIndex={0}
            role="img"
            aria-label={`Three-link planar arm. ${st.text}. Target at x ${target.x.toFixed(2)}, y ${target.y.toFixed(2)}.`}
            aria-describedby="ik-keys"
            className="r-focus block w-full touch-none cursor-crosshair"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={onKeyDown}
          />
        </div>
        <p id="ik-keys" className="mt-2 text-xs leading-relaxed text-subtle">
          Click or drag anywhere to move the <span className="text-amber">target</span>. Keyboard: focus the canvas and use
          the arrow keys (Shift = larger steps). The dashed circle is the arm's maximum reach.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2.5 rounded-xl border border-line bg-surface p-4">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={limitsOn} onChange={(e) => setLimitsOn(e.target.checked)} className="accent-[var(--r-accent)]" />
            Joint limits (±135° on joints 2–3)
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={showFrames} onChange={(e) => setShowFrames(e.target.checked)} className="accent-[var(--r-accent)]" />
            Show joint coordinate frames
          </label>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4" aria-live="polite">
          <span className="r-label text-[0.65rem] text-subtle">Live solver state</span>
          <p className={`mt-2 text-sm font-semibold ${st.tone}`}>{st.text}</p>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 font-mono text-xs">
            {readout.angles.map((a, i) => (
              <div key={i} className="contents">
                <dt className="text-subtle">θ{i + 1}</dt>
                <dd className="text-right text-fg">{deg(a)}</dd>
              </div>
            ))}
            <dt className="text-subtle">Position error</dt>
            <dd className="text-right text-fg">{readout.error.toFixed(4)}</dd>
            <dt className="text-subtle">DLS iterations</dt>
            <dd className="text-right text-fg">{readout.iterations}</dd>
            {mode === "engineer" && (
              <>
                <dt className="text-subtle">σ_min(J)</dt>
                <dd className="text-right text-fg">{readout.sigma.toFixed(3)}</dd>
                <dt className="text-subtle">Damping λ</dt>
                <dd className="text-right text-fg">{readout.lambda.toFixed(3)}</dd>
              </>
            )}
          </dl>
          <p className="mt-3 text-[0.68rem] leading-snug text-subtle">Link lengths 1.0 / 0.8 / 0.6 units.</p>
        </div>
      </div>

      <div className="lg:col-span-2 rounded-xl border border-line bg-surface p-4 text-sm leading-relaxed text-muted sm:p-5">
        {mode === "engineer" ? (
          <>
            <p className="font-semibold text-fg">Implementation</p>
            <ul className="mt-2 space-y-1.5">
              <li>• Damped least squares: Δθ = Jᵀ(JJᵀ + λ²I)⁻¹e on the 2 × 3 positional Jacobian, one step per animation frame (≤ {STEP_PER_FRAME} rad).</li>
              <li>• Adaptive damping: λ grows as the smallest singular value of J falls below a threshold — near the stretched-out singularity you can watch σ_min → 0 and λ rise.</li>
              <li>• Joint limits by clamping after each step; if progress stalls below the limits, a seeded 16-start IK search picks the reachable solution nearest the current pose and the arm interpolates to it — the same multi-start idea RoboMotion uses on the 7-DOF Panda.</li>
            </ul>
          </>
        ) : (
          <>
            <p className="font-semibold text-fg">What you're seeing</p>
            <p className="mt-2">
              Inverse kinematics answers “what joint angles put the hand on the target?”. Instead of solving it in one
              shot, the arm takes many small corrective steps, each nudging every joint in the direction that shrinks
              the remaining error. The amber wedges show how far each joint may bend; if the arm gets stuck against a
              limit it tries other starting poses and swings to the closest one that works.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
