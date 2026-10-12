import assert from "node:assert/strict";
import { test } from "node:test";
import { assignRanks, layoutDiagram } from "../src/layout.ts";
import { buildSkeleton, edgePoint, segmentHitsNode } from "../src/skeleton.ts";
import { validateSpec } from "../src/spec.ts";
import { loadStyle } from "../src/style.ts";
import type { DiagramSpec } from "../src/types.ts";

const style = loadStyle(undefined, "/nonexistent-dir");
const spec: DiagramSpec = {
  nodes: [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
    { id: "c", label: "C" },
  ],
  edges: [
    { from: "a", to: "b" },
    { from: "b", to: "c" },
    { from: "c", to: "a" }, // cycle must not hang the layering
  ],
};

test("ranks follow edges and survive cycles", () => {
  const ranks = assignRanks(spec);
  assert.deepEqual([ranks.get("a"), ranks.get("b"), ranks.get("c")], [0, 1, 2]);
});

test("LR layout places ranks left-to-right, TB top-to-bottom", () => {
  const lr = layoutDiagram({ ...spec, direction: "LR" }, style).nodes;
  assert.ok(lr[0]!.x < lr[1]!.x && lr[1]!.x < lr[2]!.x);
  const tb = layoutDiagram({ ...spec, direction: "TB" }, style).nodes;
  assert.ok(tb[0]!.y < tb[1]!.y && tb[1]!.y < tb[2]!.y);
});

test("manual x/y override auto layout", () => {
  const layout = layoutDiagram({ nodes: [{ id: "a", label: "A", x: 500, y: 300 }] }, style);
  assert.equal(layout.nodes[0]!.x, 500);
  assert.equal(layout.nodes[0]!.y, 300);
});

test("groups wrap their members", () => {
  const grouped: DiagramSpec = {
    groups: [{ id: "g", label: "G" }],
    nodes: [{ id: "a", label: "A", group: "g" }, { id: "b", label: "B", group: "g" }],
    edges: [{ from: "a", to: "b" }],
  };
  const layout = layoutDiagram(grouped, style);
  const group = layout.groups[0]!;
  for (const n of layout.nodes) {
    assert.ok(n.x >= group.x && n.x + n.width <= group.x + group.width);
    assert.ok(n.y >= group.y && n.y + n.height <= group.y + group.height);
  }
});

test("edgePoint lands on the outline", () => {
  const node = { spec: { id: "a", label: "A" }, x: 0, y: 0, width: 100, height: 50 };
  assert.deepEqual(edgePoint(node, { x: 300, y: 25 }), { x: 100, y: 25 });
  const diamond = { ...node, spec: { ...node.spec, shape: "diamond" as const } };
  assert.deepEqual(edgePoint(diamond, { x: 300, y: 25 }), { x: 100, y: 25 });
});

test("skeleton applies style config and binds edges", () => {
  const sloppy = { ...style, shape: { ...style.shape, roughness: 2 as const } };
  const skeleton = buildSkeleton(spec, layoutDiagram(spec, sloppy), sloppy);
  const rect = skeleton.find((e) => e.id === "a")!;
  assert.equal(rect.roughness, 2);
  const arrow = skeleton.find((e) => e.type === "arrow")!;
  assert.deepEqual(arrow.start, { id: "a" });
  assert.deepEqual(arrow.end, { id: "b" });
});

test("opposite edges bow apart (3 points)", () => {
  const pair: DiagramSpec = {
    nodes: [{ id: "a", label: "A" }, { id: "b", label: "B" }],
    edges: [{ from: "a", to: "b" }, { from: "b", to: "a" }],
  };
  const arrows = buildSkeleton(pair, layoutDiagram(pair, style), style).filter((e) => e.type === "arrow");
  assert.equal((arrows[0]!.points as unknown[]).length, 3);
});

test("validateSpec reports all problems", () => {
  assert.throws(
    () => validateSpec({ nodes: [{ id: "a", label: "A", group: "x" }], edges: [{ from: "a", to: "zzz" }] }),
    /unknown group 'x'[\s\S]*unknown node 'zzz'/,
  );
  assert.throws(() => validateSpec({ nodes: [] }), /non-empty/);
});

test("pure sources are pulled next to their target", () => {
  const chain: DiagramSpec = {
    nodes: ["a", "b", "c", "x"].map((id) => ({ id, label: id })),
    edges: [{ from: "a", to: "b" }, { from: "b", to: "c" }, { from: "x", to: "c" }],
  };
  const ranks = assignRanks(chain);
  assert.equal(ranks.get("x"), 1); // not 0: it sits right before c
  assert.equal(ranks.get("a"), 0);
});

test("segmentHitsNode detects a crossing, ignores a miss", () => {
  const node = { spec: { id: "n", label: "n" }, x: 100, y: 0, width: 50, height: 50 };
  assert.equal(segmentHitsNode({ x: 0, y: 25 }, { x: 300, y: 25 }, node), true);
  assert.equal(segmentHitsNode({ x: 0, y: 200 }, { x: 300, y: 200 }, node), false);
});

test("edges that would cross a node are bent around it", () => {
  const spec2: DiagramSpec = {
    nodes: [
      { id: "a", label: "A", x: 0, y: 0, width: 100, height: 50 },
      { id: "mid", label: "M", x: 200, y: 0, width: 100, height: 50 },
      { id: "b", label: "B", x: 400, y: 0, width: 100, height: 50 },
    ],
    edges: [{ from: "a", to: "b" }],
  };
  const arrow = buildSkeleton(spec2, layoutDiagram(spec2, style), style).find((e) => e.type === "arrow")!;
  assert.equal((arrow.points as unknown[]).length, 3);
});
