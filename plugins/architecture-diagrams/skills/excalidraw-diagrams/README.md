# excalidraw-diagrams skill

Generate [Excalidraw](https://excalidraw.com) diagrams from a compact JSON spec. For each diagram the skill produces:

- `<name>.excalidraw` — the editable source (open it at excalidraw.com or in the VS Code extension)
- `<name>.png` — a rendered image (headless Chromium via Playwright) for inline use in markdown
- optionally `<name>.svg` (`--svg`)

Styling (colors, sloppiness, fonts, …) is controlled by a [config file](#style-configuration), so all diagrams in a repo/talk look alike.

![Example](examples/architecture.png)

> The example above is generated from [`examples/architecture.spec.json`](examples/architecture.spec.json).

## How it works

```mermaid
flowchart LR
    spec["diagram spec<br/>(.spec.json)"] --> layout["layout +<br/>style config"]
    layout --> skeleton["Excalidraw<br/>skeleton"]
    skeleton --> browser["Playwright<br/>headless Chromium<br/>+ bundled Excalidraw"]
    browser --> src[".excalidraw"]
    browser --> png[".png"]
```

Layout and styling run in Node/TypeScript (unit tested). Excalidraw itself runs in a local, offline browser page (bundled with esbuild, fonts included), so output is reproducible and needs no network after setup.

## Install

Requirements: Node.js 20+ and [pnpm](https://pnpm.io).

```bash
cd .claude/skills/excalidraw-diagrams
pnpm bootstrap      # = pnpm install + build the renderer bundle + download Chromium (~100 MB)
pnpm test       # optional: unit tests
```

### Use with Claude Code

The skill lives in `.claude/skills/excalidraw-diagrams/`, which Claude Code discovers automatically in this repo. Ask for a diagram ("draw the architecture of … as an Excalidraw diagram and add it to the talk") or invoke `/excalidraw-diagrams`.

### Use with GitHub Copilot

Copilot reads the same `SKILL.md` format from `.github/skills/`. This repo contains a symlink `.github/skills/excalidraw-diagrams -> ../../.claude/skills/excalidraw-diagrams`, so there is one copy to maintain. (On Windows, enable symlinks in git or copy the folder instead.)

### Share with others / use in another repo

Copy the folder `excalidraw-diagrams/` (without `node_modules/` and `dist/`) to `.claude/skills/` (and/or `.github/skills/`) of the other repo, or to `~/.claude/skills/` for personal use in all projects. Then run `pnpm bootstrap` in it.

## Use from the command line

Run from anywhere; relative paths are resolved against your current directory.

```bash
# from the repo root
pnpm --dir .claude/skills/excalidraw-diagrams diagram talks/my-talk/diagrams/flow.spec.json

# options
#   --style <file>   extra style config (merged over the defaults)
#   --out <dir>      output directory (default: next to the input)
#   --svg            also write an SVG
#   --no-png         only write the .excalidraw
pnpm --dir .claude/skills/excalidraw-diagrams diagram my.spec.json --style my-style.json --out docs/img
```

Pass a `.excalidraw` file instead of a spec to just render it to PNG (e.g. a hand-drawn diagram).

Then reference the result in markdown: `![Flow of the talk generator](flow.png)`.

## Spec format

```json
{
  "title": "Optional title",
  "direction": "LR",
  "groups": [{ "id": "ai", "label": "AI assistant" }],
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

| Element | Field | Values |
|---|---|---|
| diagram | `direction` | `LR` (left→right), `TB` (top→bottom); default from style |
| node | `shape` | `rectangle` (default), `ellipse`, `diamond`, `text` |
| node / group | `style` | palette name (see style config) or hex color |
| node | `group` | id of a group; drawn as a box around its members |
| node | `x`, `y`, `width`, `height` | optional manual override of the auto-layout |
| edge | `line` | `solid`, `dashed`, `dotted` |
| edge | `arrow` | `end` (default), `start`, `both`, `none` |
| edge | `label`, `color` | optional |

## Style configuration

The default is [`config/style.default.json`](config/style.default.json), derived from `example.excalidraw` (hand-drawn "artist" lines, Excalifont 20px, `#1e1e1e` ink, Excalidraw's pastel fills).

Style files are merged in this order (later wins, deep merge, so you only specify what you change):

1. `config/style.default.json`
2. `excalidraw-style.json` in the directory you run the command from — **put this in your project root** to restyle all diagrams of that project
3. `--style <file>`

| Section | Key settings |
|---|---|
| `canvas` | `backgroundColor`, `transparent`, `darkMode` (inverts all colors, keep the background light), `padding`, `scale` (PNG resolution multiplier) |
| `shape` | `strokeColor`, `strokeWidth`, `strokeStyle`, `fillStyle` (`solid`/`hachure`/`cross-hatch`/`zigzag`), `roughness` (**sloppiness**: `0` architect, `1` artist, `2` cartoonist), `opacity`, `rounded` |
| `text` | `color`, `fontFamily` (`Excalifont`, `Virgil`, `Helvetica`, `Cascadia`, `Nunito`, `Lilita One`, `Comic Shanns`, `Liberation Sans`), `fontSize`, `titleFontSize` |
| `edge` | `strokeColor`, `strokeWidth`, `roughness`, `routing` (`straight`/`curved`), `arrowhead` (`arrow`/`triangle`/`bar`/`dot`) |
| `group` | border color/style/width, `fill`, `padding` |
| `layout` | `direction`, node sizes, `gapX`, `gapY` |
| `palette` | named colors: `{ "fill": "#hex", "stroke": "#hex", "textColor": "#hex" }`; add your own names |

Example override (`excalidraw-style.json`):

```json
{
  "shape": { "roughness": 0, "rounded": false },
  "text": { "fontFamily": "Nunito" },
  "palette": { "brand": { "fill": "#0078d4", "textColor": "#ffffff" } }
}
```

See also [`examples/style.cartoon.json`](examples/style.cartoon.json).

## Layout of this folder

| Path | Purpose |
|---|---|
| `SKILL.md` | Instructions for the AI agent (Claude / Copilot) |
| `config/style.default.json` | Default style |
| `src/` | CLI, style loading, layout, skeleton generation, Playwright rendering |
| `renderer/` | Browser-side bridge around `@excalidraw/excalidraw` |
| `tests/` | Unit tests (`pnpm test`) |
| `examples/` | Example spec, style override and generated output |
| `dist/` | Generated by `pnpm build:renderer` (git-ignored) |

## Dependencies and security

`@excalidraw/excalidraw`, `react`/`react-dom` (browser bundle), `playwright` (rendering), `esbuild` (bundling), `tsx` and `typescript` (dev). Run `pnpm audit` after updates. Patched versions of vulnerable transitive dependencies are pinned in `pnpm-workspace.yaml` (`overrides`). One advisory remains (`braces` via Excalidraw's build-time `sass`, no upstream fix); it is not part of the browser bundle and the tool only processes local files.

## Troubleshooting

- *"Renderer not built"* → run `pnpm build:renderer`.
- *Playwright says the browser is missing* → `pnpm exec playwright install chromium`.
- *Arrow crosses a node* → reorder nodes in the spec or set `x`/`y` on a node.
- *Text looks cut off in a box* → set a larger `width`/`height` on the node or wrap the label with `\n`.
