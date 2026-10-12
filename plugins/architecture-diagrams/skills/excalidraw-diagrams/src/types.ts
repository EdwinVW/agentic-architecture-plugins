/** Public input format (the "diagram spec") and the style configuration. */

export type Shape = "rectangle" | "ellipse" | "diamond" | "text";
export type Direction = "LR" | "TB";
export type LineStyle = "solid" | "dashed" | "dotted";

export interface NodeSpec {
  id: string;
  label: string;
  shape?: Shape;
  /** Palette name (e.g. "blue") or a hex color used as fill. */
  style?: string;
  group?: string;
  /** Optional manual position/size; unset values are auto-laid-out. */
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

export interface EdgeSpec {
  from: string;
  to: string;
  label?: string;
  line?: LineStyle;
  /** "end" (default), "both", "start" or "none". */
  arrow?: "end" | "both" | "start" | "none";
  color?: string;
}

export interface GroupSpec {
  id: string;
  label?: string;
  /** Palette name or hex color for the group's fill. Default: transparent. */
  style?: string;
}

export interface DiagramSpec {
  title?: string;
  direction?: Direction;
  nodes: NodeSpec[];
  edges?: EdgeSpec[];
  groups?: GroupSpec[];
}

export interface PaletteEntry {
  fill: string;
  stroke?: string;
  textColor?: string;
}

export interface StyleConfig {
  canvas: {
    backgroundColor: string;
    transparent: boolean;
    darkMode: boolean;
    padding: number;
    scale: number;
  };
  shape: {
    strokeColor: string;
    strokeWidth: number;
    strokeStyle: LineStyle;
    fillStyle: "solid" | "hachure" | "cross-hatch" | "zigzag";
    /** 0 = architect, 1 = artist, 2 = cartoonist (Excalidraw's "sloppiness"). */
    roughness: 0 | 1 | 2;
    opacity: number;
    rounded: boolean;
  };
  text: {
    color: string;
    fontFamily: FontName;
    fontSize: number;
    titleFontSize: number;
  };
  edge: {
    strokeColor: string;
    strokeWidth: number;
    roughness: 0 | 1 | 2;
    routing: "straight" | "curved";
    arrowhead: "arrow" | "triangle" | "bar" | "dot";
  };
  group: {
    strokeColor: string;
    strokeStyle: LineStyle;
    strokeWidth: number;
    fill: string;
    padding: number;
  };
  layout: {
    direction: Direction;
    nodeMinWidth: number;
    nodeHeight: number;
    nodePaddingX: number;
    gapX: number;
    gapY: number;
  };
  palette: Record<string, PaletteEntry>;
}

/** Excalidraw's numeric font ids, by friendly name. */
export const FONT_IDS = {
  Virgil: 1,
  Helvetica: 2,
  Cascadia: 3,
  Excalifont: 5,
  Nunito: 6,
  "Lilita One": 7,
  "Comic Shanns": 8,
  "Liberation Sans": 9,
} as const;
export type FontName = keyof typeof FONT_IDS;

export type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };
