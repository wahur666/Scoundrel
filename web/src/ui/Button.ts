import Phaser from "phaser";
import { bake, css, roundRect } from "./bake";
import { COLORS, FONT, RES } from "./theme";

export interface ButtonOptions {
  width: number;
  height: number;
  fontSize: number;
  color: number;
  onClick: () => void;
}

/** Rounded pixel-style button with an optional second line. Origin is the centre. */
export class Button extends Phaser.GameObjects.Container {
  private readonly bg: Phaser.GameObjects.Image;
  private readonly label: Phaser.GameObjects.Text;
  private readonly sub: Phaser.GameObjects.Text;
  private enabled = true;
  private hovered = false;
  private pressed = false;

  constructor(scene: Phaser.Scene, x: number, y: number, text: string, private readonly opts: ButtonOptions) {
    super(scene, x, y);
    this.bg = scene.add
      .image(-opts.width / 2, -opts.height / 2, buttonTexture(scene, opts.width, opts.height, opts.color, "normal"))
      .setOrigin(0)
      .setScale(1 / RES);
    this.label = scene.add
      .text(0, 0, text, {
        fontFamily: FONT,
        resolution: RES,
        fontSize: `${opts.fontSize}px`,
        fontStyle: "bold",
        color: COLORS.text,
        align: "center",
      })
      .setOrigin(0.5)
      .setShadow(0, 3, "rgba(0,0,0,0.45)", 0);
    this.sub = scene.add
      .text(0, 0, "", { fontFamily: FONT, resolution: RES, fontSize: `${Math.round(opts.fontSize * 0.72)}px`, color: COLORS.text })
      .setOrigin(0.5)
      .setAlpha(0.9);
    this.add([this.bg, this.label, this.sub]);
    this.setSize(opts.width, opts.height);
    fitWidth(this.label, opts.width - 18);

    // Container hit tests are offset by its display origin (half its size), so the rect starts at 0,0.
    const hit = new Phaser.Geom.Rectangle(0, 0, opts.width, opts.height);
    this.setInteractive({ hitArea: hit, hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
    this.on("pointerover", () => ((this.hovered = true), this.draw()));
    this.on("pointerout", () => ((this.hovered = false), (this.pressed = false), this.draw()));
    this.on("pointerdown", () => {
      if (document.querySelector("dialog[open]")) return;
      this.pressed = true;
      this.draw();
    });
    this.on("pointerup", () => {
      const wasPressed = this.pressed;
      this.pressed = false;
      this.draw();
      // An open HTML dialog sits on top of the canvas; never act on a press meant for it.
      if (wasPressed && this.enabled && !document.querySelector("dialog[open]")) opts.onClick();
    });
    this.draw();
    scene.add.existing(this);
  }

  setLabel(text: string): this {
    this.label.setText(text);
    fitWidth(this.label, this.opts.width - 18);
    return this;
  }

  setSub(text: string): this {
    this.sub.setText(text);
    fitWidth(this.sub, this.opts.width - 14);
    this.draw();
    return this;
  }

  setEnabled(enabled: boolean): this {
    this.enabled = enabled;
    if (enabled) this.setInteractive();
    else this.disableInteractive();
    this.hovered = enabled && this.hovered;
    this.draw();
    return this;
  }

  private draw(): void {
    const { width: w, height: h, color } = this.opts;
    const press = this.pressed && this.enabled ? PRESS : 0;
    const look: Look = press ? "pressed" : this.hovered && this.enabled ? "hover" : "normal";
    this.bg.setTexture(buttonTexture(this.scene, w, h, color, look));

    const hasSub = this.sub.text.length > 0;
    this.label.setY(press + (hasSub ? -h * 0.17 : 0));
    this.sub.setY(press + h * 0.25).setVisible(hasSub);
    this.setAlpha(this.enabled ? 1 : 0.38);
  }
}

/** Shrink a text (never grow it) so it fits `max` units wide. Longer translations stay inside their box. */
export function fitWidth(text: Phaser.GameObjects.Text, max: number): void {
  text.setScale(1);
  if (text.width > max) text.setScale(max / text.width);
}

type Look = "normal" | "hover" | "pressed";
const PRESS = 3;
const EDGE = 5;

/** Button face for one size, colour and state, baked once and shared. Covers (0,0)-(w, h + EDGE). */
function buttonTexture(scene: Phaser.Scene, w: number, h: number, color: number, look: Look): string {
  return bake(scene, `btn-${w}x${h}-${color.toString(16)}-${look}`, w, h + EDGE, (ctx) => {
    const base = Phaser.Display.Color.IntegerToColor(color);
    const face = look === "hover" ? base.clone().lighten(10) : base;
    const press = look === "pressed" ? PRESS : 0;
    const r = 12;
    // Bottom edge gives a chunky "pressable" look.
    ctx.fillStyle = css(base.clone().darken(25).color);
    roundRect(ctx, 0, EDGE, w, h, r);
    ctx.fill();
    ctx.fillStyle = css(face.color);
    roundRect(ctx, 0, press, w, h, r);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    roundRect(ctx, 4, press + 3, w - 8, h * 0.4, { tl: r - 3, tr: r - 3, bl: 4, br: 4 });
    ctx.fill();
  });
}
