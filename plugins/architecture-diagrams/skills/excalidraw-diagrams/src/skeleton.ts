import type { Layout, PlacedNode } from "./layout.ts";
import { resolveColor } from "./style.ts";
import { FONT_IDS, type DiagramSpec, type StyleConfig } from "./types.ts";

/** Loosely typed on purpose: the strict types live in the browser bundle (Excalidraw). */
export type Skeleton = Record<string, unknown>;

const ROUNDNESS_ADAPTIVE = { type: 3 };
const ROUNDNESS_PROPORTIONAL = { type: 2 };
/** Sideways offset (px) for edges that have a counterpart in the opposite direction. */
const BULGE = 45;

/** Point where the line from the node's center towards `target` leaves the node's outline. */
export function edgePoint(node: PlacedNode, target: { x: number; y: number }): { x: number; y: number } {
  const cx = node.x + node.width / 2;
  const cy = node.y + node.height / 2;
  const dx = target.x - cx;
  const dy = target.y - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const hw = node.width / 2;
  const hh = node.height / 2;
  let scale: number;
  switch (node.spec.shape) {
    case "ellipse":
      scale = 1 / Math.sqrt((dx * dx) / (hw * hw) + (dy * dy) / (hh * hh));
      break;
    case "diamond":
      scale = 1 / (Math.abs(dx) / hw + Math.abs(dy) / hh);
      break;
    default:
      scale = Math.min(hw / Math.abs(dx || 1e-9), hh / Math.abs(dy || 1e-9));
  }
  return { x: cx + dx * scale, y: cy + dy * scale };
}

const AVOID_MARGIN = 10;

/** Does the segment a->b cross the (slightly enlarged) box of `node`? Liang-Barsky clipping. */
export function segmentHitsNode(a: { x: number; y: number }, b: { x: number; y: number }, node: PlacedNode): boolean {
  const left = node.x - AVOID_MARGIN;
  const right = node.x + node.width + AVOID_MARGIN;
  const top = node.y - AVOID_MARGIN;
  const bottom = node.y + node.height + AVOID_MARGIN;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  for (const [p, q] of [
    [-dx, a.x - left],
    [dx, right - a.x],
    [-dy, a.y - top],
    [dy, bottom - a.y],
  ] as const) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) t0 = Math.max(t0, r);
      else t1 = Math.min(t1, r);
      if (t0 > t1) return false;
    }
  }
  return true;
}

function pathHits(a: { x: number; y: number }, via: { x: number; y: number }, b: { x: number; y: number }, node: PlacedNode): boolean {
  return segmentHitsNode(a, via, node) || segmentHitsNode(via, b, node);
}

export function buildSkeleton(spec: DiagramSpec, layout: Layout, style: StyleConfig): Skeleton[] {
  const fontFamily = FONT_IDS[style.text.fontFamily];
  const roundness = style.shape.rounded ? ROUNDNESS_ADAPTIVE : null;
  const base = {
    strokeWidth: style.shape.strokeWidth,
    strokeStyle: style.shape.strokeStyle,
    fillStyle: style.shape.fillStyle,
    roughness: style.shape.roughness,
    opacity: style.shape.opacity,
  };
  const out: Skeleton[] = [];

  // Draw order = z-order: groups (back), nodes, edges, title.
  for (const group of layout.groups) {
    const color = group.style ? resolveColor(style, group.style) : { fill: style.group.fill };
    out.push({
      type: "rectangle",
      id: `group-${group.id}`,
      x: group.x,
      y: group.y,
      width: group.width,
      height: group.height,
      ...base,
      strokeColor: color.stroke ?? style.group.strokeColor,
      strokeStyle: style.group.strokeStyle,
      strokeWidth: style.group.strokeWidth,
      backgroundColor: color.fill,
      roundness,
    });
    if (group.label) {
      out.push({
        type: "text",
        id: `group-label-${group.id}`,
        x: group.x + style.group.padding * 0.6,
        y: group.y + style.group.padding * 0.5,
        text: group.label,
        fontSize: style.text.fontSize,
        fontFamily,
        strokeColor: style.text.color,
      });
    }
  }

  for (const node of layout.nodes) {
    const color = resolveColor(style, node.spec.style);
    const label = {
      text: node.spec.label,
      fontSize: style.text.fontSize,
      fontFamily,
      strokeColor: color.textColor ?? style.text.color,
    };
    if (node.spec.shape === "text") {
      out.push({ type: "text", id: node.spec.id, x: node.x, y: node.y, ...label });
      continue;
    }
    out.push({
      type: node.spec.shape ?? "rectangle",
      id: node.spec.id,
      x: node.x,
      y: node.y,
      width: node.width,
      height: node.height,
      ...base,
      strokeColor: color.stroke ?? style.shape.strokeColor,
      backgroundColor: color.fill,
      // Diamonds look wrong with adaptive rounding; ellipses ignore it.
      roundness: node.spec.shape === "diamond" ? ROUNDNESS_PROPORTIONAL : roundness,
      label,
    });
  }

  const byId = new Map(layout.nodes.map((n) => [n.spec.id, n]));
  for (const edge of spec.edges ?? []) {
    const from = byId.get(edge.from)!;
    const to = byId.get(edge.to)!;
    const fromCenter = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
    const toCenter = { x: to.x + to.width / 2, y: to.y + to.height / 2 };
    // When both A->B and B->A exist, bow each edge to its own side so they do not overlap.
    const hasReverse = (spec.edges ?? []).some((e) => e.from === edge.to && e.to === edge.from);
    const distance = Math.hypot(toCenter.x - fromCenter.x, toCenter.y - fromCenter.y) || 1;
    const others = layout.nodes.filter((n) => n !== from && n !== to);
    const midpointFor = (offset: number) => ({
      x: (fromCenter.x + toCenter.x) / 2 + ((toCenter.y - fromCenter.y) / distance) * offset,
      y: (fromCenter.y + toCenter.y) / 2 - ((toCenter.x - fromCenter.x) / distance) * offset,
    });
    let bulge = hasReverse ? Math.min(BULGE, distance * 0.3) : 0;
    // Bend the edge around nodes it would otherwise cross: try growing offsets on both sides.
    if (others.some((n) => segmentHitsNode(fromCenter, toCenter, n)) || (bulge && others.some((n) => pathHits(fromCenter, midpointFor(bulge), toCenter, n)))) {
      // Alternate sides, growing by 40px, until the detour clears every other node.
      const candidates = Array.from({ length: 24 }, (_, i) => (i % 2 ? -1 : 1) * 40 * (Math.floor(i / 2) + 1));
      bulge = candidates.find((c) => !others.some((n) => pathHits(fromCenter, midpointFor(c), toCenter, n))) ?? bulge;
    }
    const middle = midpointFor(bulge);
    const start = edgePoint(from, bulge ? middle : toCenter);
    const end = edgePoint(to, bulge ? middle : fromCenter);
    const arrow = edge.arrow ?? "end";
    const curved = style.edge.routing === "curved" || bulge > 0;
    out.push({
      type: "arrow",
      x: start.x,
      y: start.y,
      points: bulge
        ? [
            [0, 0],
            [middle.x - start.x, middle.y - start.y],
            [end.x - start.x, end.y - start.y],
          ]
        : [
            [0, 0],
            [end.x - start.x, end.y - start.y],
          ],
      start: { id: edge.from },
      end: { id: edge.to },
      strokeColor: edge.color ?? style.edge.strokeColor,
      strokeWidth: style.edge.strokeWidth,
      strokeStyle: edge.line ?? "solid",
      roughness: style.edge.roughness,
      roundness: curved ? ROUNDNESS_PROPORTIONAL : null,
      startArrowhead: arrow === "both" || arrow === "start" ? style.edge.arrowhead : null,
      endArrowhead: arrow === "both" || arrow === "end" ? style.edge.arrowhead : null,
      ...(edge.label
        ? { label: { text: edge.label, fontSize: style.text.fontSize - 4, fontFamily, strokeColor: style.text.color } }
        : {}),
    });
  }

  if (layout.title) {
    out.push({
      type: "text",
      x: layout.title.x,
      y: layout.title.y,
      text: layout.title.text,
      fontSize: style.text.titleFontSize,
      fontFamily,
      strokeColor: style.text.color,
    });
  }
  return out;
}
