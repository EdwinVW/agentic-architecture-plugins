---
name: excalidraw-diagrams
description: Create hand-drawn style diagrams with Excalidraw. Generates the editable .excalidraw source plus a .png (headless Chromium via Playwright) for inline use in markdown. Use when the user asks for a diagram, architecture drawing, flow, sketch or visual in a talk, blog post, README or document, or wants an existing .excalidraw file rendered to an image.
---

# Excalidraw diagrams

You write a small **diagram spec** (JSON). The CLI lays it out, expands it into a real `.excalidraw` file (editable at https://excalidraw.com), and renders a `.png` with a headless browser. Styling comes from a config file, never from the spec.

## Workflow

1. **Check setup.** If `<skill>/dist/renderer.js` or `<skill>/node_modules` is missing, tell the user to run `pnpm bootstrap` in the skill folder (see README.md) — do not run it silently, it downloads ~100 MB (Chromium).
2. **Write the spec** next to where the image will be used, e.g. `talks/<talk>/diagrams/<name>.spec.json`. Keep it small: 5–12 nodes read well. Use `\n` in labels for line breaks.
3. **Render** from the repo root (paths are resolved against your current directory):
   ```bash
   pnpm --dir <skill-folder> diagram <path>/<name>.spec.json [--style <style.json>] [--out <dir>] [--svg]
   ```
   This writes `<name>.excalidraw` and `<name>.png` next to the spec (or into `--out`).
4. **Look at the PNG** (read the image) and fix the spec if labels overlap, arrows cross awkwardly or something is unclear. Iterate until it reads well.
5. **Embed** in markdown: `![Alt text describing the diagram](<name>.png)`. Always write meaningful alt text. Do not add any caption below the image or any references to the source image to the text. Commit the `.spec.json` and `.excalidraw` sources together with the `.png`.

To render an existing drawing, pass the `.excalidraw` file instead of a spec (it is only rendered, not changed).

## Spec format

```json
{
  "title": "Optional title",
  "direction": "LR",
  "groups": [{ "id": "ai", "label": "AI assistant", "style": "gray" }],
  "nodes": [
    { "id": "a", "label": "Generate\nideas", "style": "blue", "group": "ai" },
    { "id": "b", "label": "Approved?", "shape": "diamond", "style": "yellow" }
  ],
  "edges": [
    { "from": "a", "to": "b" },
    { "from": "b", "to": "a", "label": "no", "line": "dashed" }
  ]
}
```

| Field | Values |
|---|---|
| `direction` | `LR` (default from style) or `TB` |
| node `shape` | `rectangle` (default), `ellipse`, `diamond`, `text` (label only, no box) |
| node/group `style` | a palette name from the style config (`blue`, `yellow`, `green`, …) or a hex color |
| node `x`,`y`,`width`,`height` | optional manual override; everything else is auto-laid-out |
| node `group` | id of a group; the group is drawn as a box around its members |
| edge `line` | `solid` (default), `dashed`, `dotted` |
| edge `arrow` | `end` (default), `start`, `both`, `none` |
| edge `label`, `color` | optional |

Layout is layered (rank = longest path from the sources) and cycles are handled; opposite edges (A→B and B→A) bow apart automatically. Use palette colors **semantically** (e.g. one color per kind of component) and keep the same meaning across diagrams in one document.

## Styling

Never put colors/roughness in the spec. Style lives in config, merged in this order (later wins):

1. `config/style.default.json` in the skill (based on `example.excalidraw`)
2. `excalidraw-style.json` in the directory you run the command from
3. `--style <file>`

Only the keys you set are overridden. Main knobs: `shape.roughness` (0 architect / 1 artist / 2 cartoonist), `shape.strokeWidth`, `shape.fillStyle`, `shape.rounded`, `text.fontFamily`, `text.fontSize`, `edge.routing` (`straight`/`curved`), `canvas.transparent`, `canvas.scale` (PNG resolution), `canvas.darkMode` (inverts all colors — keep `backgroundColor` light), `palette`. See `examples/style.cartoon.json`.

If the user wants a different look, edit or create a style file — do not hand-edit the generated `.excalidraw`.

## Limits

- Not for charts, UML sequence diagrams or very dense graphs (>20 nodes): split them into several diagrams.
- Edges are straight/curved lines, not routed around nodes. If an arrow crosses a node, reorder nodes in the spec or set `x`/`y` manually.
- Sizing of boxes is estimated from label length; very long labels should be wrapped with `\n`.
