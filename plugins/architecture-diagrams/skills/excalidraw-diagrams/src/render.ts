import { createServer, type Server } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import type { Skeleton } from "./skeleton.ts";
import type { StyleConfig } from "./types.ts";

const distDir = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");

const MIME: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".css": "text/css",
};

/** Tiny static server for dist/. Excalidraw fetches its fonts over http, which file:// cannot do (CORS). */
function serveDist(): Promise<{ server: Server; url: string }> {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const path = normalize(decodeURIComponent((req.url ?? "/").split("?")[0]!)).replace(/^(\.\.[/\\])+/, "");
      const file = join(distDir, path === "/" ? "index.html" : path);
      if (!file.startsWith(distDir) || !existsSync(file)) {
        res.writeHead(404).end();
        return;
      }
      res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
    });
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      resolve({ server, url: `http://127.0.0.1:${port}/` });
    });
  });
}

export interface RenderInput {
  /** Compact skeleton (from a spec) that still needs converting. */
  skeleton?: Skeleton[];
  /** A complete Excalidraw scene (from a .excalidraw file). */
  scene?: { elements: unknown[]; appState?: Record<string, unknown>; files?: Record<string, unknown> };
}

export interface RenderResult {
  scene: { elements: unknown[]; appState: Record<string, unknown>; files: Record<string, unknown> };
  png?: Buffer;
  svg?: string;
}

export async function renderDiagram(
  input: RenderInput,
  style: StyleConfig,
  formats: { png: boolean; svg: boolean },
): Promise<RenderResult> {
  if (!existsSync(join(distDir, "renderer.js"))) {
    throw new Error("Renderer not built. Run 'pnpm bootstrap' (or 'pnpm build:renderer') in the skill folder first.");
  }
  const { server, url } = await serveDist();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto(url);
    await page.waitForFunction(() => (window as any).excalidrawBridgeReady === true, undefined, { timeout: 30_000 });

    const options = style.canvas;
    const result = await page.evaluate(
      async ({ input, options, formats }) => {
        const bridge = (window as any).excalidrawBridge;
        const elements = input.skeleton ? bridge.convert(input.skeleton) : input.scene!.elements;
        const scene = {
          elements,
          appState: input.scene?.appState ?? {},
          files: input.scene?.files ?? {},
        };
        return {
          scene,
          png: formats.png ? await bridge.exportPng(scene, options) : undefined,
          svg: formats.svg ? await bridge.exportSvg(scene, options) : undefined,
        };
      },
      { input, options, formats },
    );
    if (pageErrors.length) console.warn(`Browser reported errors:\n${pageErrors.join("\n")}`);
    return {
      scene: result.scene as RenderResult["scene"],
      png: result.png ? Buffer.from(result.png, "base64") : undefined,
      svg: result.svg,
    };
  } finally {
    await browser.close();
    server.close();
  }
}
