import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FONT_IDS, type DeepPartial, type PaletteEntry, type StyleConfig } from "./types.ts";

const skillRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_STYLE_PATH = join(skillRoot, "config", "style.default.json");

/** File name a project can drop in its own root to override the defaults. */
export const PROJECT_STYLE_FILE = "excalidraw-style.json";

/** pnpm runs scripts inside the skill folder; INIT_CWD is where the user actually invoked it. */
export function callerCwd(): string {
  return process.env.INIT_CWD ?? process.cwd();
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Deep-merge `override` into `base` (objects merge, everything else replaces). Keys starting with `$` are comments and are dropped. */
export function mergeStyle<T extends object>(base: T, override: DeepPartial<T> | undefined): T {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(base)) {
    if (!key.startsWith("$")) result[key] = value;
  }
  for (const [key, value] of Object.entries(override ?? {})) {
    if (key.startsWith("$")) continue;
    const current = result[key];
    result[key] =
      isPlainObject(current) && isPlainObject(value) ? mergeStyle(current, value) : value;
  }
  return result as T;
}

/** Recursively drop `$comment`-style keys so they never end up as palette entries etc. */
function stripComments(value: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (!key.startsWith("$")) result[key] = isPlainObject(child) ? stripComments(child) : child;
  }
  return result;
}

function readJson(path: string): Record<string, unknown> {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`Cannot read style file '${path}': ${(error as Error).message}`);
  }
}

/**
 * Resolution order (later wins): skill default -> `excalidraw-style.json` in the
 * working directory -> explicit `--style` file.
 */
export function loadStyle(explicitPath?: string, cwd = callerCwd()): StyleConfig {
  let style = stripComments(readJson(DEFAULT_STYLE_PATH)) as unknown as StyleConfig;
  const projectPath = resolve(cwd, PROJECT_STYLE_FILE);
  if (existsSync(projectPath)) style = mergeStyle(style, stripComments(readJson(projectPath)) as DeepPartial<StyleConfig>);
  if (explicitPath) style = mergeStyle(style, stripComments(readJson(resolve(cwd, explicitPath))) as DeepPartial<StyleConfig>);
  validateStyle(style);
  return style;
}

export function validateStyle(style: StyleConfig): void {
  if (!(style.text.fontFamily in FONT_IDS)) {
    throw new Error(
      `style.text.fontFamily '${style.text.fontFamily}' is unknown. Use one of: ${Object.keys(FONT_IDS).join(", ")}`,
    );
  }
  if (![0, 1, 2].includes(style.shape.roughness) || ![0, 1, 2].includes(style.edge.roughness)) {
    throw new Error("roughness must be 0 (architect), 1 (artist) or 2 (cartoonist)");
  }
  if (!["LR", "TB"].includes(style.layout.direction)) throw new Error("layout.direction must be 'LR' or 'TB'");
}

/** Resolve a palette name or a hex/css color to a palette entry. */
export function resolveColor(style: StyleConfig, nameOrColor: string | undefined): PaletteEntry {
  if (!nameOrColor) return style.palette.default ?? { fill: "#ffffff" };
  const named = style.palette[nameOrColor];
  if (named) return named;
  if (/^#[0-9a-f]{3,8}$/i.test(nameOrColor) || nameOrColor === "transparent") return { fill: nameOrColor };
  throw new Error(
    `Unknown color/style '${nameOrColor}'. Use a palette name (${Object.keys(style.palette)
      .join(", ")}) or a hex color.`,
  );
}
