import Phaser from "phaser";
import { Card } from "../game/cards";
import { CardActions } from "../game/gameState";
import { Button } from "./Button";
import { ART_H, ART_W, BUTTON_COLORS, ROOM_SCALE } from "./theme";

export type ActionName = keyof CardActions;

const BUTTON_W = 162;
const BUTTON_H = 72;
const GAP = 12;

/** Order matches the VBoxContainer in active_card.tscn. */
const ORDER: { name: ActionName; label: string }[] = [
  { name: "heal", label: "Heal" },
  { name: "equip", label: "Equip" },
  { name: "attack", label: "Attack" },
  { name: "tank", label: "Tank" },
];

/** Dim outline marking an empty card spot. */
export function drawSlot(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  const w = ART_W * scale;
  const h = ART_H * scale;
  g.fillStyle(0x000000, 0.18).fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
  g.lineStyle(3, 0xffffff, 0.16).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);
}

/** Soft drop shadow under a card. */
export function drawShadow(g: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
  const w = ART_W * scale;
  const h = ART_H * scale;
  g.fillStyle(0x000000, 0.28).fillRoundedRect(x - w / 2 + 5, y - h / 2 + 9, w, h, 10);
}

/** Port of ActiveCard: a room card with its action buttons stacked underneath. Origin is the card centre. */
export class CardView extends Phaser.GameObjects.Container {
  readonly image: Phaser.GameObjects.Image;
  private readonly back: Phaser.GameObjects.Graphics;
  private readonly buttons = new Map<ActionName, Button>();

  constructor(scene: Phaser.Scene, x: number, y: number, onAction: (action: ActionName) => void) {
    super(scene, x, y);
    this.back = scene.add.graphics();
    this.image = scene.add.image(0, 0, "card_back").setScale(ROOM_SCALE).setVisible(false);
    this.add([this.back, this.image]);
    for (const { name, label } of ORDER) {
      const button = new Button(scene, 0, 0, label, {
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
    this.back.clear();
    if (card) {
      drawShadow(this.back, 0, 0, ROOM_SCALE);
      this.image.setTexture(card.key).setVisible(true);
    } else {
      drawSlot(this.back, 0, 0, ROOM_SCALE);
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

  hideButtons(): void {
    this.buttons.forEach((b) => b.setVisible(false));
  }
}

function subLabel(action: ActionName, delta: number): string {
  if (action === "equip") return "new weapon";
  if (action === "heal") return delta > 0 ? `+${delta} HP` : "no effect";
  return delta === 0 ? "no damage" : `${delta} HP`;
}
