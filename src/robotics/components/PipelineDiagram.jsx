import { useEffect, useId, useMemo, useRef, useState } from "react";

/**
 * Interactive, data-driven architecture diagram (SVG).
 *
 * `architecture` comes from roboticsProjects.js: nodes, edges and two grid
 * layouts ("wide" left-to-right, "narrow" top-to-bottom). Edges are routed
 * orthogonally; an edge flagged `loop` is drawn as a closed feedback curve.
 * Nodes are keyboard-focusable buttons; selecting one shows its details.
 */

const DIMS = {
  h: { cellW: 188, cellH: 104, nodeW: 168, nodeH: 60, label: 13, sub: 10 },
  v1: { cellW: 284, cellH: 76, nodeW: 244, nodeH: 52, label: 13, sub: 10 },
  v: { cellW: 118, cellH: 90, nodeW: 106, nodeH: 58, label: 11, sub: 8.6 },
};
const PAD = 14;
const LOOP_PAD = 46;
const NARROW_BELOW = 720;

function useContainerWidth(ref) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setWidth(el.getBoundingClientRect().width);
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return width;
}

function computeLayout(architecture, mode) {
  const layout = architecture.layouts[mode];
  const dims = layout.flow === "h" ? DIMS.h : layout.cols === 1 ? DIMS.v1 : DIMS.v;
  const hasLoop = architecture.edges.some((e) => e[2]?.loop);
  const extraBottom = hasLoop && layout.flow === "h" ? LOOP_PAD : 0;
  const extraRight = hasLoop && layout.flow === "v" ? LOOP_PAD + 10 : 0;

  const pos = {};
  for (const node of architecture.nodes) {
    const [c, r] = layout.at[node.id];
    pos[node.id] = {
      cx: PAD + c * dims.cellW + dims.cellW / 2,
      cy: PAD + r * dims.cellH + dims.cellH / 2,
    };
  }
  const width = PAD * 2 + layout.cols * dims.cellW + extraRight;
  const height = PAD * 2 + layout.rows * dims.cellH + extraBottom;
  return { layout, dims, pos, width, height };
}

function routeEdge(from, to, opts, L) {
  const { nodeW: w, nodeH: h } = L.dims;
  const a = L.pos[from];
  const b = L.pos[to];

  if (opts?.loop) {
    if (L.layout.flow === "h") {
      const yA = a.cy + h / 2;
      const yB = b.cy + h / 2;
      const dip = Math.max(yA, yB) + LOOP_PAD - 8;
      return {
        d: `M ${a.cx} ${yA} C ${a.cx} ${dip}, ${b.cx} ${dip}, ${b.cx} ${yB + 2}`,
        labelAt: { x: (a.cx + b.cx) / 2, y: dip - 6 },
      };
    }
    const xA = a.cx + w / 2;
    const xB = b.cx + w / 2;
    const bulge = Math.max(xA, xB) + LOOP_PAD;
    return {
      d: `M ${xA} ${a.cy} C ${bulge} ${a.cy}, ${bulge} ${b.cy}, ${xB + 2} ${b.cy}`,
      labelAt: { x: bulge - 8, y: (a.cy + b.cy) / 2, vertical: true },
    };
  }

  if (a.cy === b.cy) {
    const dir = b.cx > a.cx ? 1 : -1;
    return { d: `M ${a.cx + (dir * w) / 2} ${a.cy} H ${b.cx - (dir * w) / 2 - dir * 2}` };
  }
  if (a.cx === b.cx) {
    const dir = b.cy > a.cy ? 1 : -1;
    return { d: `M ${a.cx} ${a.cy + (dir * h) / 2} V ${b.cy - (dir * h) / 2 - dir * 2}` };
  }
  if (L.layout.flow === "h") {
    const x1 = a.cx + w / 2;
    const x2 = b.cx - w / 2 - 2;
    const mx = (x1 + x2) / 2;
    return { d: `M ${x1} ${a.cy} H ${mx} V ${b.cy} H ${x2}` };
  }
  const y1 = a.cy + h / 2;
  const y2 = b.cy - h / 2 - 2;
  const my = (y1 + y2) / 2;
  return { d: `M ${a.cx} ${y1} V ${my} H ${b.cx} V ${y2}` };
}

export const PipelineDiagram = ({ architecture, className = "" }) => {
  const wrapRef = useRef(null);
  const width = useContainerWidth(wrapRef);
  const mode = width && width < NARROW_BELOW ? "narrow" : "wide";
  const L = useMemo(() => computeLayout(architecture, mode), [architecture, mode]);
  const [selected, setSelected] = useState(architecture.nodes[0].id);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const nodeRefs = useRef({});

  const selectedNode = architecture.nodes.find((n) => n.id === selected);
  const connected = new Set(
    architecture.edges.filter(([f, t]) => f === selected || t === selected).flatMap(([f, t]) => [f, t])
  );

  const focusNode = (idx) => {
    const n = architecture.nodes[(idx + architecture.nodes.length) % architecture.nodes.length];
    setSelected(n.id);
    nodeRefs.current[n.id]?.focus();
  };

  const onKeyDown = (e, idx, id) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setSelected(id);
    } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      focusNode(idx + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      focusNode(idx - 1);
    }
  };

  const { dims } = L;
  const maxW = mode === "narrow" ? Math.round(L.width * 1.35) : undefined;

  return (
    <div className={className}>
      <div ref={wrapRef} className="w-full">
        {width > 0 && (
          <svg
            viewBox={`0 0 ${L.width} ${L.height}`}
            className="w-full h-auto mx-auto block select-none"
            style={maxW ? { maxWidth: maxW } : undefined}
            role="group"
            aria-labelledby={`${uid}-title`}
            aria-describedby={`${uid}-hint`}
          >
            <title id={`${uid}-title`}>{architecture.title}</title>
            <defs>
              <marker id={`${uid}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M0,0 L10,5 L0,10 z" className="fill-line-strong" />
              </marker>
              <marker id={`${uid}-arrow-on`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M0,0 L10,5 L0,10 z" className="fill-accent" />
              </marker>
              <marker id={`${uid}-arrow-loop`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M0,0 L10,5 L0,10 z" className="fill-amber" />
              </marker>
            </defs>

            {architecture.edges.map(([from, to, opts]) => {
              const r = routeEdge(from, to, opts, L);
              const active = from === selected || to === selected;
              const isLoop = !!opts?.loop;
              return (
                <g key={`${from}-${to}`} aria-hidden="true">
                  <path
                    d={r.d}
                    fill="none"
                    strokeWidth={isLoop ? 1.6 : active ? 1.6 : 1.2}
                    strokeLinejoin="round"
                    strokeDasharray={isLoop ? "5 4" : undefined}
                    className={`${isLoop ? "stroke-amber motion-safe:animate-[r-dash_1.6s_linear_infinite]" : active ? "stroke-accent" : "stroke-line-strong"} transition-colors`}
                    markerEnd={`url(#${uid}-${isLoop ? "arrow-loop" : active ? "arrow-on" : "arrow"})`}
                  />
                  {isLoop && opts.label && r.labelAt && (
                    <text
                      x={r.labelAt.x}
                      y={r.labelAt.y}
                      textAnchor="middle"
                      transform={r.labelAt.vertical ? `rotate(90 ${r.labelAt.x} ${r.labelAt.y})` : undefined}
                      className="fill-amber font-mono"
                      fontSize={9.5}
                    >
                      {opts.label}
                    </text>
                  )}
                </g>
              );
            })}

            {architecture.nodes.map((n, idx) => {
              const p = L.pos[n.id];
              const isSel = n.id === selected;
              const isNear = connected.has(n.id) && !isSel;
              const x = p.cx - dims.nodeW / 2;
              const y = p.cy - dims.nodeH / 2;
              return (
                <g
                  key={n.id}
                  ref={(el) => {
                    nodeRefs.current[n.id] = el;
                  }}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSel}
                  aria-label={`${n.label}: ${n.sub}`}
                  onClick={() => setSelected(n.id)}
                  onKeyDown={(e) => onKeyDown(e, idx, n.id)}
                  className="cursor-pointer outline-none group"
                >
                  <rect
                    x={x}
                    y={y}
                    width={dims.nodeW}
                    height={dims.nodeH}
                    rx={8}
                    strokeWidth={isSel ? 1.6 : 1}
                    className={`transition-colors ${
                      isSel
                        ? "fill-accent-soft stroke-accent"
                        : isNear
                          ? "fill-surface-2 stroke-accent/60"
                          : "fill-surface-2 stroke-line-strong group-hover:stroke-accent"
                    } group-focus-visible:stroke-accent`}
                  />
                  <rect
                    x={x - 3}
                    y={y - 3}
                    width={dims.nodeW + 6}
                    height={dims.nodeH + 6}
                    rx={10}
                    fill="none"
                    strokeWidth={2}
                    className="stroke-accent opacity-0 group-focus-visible:opacity-100"
                  />
                  <text
                    x={p.cx}
                    y={p.cy - dims.nodeH * 0.08}
                    textAnchor="middle"
                    fontSize={dims.label}
                    fontWeight={600}
                    className="fill-fg"
                  >
                    {n.label}
                  </text>
                  <text
                    x={p.cx}
                    y={p.cy + dims.nodeH * 0.27}
                    textAnchor="middle"
                    fontSize={dims.sub}
                    className={`font-mono ${isSel ? "fill-accent" : "fill-muted"}`}
                  >
                    {n.sub}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>

      <p id={`${uid}-hint`} className="sr-only">
        Select a stage to read what it does. Use arrow keys to move between stages.
      </p>

      {selectedNode && (
        <div
          className="mt-4 rounded-xl border border-line bg-surface-2/60 px-4 py-3 sm:px-5 sm:py-4"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="r-label text-accent">
              Stage {architecture.nodes.indexOf(selectedNode) + 1} / {architecture.nodes.length}
            </span>
            <h4 className="text-sm font-semibold text-fg">{selectedNode.label}</h4>
            <span className="font-mono text-xs text-muted">{selectedNode.sub}</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted">{selectedNode.detail}</p>
        </div>
      )}
    </div>
  );
};
