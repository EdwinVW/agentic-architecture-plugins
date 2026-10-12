import type { DiagramSpec, NodeSpec, StyleConfig } from "./types.ts";

export interface PlacedNode {
  spec: NodeSpec;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlacedGroup {
  id: string;
  label?: string;
  style?: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Layout {
  nodes: PlacedNode[];
  groups: PlacedGroup[];
  title?: { text: string; x: number; y: number };
}

// Average glyph width of the hand-drawn fonts relative to font size. Rough on
// purpose: Excalidraw re-measures the text itself, this only sizes the boxes.
const GLYPH_WIDTH_RATIO = 0.6;
const LINE_HEIGHT_RATIO = 1.25;

export function estimateNodeSize(node: NodeSpec, style: StyleConfig): { width: number; height: number } {
  const lines = node.label.split("\n");
  const longest = Math.max(...lines.map((l) => l.length));
  const textWidth = longest * style.text.fontSize * GLYPH_WIDTH_RATIO;
  const textHeight = lines.length * style.text.fontSize * LINE_HEIGHT_RATIO;
  let width = Math.max(style.layout.nodeMinWidth, textWidth + 2 * style.layout.nodePaddingX);
  let height = Math.max(style.layout.nodeHeight, textHeight + 36);
  // Diamonds and ellipses have less usable inner area than a rectangle.
  if (node.shape === "diamond") {
    width *= 1.6;
    height *= 1.5;
  } else if (node.shape === "ellipse") {
    width *= 1.25;
    height *= 1.2;
  } else if (node.shape === "text") {
    width = textWidth;
    height = textHeight;
  }
  return { width: node.width ?? Math.ceil(width), height: node.height ?? Math.ceil(height) };
}

/** Longest-path layering. Edges that would close a cycle are ignored for ranking. */
export function assignRanks(spec: DiagramSpec): Map<string, number> {
  const hasIncoming = new Set((spec.edges ?? []).map((e) => e.to));
  const successors = new Map<string, string[]>(spec.nodes.map((n) => [n.id, []]));
  for (const edge of spec.edges ?? []) successors.get(edge.from)?.push(edge.to);

  const forward = new Map<string, string[]>(spec.nodes.map((n) => [n.id, []]));
  const state = new Map<string, "visiting" | "done">();
  const visit = (id: string): void => {
    state.set(id, "visiting");
    for (const next of successors.get(id) ?? []) {
      if (state.get(next) === "visiting") continue; // back edge -> drop
      forward.get(id)!.push(next);
      if (!state.has(next)) visit(next);
    }
    state.set(id, "done");
  };
  for (const node of spec.nodes) if (!hasIncoming.has(node.id) && !state.has(node.id)) visit(node.id);
  for (const node of spec.nodes) if (!state.has(node.id)) visit(node.id);

  const rank = new Map<string, number>(spec.nodes.map((n) => [n.id, 0]));
  // Relax in repeated passes; the forward graph is acyclic so this terminates.
  for (let pass = 0; pass < spec.nodes.length; pass++) {
    let changed = false;
    for (const [from, tos] of forward) {
      for (const to of tos) {
        if (rank.get(to)! < rank.get(from)! + 1) {
          rank.set(to, rank.get(from)! + 1);
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  // Pure sources would otherwise all sit in rank 0 and need long edges (which
  // cut through other nodes). Pull them next to their nearest target instead.
  for (const node of spec.nodes) {
    const targets = successors.get(node.id)!.filter((t) => t !== node.id);
    if (!hasIncoming.has(node.id) && targets.length) {
      rank.set(node.id, Math.min(...targets.map((t) => rank.get(t)!)) - 1);
    }
  }
  const lowest = Math.min(...rank.values());
  for (const [id, value] of rank) rank.set(id, value - lowest);
  return rank;
}

export function layoutDiagram(spec: DiagramSpec, style: StyleConfig): Layout {
  const direction = spec.direction ?? style.layout.direction;
  const horizontal = direction === "LR";
  const hasGroups = (spec.groups ?? []).length > 0;
  // Leave room between ranks/siblings for group borders and labels.
  const minGap = hasGroups ? 2 * style.group.padding + 24 : 0;
  const gapX = Math.max(style.layout.gapX, minGap);
  const gapY = Math.max(style.layout.gapY, minGap);

  const sizes = new Map(spec.nodes.map((n) => [n.id, estimateNodeSize(n, style)]));
  const ranks = assignRanks(spec);
  const layers: NodeSpec[][] = [];
  for (const node of spec.nodes) (layers[ranks.get(node.id)!] ??= []).push(node);

  // Order inside a layer: keep group members together, then follow the average
  // position of predecessors to reduce crossings (single barycenter pass).
  const groupOrder = new Map((spec.groups ?? []).map((g, i) => [g.id, i]));
  const order = new Map<string, number>();
  layers.forEach((layer, rankIndex) => {
    const keyOf = (n: NodeSpec): number => {
      const preds = (spec.edges ?? []).filter((e) => e.to === n.id && order.has(e.from));
      return preds.length ? preds.reduce((s, e) => s + order.get(e.from)!, 0) / preds.length : spec.nodes.indexOf(n);
    };
    if (rankIndex > 0) {
      layer.sort(
        (a, b) =>
          (groupOrder.get(a.group ?? "") ?? -1) - (groupOrder.get(b.group ?? "") ?? -1) || keyOf(a) - keyOf(b),
      );
    }
    layer.forEach((n, i) => order.set(n.id, i));
  });

  // Along-axis = rank direction, cross-axis = position inside the layer.
  const along = (id: string) => (horizontal ? sizes.get(id)!.width : sizes.get(id)!.height);
  const across = (id: string) => (horizontal ? sizes.get(id)!.height : sizes.get(id)!.width);
  const baseAlongGap = horizontal ? gapX : gapY;
  // Room between rank r and r+1 for the widest label of an edge leaving rank r (labels sit on the arrows).
  const labelRoom = (rankIndex: number): number => {
    let room = 0;
    for (const edge of spec.edges ?? []) {
      if (!edge.label || ranks.get(edge.from) !== rankIndex) continue;
      const lines = edge.label.split("\n");
      const labelSize = horizontal
        ? Math.max(...lines.map((l) => l.length)) * (style.text.fontSize - 4) * GLYPH_WIDTH_RATIO
        : lines.length * style.text.fontSize * LINE_HEIGHT_RATIO;
      room = Math.max(room, labelSize + 60);
    }
    return room;
  };
  const acrossGap = horizontal ? gapY : gapX;

  const layerExtent = layers.map((layer) =>
    (layer ?? []).reduce((sum, n, i) => sum + across(n.id) + (i ? acrossGap : 0), 0),
  );
  const maxExtent = Math.max(...layerExtent, 0);

  const placed = new Map<string, PlacedNode>();
  let alongCursor = 0;
  layers.forEach((layer, rankIndex) => {
    if (!layer) return;
    const thickness = Math.max(...layer.map((n) => along(n.id)));
    let acrossCursor = (maxExtent - layerExtent[rankIndex]!) / 2;
    for (const node of layer) {
      const { width, height } = sizes.get(node.id)!;
      const alongPos = alongCursor + (thickness - along(node.id)) / 2;
      placed.set(node.id, {
        spec: node,
        x: node.x ?? (horizontal ? alongPos : acrossCursor),
        y: node.y ?? (horizontal ? acrossCursor : alongPos),
        width,
        height,
      });
      acrossCursor += across(node.id) + acrossGap;
    }
    alongCursor += thickness + Math.max(baseAlongGap, labelRoom(rankIndex));
  });

  const nodes = spec.nodes.map((n) => placed.get(n.id)!);
  const groups = (spec.groups ?? []).flatMap((g): PlacedGroup[] => {
    const members = nodes.filter((n) => n.spec.group === g.id);
    if (!members.length) return [];
    const pad = style.group.padding;
    const labelRoom = g.label ? style.text.fontSize * 1.6 : 0;
    const minX = Math.min(...members.map((m) => m.x)) - pad;
    const minY = Math.min(...members.map((m) => m.y)) - pad - labelRoom;
    const maxX = Math.max(...members.map((m) => m.x + m.width)) + pad;
    const maxY = Math.max(...members.map((m) => m.y + m.height)) + pad;
    return [{ id: g.id, label: g.label, style: g.style, x: minX, y: minY, width: maxX - minX, height: maxY - minY }];
  });

  let title: Layout["title"];
  if (spec.title) {
    const top = Math.min(...nodes.map((n) => n.y), ...groups.map((g) => g.y));
    const left = Math.min(...nodes.map((n) => n.x), ...groups.map((g) => g.x));
    title = { text: spec.title, x: left, y: top - style.text.titleFontSize * 2.2 };
  }
  return { nodes, groups, title };
}
