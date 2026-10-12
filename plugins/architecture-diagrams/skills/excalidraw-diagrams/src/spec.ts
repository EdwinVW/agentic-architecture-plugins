import type { DiagramSpec } from "./types.ts";

/** Validates the spec and throws one readable error listing every problem found. */
export function validateSpec(spec: DiagramSpec): void {
  const problems: string[] = [];
  if (!spec || !Array.isArray(spec.nodes) || spec.nodes.length === 0) {
    throw new Error("Spec needs a non-empty 'nodes' array");
  }
  const ids = new Set<string>();
  for (const node of spec.nodes) {
    if (!node.id) problems.push("a node has no 'id'");
    else if (ids.has(node.id)) problems.push(`duplicate node id '${node.id}'`);
    ids.add(node.id);
    if (node.label === undefined) problems.push(`node '${node.id}' has no 'label'`);
  }
  const groupIds = new Set((spec.groups ?? []).map((g) => g.id));
  for (const node of spec.nodes) {
    if (node.group && !groupIds.has(node.group)) problems.push(`node '${node.id}' uses unknown group '${node.group}'`);
  }
  for (const edge of spec.edges ?? []) {
    if (!ids.has(edge.from)) problems.push(`edge from unknown node '${edge.from}'`);
    if (!ids.has(edge.to)) problems.push(`edge to unknown node '${edge.to}'`);
  }
  if (problems.length) throw new Error(`Invalid diagram spec:\n - ${problems.join("\n - ")}`);
}
