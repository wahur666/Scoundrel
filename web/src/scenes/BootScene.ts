import Phaser from "phaser";
import { CARD_BACK, FULL_DECK } from "../game/cards";
import { COLORS, HEIGHT, WIDTH } from "../ui/theme";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  preload(): void {
    // Card art is the last 80% of the loading bar (script and fonts are the first 20%).
    this.load.on(Phaser.Loader.Events.PROGRESS, (p: number) => window.splash?.progress(0.2 + 0.75 * p));
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () =>
      window.splash?.error("Some of the card art didn't load. Check your connection and reload."),
    );
    this.load.setPath("assets/");
    this.load.image(CARD_BACK, `cards/${CARD_BACK}.png`);
    for (const card of FULL_DECK) this.load.image(card.key, `cards/${card.key}.png`);
    this.load.image("heart", "heart.png");
  }

  create(): void {
    // Keep the pixel art crisp when scaled up.
    for (const key of [CARD_BACK, "heart", ...FULL_DECK.map((c) => c.key)]) {
      this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    this.makeFelt();
    this.scene.start("level");
  }

  /** Card-table felt: radial gradient, a vignette and a little noise. */
  private makeFelt(): void {
    const tex = this.textures.createCanvas("felt", WIDTH, HEIGHT)!;
    const ctx = tex.getContext();
    const grad = ctx.createRadialGradient(WIDTH / 2, HEIGHT * 0.42, 80, WIDTH / 2, HEIGHT * 0.45, HEIGHT * 0.75);
    grad.addColorStop(0, COLORS.feltCenter);
    grad.addColorStop(1, COLORS.feltEdge);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.05)";
      ctx.fillRect(Math.random() * WIDTH, Math.random() * HEIGHT, 2, 2);
    }
    tex.refresh();
  }
}
