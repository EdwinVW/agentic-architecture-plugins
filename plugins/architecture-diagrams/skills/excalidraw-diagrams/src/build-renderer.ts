/**
 * Bundles renderer/entry.ts (+ Excalidraw) into dist/ together with the fonts
 * Excalidraw needs. Run once after install: `pnpm build:renderer`.
 */
import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

await build({
  entryPoints: [join(root, "renderer", "entry.ts")],
  outfile: join(dist, "renderer.js"),
  bundle: true,
  format: "esm",
  platform: "browser",
  minify: true,
  loader: { ".woff2": "file" },
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.IS_PREACT": '"false"',
  },
  logLevel: "info",
});

copyFileSync(join(root, "renderer", "index.html"), join(dist, "index.html"));

// Excalidraw loads its fonts lazily from `${EXCALIDRAW_ASSET_PATH}fonts/...`.
const require = createRequire(import.meta.url);
const excalidrawDist = dirname(require.resolve("@excalidraw/excalidraw"));
cpSync(join(excalidrawDist, "fonts"), join(dist, "fonts"), { recursive: true });
console.log("Renderer built in", dist);
