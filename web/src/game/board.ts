import { Card, FULL_DECK, Suit, cardPoints, isMonster } from "./cards";
import { Rng, shuffle } from "./shuffle";

export type Slot = Card | null;

export const ROOM_SIZE = 4;

/** Port of Board.cs: deck, room, discard pile, weapon and per-room flags. */
export class Board {
  room: Slot[] = emptyRoom();
  weapon: Card | null = null;
  /** Monsters slain by the current weapon, oldest first. */
  slain: Card[] = [];

  private deck: Card[] = [];
  private discard: Card[] = [];
  private ran = false;
  private healed = false;
  /** Easy mode: every heart heals, not only the first one in a room. */
  multiHeal = false;

  get lastSlain(): Card | null {
    return this.slain.at(-1) ?? null;
  }

  get runAvailable(): boolean {
    return !this.ran;
  }

  get healedThisRoom(): boolean {
    return this.healed;
  }

  /** Whether a heart played now would heal. */
  get canHeal(): boolean {
    return this.multiHeal || !this.healed;
  }

  get remaining(): number {
    return this.deck.length;
  }

  /** Cards in the face-down discard pile (the equipped weapon and its monsters stay on the table). */
  get discarded(): number {
    return this.discard.length - (this.weapon ? 1 : 0) - this.slain.length;
  }

  /** Points for every card dealt with so far, including the weapon stack still on the table. */
  get score(): number {
    return this.discard.reduce((sum, c) => sum + cardPoints(c), 0);
  }

  get activeCount(): number {
    return this.room.filter((c) => c !== null).length;
  }

  /** Test hook: replace the draw pile (top of deck is index 0). */
  setDeck(cards: Card[]): void {
    this.deck = [...cards];
  }

  newGame(rng: Rng): void {
    this.ran = false;
    this.healed = false;
    this.deck = shuffleWithOpeningWeapon(rng);
    this.discard = [];
    this.room = emptyRoom();
    this.weapon = null;
    this.slain = [];
    this.dealCards();
  }

  dealCards(): void {
    let index = this.room.indexOf(null);
    while (index !== -1 && this.deck.length > 0) {
      this.room[index] = this.deck.shift()!;
      index = this.room.indexOf(null);
    }
  }

  /** Returns the amount healed (0 if a heart was already used this room, unless multiHeal). */
  useHeal(index: number): number {
    const card = this.take(index, (c) => c.suit === Suit.Heart, "heal");
    if (!this.canHeal) return 0;
    this.healed = true;
    return card.value;
  }

  /** Fight with the weapon. Returns the monster's raw value. */
  useAttack(index: number): number {
    const card = this.room[index];
    if (!card || !this.canAttack(card)) throw new Error(`Cannot attack ${card?.key ?? "empty slot"}`);
    this.take(index, isMonster, "attack");
    this.slain.push(card);
    return card.value;
  }

  /** Fight barehanded. Returns the monster's raw value. */
  useTank(index: number): number {
    return this.take(index, isMonster, "tank").value;
  }

  /** Equipping discards the old weapon and its monsters (they are already in the discard pile). */
  useEquip(index: number): void {
    this.weapon = this.take(index, (c) => c.suit === Suit.Diamond, "equip");
    this.slain = [];
  }

  /** Rulebook: a used weapon only works on monsters of lower or equal value than the last one it slew. */
  canAttack(card: Card): boolean {
    if (!isMonster(card) || this.weapon === null) return false;
    const last = this.lastSlain;
    return last === null || card.value <= last.value;
  }

  run(): void {
    this.ran = true;
    for (const card of this.room) if (card) this.deck.push(card);
    this.room = emptyRoom();
    this.dealCards();
  }

  prepareNewDeal(): void {
    this.ran = false;
    this.healed = false;
  }

  private take(index: number, ok: (c: Card) => boolean, action: string): Card {
    const card = this.room[index];
    if (!card || !ok(card)) {
      throw new Error(`Cannot ${action} with ${card ? card.key : "empty slot"}`);
    }
    this.room[index] = null;
    this.discard.push(card);
    return card;
  }
}

/** Shuffle until the opening room (top 4 cards) contains at least one weapon. */
export function shuffleWithOpeningWeapon(rng: Rng): Card[] {
  let deck: Card[];
  do {
    deck = shuffle(FULL_DECK, rng);
  } while (!deck.slice(0, ROOM_SIZE).some((c) => c.suit === Suit.Diamond));
  return deck;
}

function emptyRoom(): Slot[] {
  return Array<Slot>(ROOM_SIZE).fill(null);
}
