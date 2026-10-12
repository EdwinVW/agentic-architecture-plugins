import { convertToExcalidrawElements, exportToBlob, exportToSvg } from "@excalidraw/excalidraw";

/** Options controlling the export, taken from the style config's `canvas` section. */
export interface ExportOptions {
  backgroundColor: string;
  transparent: boolean;
  darkMode: boolean;
  padding: number;
  scale: number;
}

type Scene = { elements: any[]; appState?: Record<string, unknown>; files?: Record<string, unknown> };

const bridge = {
  /** Expand the compact skeleton into complete Excalidraw elements (ids, bindings, text sizing). */
  convert(skeleton: any[]): any[] {
    return convertToExcalidrawElements(skeleton, { regenerateIds: false });
  },

  /** Make sure the fonts used by the scene are available before rasterizing. */
  async loadFonts(elements: any[]): Promise<void> {
    const texts = elements.filter((e) => e.type === "text");
    await Promise.all(
      texts.map((t) => (document.fonts as any).load(`${t.fontSize}px ${fontCssName(t.fontFamily)}`, t.text)),
    );
    await document.fonts.ready;
  },

  async exportPng(scene: Scene, options: ExportOptions): Promise<string> {
    await bridge.loadFonts(scene.elements);
    const blob = await exportToBlob({
      elements: scene.elements,
      files: (scene.files ?? {}) as any,
      mimeType: "image/png",
      exportPadding: options.padding,
      appState: appStateFor(scene, options),
      getDimensions: (width: number, height: number) => ({ width: width * options.scale, height: height * options.scale, scale: options.scale }),
    });
    return await blobToBase64(blob);
  },

  async exportSvg(scene: Scene, options: ExportOptions): Promise<string> {
    await bridge.loadFonts(scene.elements);
    const svg = await exportToSvg({
      elements: scene.elements,
      files: (scene.files ?? {}) as any,
      exportPadding: options.padding,
      appState: appStateFor(scene, options),
    });
    return svg.outerHTML;
  },
};

function appStateFor(scene: Scene, options: ExportOptions) {
  return {
    ...(scene.appState ?? {}),
    exportBackground: !options.transparent,
    viewBackgroundColor: options.backgroundColor,
    exportWithDarkMode: options.darkMode,
  } as any;
}

/** CSS family names Excalidraw registers its bundled fonts under. */
function fontCssName(id: number): string {
  return (
    { 1: "Virgil", 2: "Helvetica", 3: "Cascadia", 5: "Excalifont", 6: "Nunito", 7: "Lilita One", 8: "Comic Shanns", 9: "Liberation Sans" } as Record<number, string>
  )[id] ?? "Excalifont";
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(",")[1]!);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

(window as any).excalidrawBridge = bridge;
(window as any).excalidrawBridgeReady = true;
