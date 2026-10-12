import assert from "node:assert/strict";
import { test } from "node:test";
import { loadStyle, mergeStyle, resolveColor } from "../src/style.ts";

test("default style loads and drops $comment keys", () => {
  const style = loadStyle(undefined, "/nonexistent-dir");
  assert.equal(style.text.fontFamily, "Excalifont");
  assert.equal(style.shape.roughness, 1);
  assert.equal("$comment" in style.palette, false);
});

test("mergeStyle deep-merges and keeps unspecified keys", () => {
  const style = loadStyle(undefined, "/nonexistent-dir");
  const merged = mergeStyle(style, { shape: { roughness: 2 }, palette: { blue: { fill: "#000000" } } });
  assert.equal(merged.shape.roughness, 2);
  assert.equal(merged.shape.strokeWidth, style.shape.strokeWidth);
  assert.equal(merged.palette.blue!.fill, "#000000");
  assert.equal(merged.palette.green!.fill, style.palette.green!.fill);
});

test("resolveColor accepts palette names and hex, rejects unknown", () => {
  const style = loadStyle(undefined, "/nonexistent-dir");
  assert.equal(resolveColor(style, "blue").fill, "#a5d8ff");
  assert.equal(resolveColor(style, "#abc").fill, "#abc");
  assert.equal(resolveColor(style, undefined).fill, "#ffffff");
  assert.throws(() => resolveColor(style, "chartreuse"), /Unknown color/);
});

test("invalid font name is rejected", () => {
  assert.throws(() => mergeAndValidate({ text: { fontFamily: "Comic Sans" as never } }), /fontFamily/);
});

import { validateStyle } from "../src/style.ts";
function mergeAndValidate(override: object): void {
  validateStyle(mergeStyle(loadStyle(undefined, "/nonexistent-dir"), override));
}
