import Phaser from "phaser";
import { Card } from "../game/cards";
import { CardActions } from "../game/gameState";
import { Button } from "./Button";
import { Key, t } from "../i18n";
import { bake, roundRect } from "./bake";
import { ART_H, ART_W, BUTTON_COLORS, RES, ROOM_SCALE } from "./theme";

export type ActionName = keyof CardActions;

const BUTTON_W = 162;
const BUTTON_H = 72;
const GAP = 12;

/** Order matches the VBoxContainer in active_card.tscn. */
const ORDER: { name: ActionName; label: Key }[] = [
  { name: "heal", label: "btn.heal" },
  { name: "equip", label: "btn.equip" },
  { name: "attack", label: "btn.attack" },
  { name: "tank", label: "btn.tank" },
];

export type SpotKind = "slot" | "shadow" | "none";

/** Margin around the card rect so the shadow offset and the outline stroke fit in one texture. */
const SPOT_PAD = { left: 3, top: 3, right: 8, bottom: 12 };

/**
 * The table under a card: a dim outline marking an empty spot, or a soft drop shadow under a card.
 * Centred on the card position; both looks are baked textures (see bake.ts).
 */
export class Spot extends Phaser.GameObjects.Image {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly cardScale: number,
  ) {
    super(scene, x, y, spotTexture(scene, cardScale, "slot"));
    const w = ART_W * cardScale + SPOT_PAD.left + SPOT_PAD.right;
    const h = ART_H * cardScale + SPOT_PAD.top + SPOT_PAD.bottom;
    this.setOrigin((SPOT_PAD.left + (ART_W * cardScale) / 2) / w, (SPOT_PAD.top + (ART_H * cardScale) / 2) / h).setScale(1 / RES);
    scene.add.existing(this);
  }

  show(kind: SpotKind): this {
    if (kind === "none") return this.setVisible(false);
    return this.setTexture(spotTexture(this.scene, this.cardScale, kind)).setVisible(true);
  }
}

function spotTexture(scene: Phaser.Scene, scale: number, kind: "slot" | "shadow"): string {
  const w = ART_W * scale;
  const h = ART_H * scale;
  const { left: x, top: y } = SPOT_PAD;
  return bake(scene, `spot-${kind}-${scale}`, w + SPOT_PAD.left + SPOT_PAD.right, h + SPOT_PAD.top + SPOT_PAD.bottom, (ctx) => {
    if (kind === "slot") {
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      roundRect(ctx, x, y, w, h, 10);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      roundRect(ctx, x + 5, y + 9, w, h, 10);
      ctx.fill();
    }
  });
}

/** Port of ActiveCard: a room card with its action buttons stacked underneath. Origin is the card centre. */
export class CardView extends Phaser.GameObjects.Container {
  readonly image: Phaser.GameObjects.Image;
  private readonly back: Spot;
  private readonly buttons = new Map<ActionName, Button>();

  constructor(scene: Phaser.Scene, x: number, y: number, onAction: (action: ActionName) => void) {
    super(scene, x, y);
    this.back = new Spot(scene, 0, 0, ROOM_SCALE);
    this.image = scene.add.image(0, 0, "card_back").setScale(ROOM_SCALE).setVisible(false);
    this.add([this.back, this.image]);
    for (const { name, label } of ORDER) {
      const button = new Button(scene, 0, 0, t(label), {
        width: BUTTON_W,
        height: BUTTON_H,
        fontSize: 32,
        color: BUTTON_COLORS[name],
        onClick: () => onAction(name),
      });
      button.setVisible(false);
      this.buttons.set(name, button);
      this.add(button);
    }
    scene.add.existing(this);
  }

  /** Show a card (or an empty slot) with buttons for the given actions and their health previews. */
  show(card: Card | null, actions: CardActions, preview: (a: ActionName) => number): void {
    if (card) {
      this.back.show("shadow");
      this.image.setTexture(card.key).setVisible(true);
    } else {
      this.back.show("slot");
      this.image.setVisible(false);
    }

    let y = (ART_H * ROOM_SCALE) / 2 + GAP + BUTTON_H / 2;
    for (const { name } of ORDER) {
      const button = this.buttons.get(name)!;
      button.setVisible(actions[name]);
      if (!actions[name]) continue;
      button.setY(y).setSub(subLabel(name, preview(name)));
      y += BUTTON_H + GAP;
    }
  }

  relabel(): void {
    for (const { name, label } of ORDER) this.buttons.get(name)!.setLabel(t(label));
  }

  hideButtons(): void {
    this.buttons.forEach((b) => b.setVisible(false));
  }
}

function subLabel(action: ActionName, delta: number): string {
  if (action === "equip") return t("sub.newWeapon");
  if (action === "heal") return delta > 0 ? t("sub.heal", { n: delta }) : t("sub.noEffect");
  return delta === 0 ? t("sub.noDamage") : t("sub.damage", { n: delta });
}
