#!/usr/bin/env -S pnpm exec tsx
/**
 * Usage:
 *   pnpm diagram <spec.json | drawing.excalidraw> [--out <dir>] [--style <file>] [--svg] [--no-png]
 *
 * A spec (.json) is expanded into <name>.excalidraw (source) and rendered to <name>.png.
 * An existing .excalidraw file is only rendered.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { layoutDiagram } from "./layout.ts";
import { renderDiagram, type RenderInput } from "./render.ts";
import { buildSkeleton } from "./skeleton.ts";
import { validateSpec } from "./spec.ts";
import { callerCwd, loadStyle } from "./style.ts";
import type { DiagramSpec } from "./types.ts";

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: "string", short: "o" },
      style: { type: "string", short: "s" },
      svg: { type: "boolean", default: false },
      "no-png": { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help || positionals.length === 0) {
    console.log("Usage: pnpm diagram <spec.json | drawing.excalidraw> [...more] [--out <dir>] [--style <file>] [--svg] [--no-png]");
    process.exit(values.help ? 0 : 1);
  }

  const cwd = callerCwd();
  const style = loadStyle(values.style, cwd);
  for (const inputPath of positionals) {
    const absolute = resolve(cwd, inputPath);
    // "foo.spec.json" -> "foo", so the source/image names stay clean.
    const name = basename(absolute, extname(absolute)).replace(/\.spec$/, "");
    const outDir = values.out ? resolve(cwd, values.out) : dirname(absolute);
    mkdirSync(outDir, { recursive: true });

    const raw = JSON.parse(readFileSync(absolute, "utf8"));
    const isExcalidrawFile = raw.type === "excalidraw";
    let input: RenderInput;
    if (isExcalidrawFile) {
      input = { scene: raw };
    } else {
      const spec = raw as DiagramSpec;
      validateSpec(spec);
      input = { skeleton: buildSkeleton(spec, layoutDiagram(spec, style), style) };
    }

    const result = await renderDiagram(input, style, { png: !values["no-png"], svg: values.svg });

    if (!isExcalidrawFile) {
      const file = {
        type: "excalidraw",
        version: 2,
        source: "excalidraw-diagrams-skill",
        elements: result.scene.elements,
        appState: { gridSize: null, viewBackgroundColor: style.canvas.backgroundColor },
        files: result.scene.files,
      };
      writeFileSync(join(outDir, `${name}.excalidraw`), JSON.stringify(file, null, 2));
      console.log(`wrote ${relative(cwd, join(outDir, `${name}.excalidraw`))}`);
    }
    if (result.png) {
      writeFileSync(join(outDir, `${name}.png`), result.png);
      console.log(`wrote ${relative(cwd, join(outDir, `${name}.png`))}`);
      console.log(`markdown: ![${name}](${name}.png)`);
    }
    if (result.svg) {
      writeFileSync(join(outDir, `${name}.svg`), result.svg);
      console.log(`wrote ${relative(cwd, join(outDir, `${name}.svg`))}`);
    }
  }
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
