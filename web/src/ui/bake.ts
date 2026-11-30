import Phaser from "phaser";
import { RES } from "./theme";

/**
 * Shapes drawn once into a cached texture. Phaser Graphics re-tessellate every frame, which was
 * ~90% of the frame time; an Image with a baked texture costs next to nothing.
 * Textures are drawn at RES so they map 1:1 to canvas pixels; show them with setScale(1 / RES).
 */
export function bake(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): string {
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, Math.ceil(w * RES), Math.ceil(h * RES))!;
  const ctx = tex.getContext();
  ctx.scale(RES, RES);
  draw(ctx);
  tex.refresh();
  return key;
}

export type Radii = number | { tl: number; tr: number; bl: number; br: number };

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: Radii): void {
  const { tl, tr, bl, br } = typeof r === "number" ? { tl: r, tr: r, bl: r, br: r } : r;
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.arcTo(x + w, y, x + w, y + tr, tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.arcTo(x + w, y + h, x + w - br, y + h, br);
  ctx.lineTo(x + bl, y + h);
  ctx.arcTo(x, y + h, x, y + h - bl, bl);
  ctx.lineTo(x, y + tl);
  ctx.arcTo(x, y, x + tl, y, tl);
  ctx.closePath();
}

export function css(color: number, alpha = 1): string {
  const c = Phaser.Display.Color.IntegerToColor(color);
  return `rgba(${c.red},${c.green},${c.blue},${alpha})`;
}
