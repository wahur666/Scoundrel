import Phaser from "phaser";
import { Button, fitWidth } from "../ui/Button";
import { lang, onLangChange, setLang, t } from "../i18n";
import { bake } from "../ui/bake";
import { loadOptions, openOptions, saveOptions } from "../ui/options";
import { OfflineState, install, installState, offlineState } from "../ui/pwa";
import { BUTTON_COLORS, COLORS, FONT, LAYOUT, PORTRAIT, RES } from "../ui/theme";
import { openTutorial, tutorialSeen } from "../ui/tutorial";
import type { LevelScene } from "./LevelScene";

const BUTTON_W = 380;
const BUTTON_H = 86;
const GAP = 18;

/** Title screen: continue or start a game, How to Play, Options, install, and connection status. */
export class MenuScene extends Phaser.Scene {
  private continueButton!: Button;
  private newGameButton!: Button;
  private tutorialButton!: Button;
  private optionsButton!: Button;
  private installButton!: Button;
  private langButton!: Button;
  private statusDot!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private statusTimer?: Phaser.Time.TimerEvent;
  private felt!: Phaser.GameObjects.Image;
  private backdrop!: Phaser.GameObjects.Rectangle;
  private art!: Phaser.GameObjects.Image;
  private fade!: Phaser.GameObjects.Image;
  private versionText!: Phaser.GameObjects.Text;
  /** Centre line of the buttons and the status line (moves to the right half when sideways). */
  private columnX = 0;
  private statusY = 0;

  constructor() {
    super("menu");
  }

  create(): void {
    this.felt = this.add.image(0, 0, "felt").setOrigin(0);
    // Sideways, the art takes the left part of the screen on a dark ground that matches its edges.
    this.backdrop = this.add.rectangle(0, 0, 10, 10, 0x0a110e).setOrigin(0);
    // Title art; it carries the game's name at the top.
    this.art = this.add.image(0, 0, "title").setOrigin(0.5, 0);
    // Upright, darken the lower half so the buttons read on top of the art.
    this.fade = this.add.image(0, PORTRAIT.height * 0.45, fadeTexture(this)).setOrigin(0).setScale(1 / RES);

    const button = (label: string, color: number, onClick: () => void) =>
      new Button(this, 0, 0, label, { width: BUTTON_W, height: BUTTON_H, fontSize: 38, color, onClick });
    this.continueButton = button("", BUTTON_COLORS.deal, () => this.play(false));
    this.newGameButton = button("", BUTTON_COLORS.equip, () => this.play(true));
    this.tutorialButton = button("", BUTTON_COLORS.neutral, () => void this.tutorial());
    this.optionsButton = button("", BUTTON_COLORS.neutral, () => void this.options());
    this.installButton = button("", BUTTON_COLORS.run, () => void this.install());
    // Language switch, top right: shows the language it switches to.
    this.langButton = new Button(this, 0, 52, "", {
      width: 160,
      height: 60,
      fontSize: 28,
      color: BUTTON_COLORS.neutral,
      onClick: () => setLang(lang() === "hu" ? "en" : "hu"),
    });
    const offLang = onLangChange(() => this.layout());

    const small = { fontFamily: FONT, resolution: RES, fontSize: "24px", color: COLORS.textDim };
    this.statusDot = this.add.text(0, 0, "●", { ...small, fontSize: "26px" }).setOrigin(0, 0.5);
    this.statusText = this.add.text(0, 0, "", { ...small, color: COLORS.text }).setOrigin(0, 0.5);
    this.versionText = this.add.text(0, 0, `v${__APP_VERSION__}`, { ...small, fontSize: "22px" }).setOrigin(1, 1).setAlpha(0.6);

    const update = () => void this.updateStatus();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offLang();
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    });
    this.events.on(Phaser.Scenes.Events.WAKE, () => this.layout());
    this.events.on(Phaser.Scenes.Events.SLEEP, () => this.statusTimer?.remove());
    this.scale.on(Phaser.Scale.Events.RESIZE, () => this.layout());

    this.layout();
    window.splash?.done();
  }

  private level(): LevelScene | null {
    const m = this.scene.manager;
    return m.isActive("level") || m.isSleeping("level") ? (m.getScene("level") as LevelScene) : null;
  }

  /** Place the art and the column of buttons for the current orientation. */
  private arrange(): void {
    const L = LAYOUT;
    this.cameras.main.setSize(L.width * RES, L.height * RES).setZoom(RES).centerOn(L.width / 2, L.height / 2);
    this.felt.setTexture(L.landscape ? "felt-landscape" : "felt");
    this.backdrop.setSize(L.width, L.height).setVisible(L.landscape);
    this.fade.setVisible(!L.landscape);
    if (L.landscape) {
      // Art fills the height on the left; buttons get the right side.
      this.art.setScale(L.height / this.art.frame.height).setPosition(L.width * 0.27, 0);
      this.columnX = L.width * 0.72;
      this.statusY = L.height - 46;
    } else {
      this.art.setScale(Math.max(L.width / this.art.frame.width, L.height / this.art.frame.height)).setPosition(L.width / 2, 0);
      this.columnX = L.width / 2;
      this.statusY = L.height - 70;
    }
    this.statusDot.setY(this.statusY);
    this.statusText.setY(this.statusY);
    this.langButton.setX(L.width - 98);
    this.versionText.setPosition(L.width - 16, L.height - 14);
  }

  /** Show the buttons that apply right now, stacked above the status line. */
  private layout(): void {
    this.arrange();
    const level = this.level();
    const canContinue = level !== null && level.inProgress;
    this.continueButton.setVisible(canContinue).setLabel(t("menu.continue"));
    this.newGameButton.setLabel(t(canContinue ? "menu.newGame" : "menu.play"));
    this.tutorialButton.setLabel(t("menu.howTo")).setSub(tutorialSeen() ? "" : t("menu.howToNew"));
    this.optionsButton.setLabel(t("menu.options"));
    this.installButton.setLabel(t("menu.install"));
    this.langButton.setLabel(t("menu.lang"));
    this.installButton.setVisible(installState() === "available");

    const shown = [this.continueButton, this.newGameButton, this.tutorialButton, this.optionsButton, this.installButton].filter(
      (b) => b.visible,
    );
    const stack = shown.length * BUTTON_H + (shown.length - 1) * GAP;
    // Upright: stacked just above the status line. Sideways: centred in the right half.
    let y = LAYOUT.landscape ? (LAYOUT.height - 60) / 2 - stack / 2 + BUTTON_H / 2 : this.statusY - 70 - (shown.length - 1) * (BUTTON_H + GAP);
    for (const b of shown) {
      b.setPosition(this.columnX, y);
      y += BUTTON_H + GAP;
    }

    void this.updateStatus();
    // The service worker may still be saving files; keep the line current while the menu is open.
    this.statusTimer?.remove();
    this.statusTimer = this.time.addEvent({ delay: 2000, loop: true, callback: () => void this.updateStatus() });
  }

  private async updateStatus(): Promise<void> {
    const online = navigator.onLine;
    const saved: OfflineState = await offlineState().catch(() => ({ kind: "unsupported" }) as const);
    if (!this.statusText.active) return;
    const ready = saved.kind === "ready";
    let text: string;
    let color: string;
    if (online && ready) [text, color] = [t("status.readyOffline"), "#3fbf8f"];
    else if (online && saved.kind === "saving") [text, color] = [t("status.saving"), COLORS.gold];
    else if (online) [text, color] = [t("status.notSaved"), COLORS.gold];
    else if (ready) [text, color] = [t("status.offlineSaved"), "#3fbf8f"];
    else [text, color] = [t("status.offline"), COLORS.damage];
    this.statusText.setText(text);
    fitWidth(this.statusText, LAYOUT.landscape ? 640 : LAYOUT.width - 80);
    this.statusDot.setColor(color);
    const w = this.statusDot.width + 10 + this.statusText.displayWidth;
    this.statusDot.setX(this.columnX - w / 2);
    this.statusText.setX(this.columnX - w / 2 + this.statusDot.width + 10);
  }

  /** Go to the table: continue the game in progress, or start a new one. */
  private play(fresh: boolean): void {
    const level = this.level();
    if (level && fresh) level.newGameOnWake = true;
    this.scene.switch("level");
  }

  private async tutorial(): Promise<void> {
    await openTutorial();
    this.layout();
  }

  private async options(): Promise<void> {
    const seed = this.level()?.currentSeedLabel() ?? "-";
    const result = await openOptions(loadOptions(), seed);
    if (!result) return;
    saveOptions(result.options);
    if (result.restart) this.play(true);
    else this.layout();
  }

  private async install(): Promise<void> {
    await install().catch(() => false);
    this.layout();
  }
}

/** Transparent-to-dark vertical gradient for the lower part of the menu. */
function fadeTexture(scene: Phaser.Scene): string {
  const { width, height } = PORTRAIT;
  const h = height * 0.55;
  return bake(scene, "menu-fade", width, h, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(8,14,11,0)");
    g.addColorStop(0.35, "rgba(8,14,11,0.7)");
    g.addColorStop(1, "rgba(8,14,11,0.95)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, h);
  });
}
