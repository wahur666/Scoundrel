import Phaser from "phaser";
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
  private readonly bg: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly sub: Phaser.GameObjects.Text;
  private enabled = true;
  private hovered = false;
  private pressed = false;

  constructor(scene: Phaser.Scene, x: number, y: number, text: string, private readonly opts: ButtonOptions) {
    super(scene, x, y);
    this.bg = scene.add.graphics();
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

    // Container hit tests are offset by its display origin (half its size), so the rect starts at 0,0.
    const hit = new Phaser.Geom.Rectangle(0, 0, opts.width, opts.height);
    this.setInteractive({ hitArea: hit, hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
    this.on("pointerover", () => ((this.hovered = true), this.draw()));
    this.on("pointerout", () => ((this.hovered = false), (this.pressed = false), this.draw()));
    this.on("pointerdown", () => ((this.pressed = true), this.draw()));
    this.on("pointerup", () => {
      const wasPressed = this.pressed;
      this.pressed = false;
      this.draw();
      if (wasPressed && this.enabled) opts.onClick();
    });
    this.draw();
    scene.add.existing(this);
  }

  setLabel(text: string): this {
    this.label.setText(text);
    return this;
  }

  setSub(text: string): this {
    this.sub.setText(text);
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
    const press = this.pressed && this.enabled ? 3 : 0;
    const base = Phaser.Display.Color.IntegerToColor(color);
    const face = this.hovered && this.enabled ? base.clone().lighten(10) : base;
    const r = 12;

    this.bg.clear();
    // Bottom edge gives a chunky "pressable" look.
    this.bg.fillStyle(base.clone().darken(25).color, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, r);
    this.bg.fillStyle(face.color, 1);
    this.bg.fillRoundedRect(-w / 2, -h / 2 + press, w, h, r);
    this.bg.fillStyle(0xffffff, 0.12);
    this.bg.fillRoundedRect(-w / 2 + 4, -h / 2 + press + 3, w - 8, h * 0.4, { tl: r - 3, tr: r - 3, bl: 4, br: 4 });

    const hasSub = this.sub.text.length > 0;
    this.label.setY(press + (hasSub ? -h * 0.17 : 0));
    this.sub.setY(press + h * 0.25).setVisible(hasSub);
    this.setAlpha(this.enabled ? 1 : 0.38);
  }
}
