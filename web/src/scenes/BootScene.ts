import Phaser from "phaser";
import { CARD_BACK, FULL_DECK } from "../game/cards";
import { COLORS, LANDSCAPE, PORTRAIT } from "../ui/theme";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  preload(): void {
    // Card art is the last 80% of the loading bar (script and fonts are the first 20%).
    this.load.on(Phaser.Loader.Events.PROGRESS, (p: number) => window.splash?.progress(0.2 + 0.75 * p));
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () =>
      window.splash?.error("art"),
    );
    this.load.setPath("assets/");
    this.load.image(CARD_BACK, `cards/${CARD_BACK}.png`);
    for (const card of FULL_DECK) this.load.image(card.key, `cards/${card.key}.png`);
    this.load.image("heart", "heart.png");
    this.load.image("title", "scoundrel.png");
  }

  create(): void {
    // Keep the pixel art crisp when scaled up.
    for (const key of [CARD_BACK, "heart", ...FULL_DECK.map((c) => c.key)]) {
      this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    this.makeFelt("felt", PORTRAIT.width, PORTRAIT.height);
    this.makeFelt("felt-landscape", LANDSCAPE.width, LANDSCAPE.height);
    this.scene.start("menu");
  }

  /** Card-table felt (one per orientation): radial gradient, a vignette and a little noise. */
  private makeFelt(key: string, w: number, h: number): void {
    const tex = this.textures.createCanvas(key, w, h)!;
    const ctx = tex.getContext();
    const r = Math.max(w, h);
    const grad = ctx.createRadialGradient(w / 2, h * 0.42, 80, w / 2, h * 0.45, r * 0.75);
    grad.addColorStop(0, COLORS.feltCenter);
    grad.addColorStop(1, COLORS.feltEdge);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 102; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.05)";
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    tex.refresh();
  }
}
