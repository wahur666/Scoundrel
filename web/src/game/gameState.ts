import { Board } from "./board";
import { Card, Suit } from "./cards";
import { Rng } from "./shuffle";

export const MAX_HEALTH = 20;

export type Status = "playing" | "won" | "lost";

export interface CardActions {
  attack: boolean;
  heal: boolean;
  tank: boolean;
  equip: boolean;
}

const NONE: CardActions = { attack: false, heal: false, tank: false, equip: false };

/** The rules that lived in Level.cs / ActiveCard.cs, without any rendering. */
export class GameState {
  readonly board: Board;
  health = MAX_HEALTH;
  status: Status = "playing";
  /** The last card faced, for the potion bonus in the winning score. */
  lastPlayed: Card | null = null;

  constructor(rng?: Rng) {
    this.board = new Board(rng);
    this.newGame();
  }

  newGame(): void {
    this.health = MAX_HEALTH;
    this.status = "playing";
    this.lastPlayed = null;
    this.board.newGame();
  }

  /** One card left in the room with cards still in the deck: you must Deal. */
  get awaitingDeal(): boolean {
    return this.status === "playing" && this.board.activeCount === 1 && this.board.remaining > 0;
  }

  get canRun(): boolean {
    return (
      this.status === "playing" &&
      this.board.runAvailable &&
      this.board.activeCount === 4 &&
      this.board.remaining > 0
    );
  }

  get canDeal(): boolean {
    return this.awaitingDeal;
  }

  /** Cards still to face before the room is done (3 of 4, or everything in the last room). */
  get cardsToFace(): number {
    const active = this.board.activeCount;
    return this.board.remaining > 0 ? Math.max(active - 1, 0) : active;
  }

  /** Rulebook scoring. Losing: minus the remaining monsters. Winning: health, plus a final potion at full health. */
  get score(): number {
    if (this.status === "lost") return -this.board.remainingMonsterValue;
    const bonus =
      this.health === MAX_HEALTH && this.lastPlayed?.suit === Suit.Heart ? this.lastPlayed.value : 0;
    return this.health + bonus;
  }

  actionsFor(index: number): CardActions {
    const card = this.board.room[index];
    if (!card || this.status !== "playing" || this.awaitingDeal) return NONE;
    switch (card.suit) {
      case Suit.Heart:
        return { ...NONE, heal: true };
      case Suit.Diamond:
        return { ...NONE, equip: true };
      case Suit.Spade:
      case Suit.Club:
        return { ...NONE, tank: true, attack: this.board.canAttack(card) };
    }
  }

  /** Health change the action would cause, for button previews. */
  preview(index: number, action: keyof CardActions): number {
    const card = this.board.room[index];
    if (!card) return 0;
    switch (action) {
      case "heal":
        return this.board.healedThisRoom ? 0 : Math.min(card.value, MAX_HEALTH - this.health);
      case "attack":
        return Math.min((this.board.weapon?.value ?? 0) - card.value, 0);
      case "tank":
        return -card.value;
      case "equip":
        return 0;
    }
  }

  heal(index: number): void {
    this.lastPlayed = this.board.room[index];
    this.health = Math.min(this.health + this.board.useHeal(index), MAX_HEALTH);
    this.afterAction();
  }

  equip(index: number): void {
    this.lastPlayed = this.board.room[index];
    this.board.useEquip(index);
    this.afterAction();
  }

  attack(index: number): void {
    this.lastPlayed = this.board.room[index];
    const weapon = this.board.weapon?.value ?? 0;
    const value = this.board.useAttack(index);
    this.health = Math.max(this.health - Math.max(value - weapon, 0), 0);
    this.afterAction();
  }

  tank(index: number): void {
    this.lastPlayed = this.board.room[index];
    this.health = Math.max(this.health - this.board.useTank(index), 0);
    this.afterAction();
  }

  run(): void {
    if (!this.canRun) return;
    this.board.run();
  }

  deal(): void {
    if (!this.canDeal) return;
    this.board.dealCards();
  }

  private afterAction(): void {
    if (this.health === 0) {
      this.status = "lost";
      return;
    }
    // Rulebook: the game is won once you have made your way through the entire dungeon.
    if (this.board.remaining === 0 && this.board.activeCount === 0) {
      this.status = "won";
      return;
    }
    // Facing the third card ends the turn; the leftover card starts the next room.
    // This also applies when the deck is empty, so the final cards get a fresh potion.
    if (this.board.activeCount === 1) this.board.prepareNewDeal();
  }
}
