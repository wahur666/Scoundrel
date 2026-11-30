import Phaser from "phaser";
import { CARD_BACK, Card, MAX_SCORE } from "../game/cards";
import { CardActions, GameState, MAX_HEALTH } from "../game/gameState";
import { Button, fitWidth } from "../ui/Button";
import { onLangChange, t, tCount } from "../i18n";
import { ActionName, CardView, Spot } from "../ui/CardView";
import { Options, loadOptions, nextSeed, openOptions, saveOptions } from "../ui/options";
import { BUTTON_COLORS, COLORS, FONT, LAYOUT, PILE_SCALE, RES, ROOM_SCALE } from "../ui/theme";

type Point = { x: number; y: number };

const NO_ACTIONS: CardActions = { attack: false, heal: false, tank: false, equip: false };
const RANK: Record<number, string> = { 11: "J", 12: "Q", 13: "K", 14: "A" };
const rank = (v: number) => RANK[v] ?? String(v);

interface FlyOptions {
  fromScale: number;
  toScale: number;
  /** Texture to flip to halfway through the flight. */
  flipTo?: string;
  delay?: number;
  duration?: number;
}

/**
 * Port of Level.cs + level.tscn. GameState holds the rules; this scene draws it,
 * animates the cards between piles and locks input while animations run.
 */
export class LevelScene extends Phaser.Scene {
  private state!: GameState;
  private options: Options = loadOptions();
  private busy = false;

  private cards: CardView[] = [];
  /** Shadows / empty outlines under the deck, discard pile and weapon. */
  private deckSpot!: Spot;
  private discardSpot!: Spot;
  private weaponSpot!: Spot;
  private deckImages: Phaser.GameObjects.Image[] = [];
  private discardImage!: Phaser.GameObjects.Image;
  private weaponImage!: Phaser.GameObjects.Image;
  private slainImages: Phaser.GameObjects.Image[] = [];
  private deckCount!: Phaser.GameObjects.Text;
  private discardCount!: Phaser.GameObjects.Text;
  private deckLabel!: Phaser.GameObjects.Text;
  private discardLabel!: Phaser.GameObjects.Text;
  private runButton!: Button;
  private dealButton!: Button;
  private heart!: Phaser.GameObjects.Image;
  private healthText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private weaponInfo!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private seedText!: Phaser.GameObjects.Text;
  private healthLabel!: Phaser.GameObjects.Text;
  private weaponSlainLabel!: Phaser.GameObjects.Text;
  private menuButton!: Button;
  private optionsButton!: Button;
  private newGameButton!: Button;
  private overlay?: Phaser.GameObjects.Container;
  private felt!: Phaser.GameObjects.Image;
  private versionText!: Phaser.GameObjects.Text;
  /** Set by the menu: start a new game when this scene wakes up. */
  newGameOnWake = false;

  constructor() {
    super("level");
  }

  /** A game is under way (the menu offers Continue). */
  get inProgress(): boolean {
    return this.state?.status === "playing";
  }

  currentSeedLabel(): string {
    return this.seedLabel();
  }

  create(): void {
    this.state = new GameState(nextSeed(this.options), this.options.easy);
    if (import.meta.env.DEV) (window as unknown as { scoundrel: GameState }).scoundrel = this.state;
    // Positions are in layout units (720x1280 upright, 1440x810 sideways); the camera zooms by RES.
    this.felt = this.add.image(0, 0, "felt").setOrigin(0);
    this.deckSpot = new Spot(this, LAYOUT.deck.x, LAYOUT.deck.y, PILE_SCALE);
    this.discardSpot = new Spot(this, LAYOUT.discard.x, LAYOUT.discard.y, ROOM_SCALE);
    this.weaponSpot = new Spot(this, LAYOUT.weapon.x, LAYOUT.weapon.y, ROOM_SCALE);

    this.createDeck();
    this.createHud();
    this.createRoom();
    this.createWeaponArea();

    const bottom = { height: 76, fontSize: 32, color: BUTTON_COLORS.neutral };
    this.menuButton = new Button(this, LAYOUT.menu.x, LAYOUT.menu.y, "", {
      ...bottom,
      width: 220,
      onClick: () => this.toMenu(),
    });
    this.optionsButton = new Button(this, LAYOUT.options.x, LAYOUT.options.y, "", {
      ...bottom,
      width: 220,
      onClick: () => void this.showOptions(),
    });
    this.newGameButton = new Button(this, LAYOUT.newGame.x, LAYOUT.newGame.y, "", {
      ...bottom,
      width: 220,
      onClick: () => void this.newGame(),
    });
    const footer = { fontFamily: FONT, resolution: RES, fontSize: "22px", color: COLORS.textDim };
    this.seedText = this.add.text(0, 0, "", footer).setOrigin(0, 1).setAlpha(0.8);
    this.versionText = this.add.text(0, 0, `v${__APP_VERSION__}`, footer).setOrigin(1, 1).setAlpha(0.6);

    this.relabel();
    this.applyLayout();
    // Rotating the phone (or resizing the window past square) swaps LAYOUT and resizes the game.
    this.scale.on(Phaser.Scale.Events.RESIZE, () => this.applyLayout());
    onLangChange(() => {
      this.relabel();
      this.refresh();
      // Rebuild the game-over panel in the new language.
      if (this.overlay) {
        this.overlay.destroy();
        this.overlay = undefined;
        this.showGameOver();
      }
    });

    // Back from the menu: options may have changed, or a new game was asked for.
    this.events.on(Phaser.Scenes.Events.WAKE, () => {
      this.options = loadOptions();
      this.refresh();
      if (this.newGameOnWake) {
        this.newGameOnWake = false;
        void this.newGame();
      }
    });

    void this.withLock(() => this.animateDeal([0, 1, 2, 3]));
  }

  /** Leave the table for the menu; the game stays as it is for Continue. */
  private toMenu(): void {
    if (this.busy) return;
    this.scene.switch("menu");
  }

  // ---------------------------------------------------------------- layout

  private createDeck(): void {
    const { x, y } = LAYOUT.deck;
    for (let i = 2; i >= 0; i--) {
      this.deckImages.push(this.add.image(x - i * 3, y - i * 3, CARD_BACK).setScale(PILE_SCALE));
    }
    this.deckImages.reverse(); // [top, middle, bottom]
    const style = { fontFamily: FONT, resolution: RES, color: "#24324a", align: "center" };
    this.deckLabel = this.add.text(x, y - 22, "", { ...style, fontSize: "22px", fontStyle: "bold" }).setOrigin(0.5);
    this.deckCount = this.add.text(x, y + 14, "", { ...style, fontSize: "40px", fontStyle: "bold" }).setOrigin(0.5);

    const btn = { width: 180, height: 74, fontSize: 34 };
    this.runButton = new Button(this, LAYOUT.runButton.x, LAYOUT.runButton.y, "", {
      ...btn,
      color: BUTTON_COLORS.run,
      onClick: () => void this.run(),
    });
    this.dealButton = new Button(this, LAYOUT.dealButton.x, LAYOUT.dealButton.y, "", {
      ...btn,
      color: BUTTON_COLORS.deal,
      onClick: () => void this.deal(),
    });
  }

  private createHud(): void {
    const { x, y } = LAYOUT.heart;
    this.heart = this.add.image(x, y, "heart").setDisplaySize(300, 300);
    this.healthText = this.add
      .text(x, y - 10, "", { fontFamily: FONT, resolution: RES, fontSize: "56px", fontStyle: "bold", color: "#ffffff" })
      .setOrigin(0.5)
      .setShadow(0, 4, "rgba(80,0,0,0.6)", 0);
    this.healthLabel = this.add
      .text(x, y + 72, "", { fontFamily: FONT, resolution: RES, fontSize: "24px", color: COLORS.textDim })
      .setOrigin(0.5);

    this.scoreText = this.add
      .text(x, y + 112, "", { fontFamily: FONT, resolution: RES, fontSize: "28px", fontStyle: "bold", color: COLORS.gold })
      .setOrigin(0.5)
      .setShadow(0, 2, "rgba(0,0,0,0.5)", 0);

    this.hintText = this.add
      .text(LAYOUT.hint.x, LAYOUT.hint.y, "", { fontFamily: FONT, resolution: RES, fontSize: "30px", color: COLORS.text })
      .setOrigin(0.5)
      .setShadow(0, 2, "rgba(0,0,0,0.5)", 0);
  }

  private createRoom(): void {
    for (let i = 0; i < 4; i++) {
      this.cards.push(new CardView(this, LAYOUT.slotX(i), LAYOUT.roomY, (a) => void this.play(i, a)));
    }
  }

  private createWeaponArea(): void {
    const labelStyle = { fontFamily: FONT, resolution: RES, fontSize: "26px", fontStyle: "bold", color: COLORS.textDim };
    this.weaponSlainLabel = this.add.text(LAYOUT.weaponLabel.x, LAYOUT.weaponLabel.y, "", labelStyle).setOrigin(0, 0.5);
    this.weaponImage = this.add.image(LAYOUT.weapon.x, LAYOUT.weapon.y, CARD_BACK).setScale(ROOM_SCALE);
    this.weaponInfo = this.add
      .text(LAYOUT.weaponInfo.x, LAYOUT.weaponInfo.y, "", { fontFamily: FONT, resolution: RES, fontSize: "26px", color: COLORS.text })
      .setOrigin(0, 0.5);

    const { x, y } = LAYOUT.discard;
    this.discardImage = this.add.image(x, y, CARD_BACK).setScale(ROOM_SCALE);
    const style = { fontFamily: FONT, resolution: RES, color: "#24324a", align: "center" };
    this.discardLabel = this.add.text(x, y - 24, "", { ...style, fontSize: "24px", fontStyle: "bold" }).setOrigin(0.5);
    this.discardCount = this.add.text(x, y + 14, "", { ...style, fontSize: "44px", fontStyle: "bold" }).setOrigin(0.5);
  }

  private slainPos(index: number, count: number): Point {
    const spacing = Math.min(58, LAYOUT.slainSpan / Math.max(count, 1));
    return { x: LAYOUT.weapon.x + (index + 1) * spacing, y: LAYOUT.weapon.y + (index + 1) * 4 };
  }

  /** Move everything to the current LAYOUT (on create and whenever the orientation changes). */
  private applyLayout(): void {
    const L = LAYOUT;
    this.cameras.main.setSize(L.width * RES, L.height * RES).setZoom(RES).centerOn(L.width / 2, L.height / 2);
    this.felt.setTexture(L.landscape ? "felt-landscape" : "felt");

    const { deck } = L;
    this.deckImages.forEach((img, k) => img.setPosition(deck.x - k * 3, deck.y - k * 3));
    this.deckLabel.setPosition(deck.x, deck.y - 22);
    this.deckCount.setPosition(deck.x, deck.y + 14);
    this.runButton.setPosition(L.runButton.x, L.runButton.y);
    this.dealButton.setPosition(L.dealButton.x, L.dealButton.y);

    const { heart } = L;
    const k = L.heartSize / 300;
    this.heart.setPosition(heart.x, heart.y).setDisplaySize(L.heartSize, L.heartSize);
    this.healthText.setPosition(heart.x, heart.y - 10 * k);
    this.healthLabel.setPosition(heart.x, heart.y + 72 * k);
    this.scoreText.setPosition(heart.x, heart.y + 112 * k);
    this.hintText.setPosition(L.hint.x, L.hint.y);

    this.cards.forEach((c, i) => c.setPosition(L.slotX(i), L.roomY));
    this.weaponSlainLabel.setPosition(L.weaponLabel.x, L.weaponLabel.y);
    this.weaponImage.setPosition(L.weapon.x, L.weapon.y);
    this.weaponSpot.setPosition(L.weapon.x, L.weapon.y);
    this.weaponInfo.setPosition(L.weaponInfo.x, L.weaponInfo.y);
    this.discardImage.setPosition(L.discard.x, L.discard.y);
    this.discardSpot.setPosition(L.discard.x, L.discard.y);
    this.discardLabel.setPosition(L.discard.x, L.discard.y - 24);
    this.discardCount.setPosition(L.discard.x, L.discard.y + 14);

    this.menuButton.setPosition(L.menu.x, L.menu.y);
    this.optionsButton.setPosition(L.options.x, L.options.y);
    this.newGameButton.setPosition(L.newGame.x, L.newGame.y);
    this.seedText.setPosition(L.seed.x, L.seed.y);
    this.versionText.setPosition(L.version.x, L.version.y);

    if (this.state) this.refresh();
    if (this.overlay) {
      this.overlay.destroy();
      this.overlay = undefined;
      this.showGameOver();
    }
  }

  private slotPos(i: number): Point {
    return { x: LAYOUT.slotX(i), y: LAYOUT.roomY };
  }

  // ---------------------------------------------------------------- render

  /** Draw everything from GameState. Controls are only shown when no animation is running. */
  private refresh(): void {
    const { state } = this;
    const { board } = state;
    const controls = !this.busy;

    board.room.forEach((card, i) => {
      const actions = controls ? state.actionsFor(i) : NO_ACTIONS;
      this.cards[i].show(card, actions, (a) => state.preview(i, a));
    });
    this.runButton.setEnabled(controls && state.canRun);
    this.dealButton.setEnabled(controls && state.canDeal);

    // Table spots: deck, discard and weapon outlines/shadows.
    const deckEmpty = board.remaining === 0;
    // The deck's shadow sits under the bottom card of the 3-card stack, offset up-left.
    const deckOffset = deckEmpty ? 0 : 6;
    this.deckSpot.setPosition(LAYOUT.deck.x - deckOffset, LAYOUT.deck.y - deckOffset).show(deckEmpty ? "slot" : "shadow");
    this.deckImages.forEach((img, i) => img.setVisible(board.remaining > i * 12));
    this.deckLabel.setVisible(!deckEmpty);
    this.deckCount.setText(String(board.remaining)).setVisible(!deckEmpty);

    const discardEmpty = board.discarded === 0;
    this.discardSpot.show(discardEmpty ? "slot" : "shadow");
    this.discardImage.setVisible(!discardEmpty);
    this.discardLabel.setVisible(!discardEmpty);
    this.discardCount.setText(String(board.discarded)).setVisible(!discardEmpty);

    if (board.weapon) {
      this.weaponSpot.show("shadow");
      this.weaponImage.setTexture(board.weapon.key).setVisible(true);
    } else {
      this.weaponSpot.show("slot");
      this.weaponImage.setVisible(false);
    }
    this.renderSlain(board.slain);
    this.weaponInfo.setText(this.weaponText());
    fitWidth(this.weaponInfo, LAYOUT.landscape ? 600 : LAYOUT.width - 50);

    this.healthText.setText(String(state.health));
    this.scoreText.setText(t("table.score", { n: state.score }));
    this.seedText.setText(t("table.seed", { seed: this.seedLabel() }) + (state.easy ? `  ·  ${t("table.easyTag")}` : ""));
    this.hintText.setText(this.hint());
    fitWidth(this.hintText, LAYOUT.landscape ? 1000 : LAYOUT.width - 40);
  }

  private renderSlain(slain: Card[]): void {
    while (this.slainImages.length < slain.length) {
      this.slainImages.push(this.add.image(0, 0, CARD_BACK).setScale(ROOM_SCALE));
    }
    this.slainImages.forEach((img, k) => {
      const card = slain[k];
      img.setVisible(card !== undefined);
      if (!card) return;
      const p = this.slainPos(k, slain.length);
      img.setTexture(card.key).setPosition(p.x, p.y).setDepth(1 + k);
    });
  }

  private weaponText(): string {
    const { weapon, lastSlain } = this.state.board;
    if (!weapon) return t("table.noWeapon");
    const limit = lastSlain ? t("table.hitsUpTo", { rank: rank(lastSlain.value) }) : t("table.hitsAnything");
    return t("table.weapon", { power: weapon.value, limit });
  }

  /** The seed as the player typed it (e.g. a word), or the number for random deals. */
  private seedLabel(): string {
    const typed = this.options.seed;
    return typed && nextSeed(this.options) === this.state.seed ? typed : String(this.state.seed);
  }

  private hint(): string {
    const { state } = this;
    if (state.status !== "playing") return "";
    if (state.awaitingDeal) return t(this.options.autoDeal ? "hint.dealing" : "hint.deal");
    const n = state.cardsToFace;
    if (state.board.remaining === 0) return tCount("hint.lastRoom", n);
    if (state.canRun) return t("hint.faceOrRun");
    if (state.board.activeCount === 4) return t("hint.noRun");
    return tCount("hint.more", n);
  }

  /** Text that only changes with the language. */
  private relabel(): void {
    this.deckLabel.setText(t("table.dungeon"));
    fitWidth(this.deckLabel, 118);
    this.discardLabel.setText(t("table.discard"));
    fitWidth(this.discardLabel, 136);
    this.healthLabel.setText(t("table.health", { max: MAX_HEALTH }));
    this.weaponSlainLabel.setText(t("table.weaponSlain"));
    this.runButton.setLabel(t("btn.run"));
    this.dealButton.setLabel(t("btn.deal"));
    this.menuButton.setLabel(t("btn.menu"));
    this.optionsButton.setLabel(t("btn.options"));
    this.newGameButton.setLabel(t("btn.newGame"));
    this.cards.forEach((c) => c.relabel());
  }

  // ---------------------------------------------------------------- actions

  private async withLock(fn: () => Promise<void>): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.refresh();
    try {
      await fn();
    } finally {
      this.busy = false;
      this.refresh();
    }
  }

  private play(index: number, action: ActionName): Promise<void> {
    return this.withLock(async () => {
      const { state } = this;
      const { board } = state;
      const card = board.room[index]!;
      const oldWeapon = board.weapon;
      const oldSlain = [...board.slain];
      const hpBefore = state.health;

      state[action](index);

      // Keep the old weapon pile on screen until it has flown away.
      this.cards[index].show(null, NO_ACTIONS, () => 0);
      const from = this.slotPos(index);
      const discard = LAYOUT.discard;
      const toDiscard = { fromScale: ROOM_SCALE, toScale: ROOM_SCALE, flipTo: CARD_BACK };
      const flights: Promise<void>[] = [];

      if (action === "equip") {
        this.weaponImage.setVisible(false);
        this.slainImages.forEach((img) => img.setVisible(false));
        if (oldWeapon) flights.push(this.fly(oldWeapon.key, LAYOUT.weapon, discard, toDiscard));
        oldSlain.forEach((c, k) =>
          flights.push(this.fly(c.key, this.slainPos(k, oldSlain.length), discard, { ...toDiscard, delay: 40 * (k + 1) })),
        );
        flights.push(
          this.fly(card.key, from, LAYOUT.weapon, { fromScale: ROOM_SCALE, toScale: ROOM_SCALE, delay: oldWeapon ? 140 : 0 }),
        );
      } else if (action === "attack") {
        const n = board.slain.length;
        flights.push(this.fly(card.key, from, this.slainPos(n - 1, n), { fromScale: ROOM_SCALE, toScale: ROOM_SCALE }));
      } else {
        flights.push(this.fly(card.key, from, discard, { ...toDiscard, duration: 380 }));
      }

      await Promise.all(flights);
      this.refresh();
      this.healthFeedback(state.health - hpBefore);
      if (state.status !== "playing") {
        await this.wait(action === "heal" ? 300 : 650);
        this.showGameOver();
      } else if (state.awaitingDeal && this.options.autoDeal) {
        await this.wait(450);
        await this.dealNow();
      }
    });
  }

  private deal(): Promise<void> {
    return this.withLock(() => this.dealNow());
  }

  /** Deal into the empty slots and animate it. Call inside withLock. */
  private async dealNow(): Promise<void> {
    if (!this.state.canDeal) return;
    const before = this.state.board.room.map((c) => c !== null);
    this.state.deal();
    await this.animateDeal(before.flatMap((had, i) => (had ? [] : [i])));
  }

  private async showOptions(): Promise<void> {
    if (this.busy) return;
    const result = await openOptions(this.options, this.seedLabel());
    if (!result) return;
    this.options = result.options;
    saveOptions(this.options);
    this.refresh();
    if (result.restart) await this.newGame();
    else if (this.options.autoDeal && this.state.awaitingDeal) await this.deal();
  }

  private run(): Promise<void> {
    return this.withLock(async () => {
      const room = [...this.state.board.room];
      this.state.run();
      await this.gather(room.map((c, i) => (c ? { card: c, from: this.slotPos(i), scale: ROOM_SCALE } : null)));
      await this.animateDeal([0, 1, 2, 3]);
    });
  }

  private newGame(): Promise<void> {
    return this.withLock(async () => {
      const { board } = this.state;
      const visible = [
        ...board.room.map((c, i) => (c ? { card: c, from: this.slotPos(i), scale: ROOM_SCALE } : null)),
        board.weapon ? { card: board.weapon, from: LAYOUT.weapon, scale: ROOM_SCALE } : null,
        ...board.slain.map((c, k) => ({ card: c, from: this.slainPos(k, board.slain.length), scale: ROOM_SCALE })),
      ];
      await this.hideGameOver();
      this.state.newGame(nextSeed(this.options), this.options.easy);
      this.weaponImage.setVisible(false);
      this.slainImages.forEach((img) => img.setVisible(false));
      await this.gather(visible);
      await this.animateDeal([0, 1, 2, 3]);
    });
  }

  // ---------------------------------------------------------------- animation

  /** Fly cards face down back onto the deck. */
  private async gather(items: ({ card: Card; from: Point; scale: number } | null)[]): Promise<void> {
    this.refresh();
    // Hide the target slots so cards do not appear before they arrive.
    this.cards.forEach((c) => c.show(null, NO_ACTIONS, () => 0));
    await Promise.all(
      items.flatMap((it, n) =>
        it
          ? [this.fly(it.card.key, it.from, LAYOUT.deck, { fromScale: it.scale, toScale: PILE_SCALE, flipTo: CARD_BACK, delay: n * 50 })]
          : [],
      ),
    );
  }

  /** Deal face-down cards from the deck into the given slots and flip them over. */
  private async animateDeal(slots: number[]): Promise<void> {
    this.refresh();
    const room = this.state.board.room;
    const targets = slots.filter((i) => room[i] !== null);
    targets.forEach((i) => this.cards[i].show(null, NO_ACTIONS, () => 0));
    await Promise.all(
      targets.map((i, n) =>
        this.fly(CARD_BACK, LAYOUT.deck, this.slotPos(i), {
          fromScale: PILE_SCALE,
          toScale: ROOM_SCALE,
          flipTo: room[i]!.key,
          delay: n * 110,
          duration: 360,
        }).then(() => this.cards[i].show(room[i], NO_ACTIONS, () => 0)),
      ),
    );
  }

  private fly(key: string, from: Point, to: Point, opts: FlyOptions): Promise<void> {
    const { fromScale, toScale, flipTo, delay = 0, duration = 320 } = opts;
    const img = this.add.image(from.x, from.y, key).setScale(fromScale).setDepth(50);
    let flipped = false;
    return new Promise((resolve) => {
      this.tweens.addCounter({
        from: 0,
        to: 1,
        delay,
        duration,
        ease: "Cubic.easeInOut",
        onUpdate: (tween) => {
          const t = tween.getValue() ?? 0;
          const s = Phaser.Math.Linear(fromScale, toScale, t);
          const lift = Math.sin(Math.PI * t) * 0.12 * s;
          img.setPosition(Phaser.Math.Linear(from.x, to.x, t), Phaser.Math.Linear(from.y, to.y, t) - Math.sin(Math.PI * t) * 30);
          if (flipTo) {
            if (!flipped && t >= 0.5) {
              img.setTexture(flipTo);
              flipped = true;
            }
            img.setScale((s + lift) * Math.abs(Math.cos(Math.PI * t)), s + lift);
          } else {
            img.setScale(s + lift);
          }
        },
        onComplete: () => {
          img.destroy();
          resolve();
        },
      });
    });
  }

  private healthFeedback(delta: number): void {
    if (delta === 0) return;
    const { x, y } = LAYOUT.heart;
    const text = this.add
      .text(x, y - 40, delta > 0 ? `+${delta}` : String(delta), {
        fontFamily: FONT,
        resolution: RES,
        fontSize: "52px",
        fontStyle: "bold",
        color: delta > 0 ? COLORS.heal : COLORS.damage,
      })
      .setOrigin(0.5)
      .setDepth(60)
      .setShadow(0, 4, "rgba(0,0,0,0.6)", 0);
    this.tweens.add({ targets: text, y: y - 130, alpha: 0, duration: 1000, ease: "Cubic.easeOut", onComplete: () => text.destroy() });

    const base = this.heart.scaleX;
    this.tweens.add({ targets: this.heart, scale: base * 1.15, duration: 110, yoyo: true, ease: "Quad.easeOut", onComplete: () => this.heart.setScale(base) });
    if (delta < 0) this.cameras.main.shake(160, Math.min(0.002 + -delta * 0.0007, 0.012));
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  // ---------------------------------------------------------------- game over

  private showGameOver(): void {
    const { state } = this;
    const won = state.status === "won";
    const cx = LAYOUT.width / 2;
    const cy = LAYOUT.height / 2 - 40;

    const dim = this.add.rectangle(0, 0, LAYOUT.width, LAYOUT.height, 0x000000, 0.6).setOrigin(0).setInteractive();
    const panel = this.add.graphics();
    panel.fillStyle(0x000000, 0.35).fillRoundedRect(cx - 270, cy - 220 + 10, 540, 440, 22);
    panel.fillStyle(0x17291f, 1).fillRoundedRect(cx - 270, cy - 220, 540, 440, 22);
    panel.lineStyle(4, won ? 0xf2c14e : 0xc2414b, 1).strokeRoundedRect(cx - 270, cy - 220, 540, 440, 22);

    const title = this.add
      .text(cx, cy - 140, t(won ? "over.won" : "over.lost"), {
        fontFamily: FONT,
        resolution: RES,
        fontSize: "76px",
        fontStyle: "bold",
        color: won ? COLORS.gold : COLORS.damage,
      })
      .setOrigin(0.5)
      .setShadow(0, 5, "rgba(0,0,0,0.6)", 0);
    const scoreLabel = this.add
      .text(cx, cy - 50, t("over.score"), { fontFamily: FONT, resolution: RES, fontSize: "26px", color: COLORS.textDim })
      .setOrigin(0.5);
    const score = this.add
      .text(cx, cy + 10, String(state.score), { fontFamily: FONT, resolution: RES, fontSize: "84px", fontStyle: "bold", color: COLORS.text })
      .setOrigin(0.5);
    const detail = t("over.detail", { max: MAX_SCORE, seed: this.seedLabel() }) + (state.easy ? `  ·  ${t("over.easy")}` : "");
    const detailText = this.add
      .text(cx, cy + 78, detail, { fontFamily: FONT, resolution: RES, fontSize: "26px", color: COLORS.textDim })
      .setOrigin(0.5);
    const again = new Button(this, cx + 100, cy + 160, t("over.again"), {
      width: 280,
      height: 80,
      fontSize: 36,
      color: won ? BUTTON_COLORS.deal : BUTTON_COLORS.heal,
      onClick: () => void this.newGame(),
    });
    const menu = new Button(this, cx - 160, cy + 160, t("btn.menu"), {
      width: 180,
      height: 80,
      fontSize: 36,
      color: BUTTON_COLORS.neutral,
      onClick: () => this.toMenu(),
    });

    this.overlay = this.add.container(0, 0, [dim, panel, title, scoreLabel, score, detailText, menu, again]).setDepth(100);
    this.overlay.setAlpha(0);
    this.tweens.add({ targets: this.overlay, alpha: 1, duration: 250 });
  }

  private hideGameOver(): Promise<void> {
    const overlay = this.overlay;
    if (!overlay) return Promise.resolve();
    this.overlay = undefined;
    return new Promise((resolve) =>
      this.tweens.add({
        targets: overlay,
        alpha: 0,
        duration: 180,
        onComplete: () => {
          overlay.destroy();
          resolve();
        },
      }),
    );
  }
}
