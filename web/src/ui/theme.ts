export const FONT = '"Chakra Petch", "Segoe UI", Arial, sans-serif';

/** Internal render scale: the game is laid out at 720x1280 but drawn at 2x so text and shapes stay sharp on phones. */
export const RES = 2;


/** Card art is 64x64 with the card itself at (11,2)-(53,62): 42x60 px. */
export const ART_W = 42;
export const ART_H = 60;

export const ROOM_SCALE = 3.5;
export const PILE_SCALE = 3;

export const COLORS = {
  feltCenter: "#2f6b4f",
  feltEdge: "#0f2a1f",
  text: "#f3ead7",
  textDim: "#b9c9bd",
  gold: "#f2c14e",
  damage: "#ff6b5e",
  heal: "#7ee08a",
  shadow: 0x000000,
};

export const BUTTON_COLORS = {
  heal: 0xc2414b,
  equip: 0x2f6fb3,
  attack: 0xd27a22,
  tank: 0x5d6270,
  run: 0x7a4cae,
  deal: 0x23927f,
  neutral: 0x3d4452,
};

type P = { x: number; y: number };

/** Where everything sits on the table, in layout units (the camera zooms by RES). */
export interface Layout {
  landscape: boolean;
  width: number;
  height: number;
  deck: P;
  runButton: P;
  dealButton: P;
  /** Centre of the health heart; `heartSize` is its drawn size (texts scale with it). */
  heart: P;
  heartSize: number;
  hint: P;
  roomY: number;
  slotX: (i: number) => number;
  weaponLabel: P;
  weapon: P;
  weaponInfo: P;
  /** How far the slain monsters may fan out to the right of the weapon. */
  slainSpan: number;
  discard: P;
  menu: P;
  options: P;
  newGame: P;
  /** Bottom-left corner of the seed line and bottom-right corner of the version. */
  seed: P;
  version: P;
}

/** Phone held upright: the original 720x1280 table. */
export const PORTRAIT: Layout = {
  landscape: false,
  width: 720,
  height: 1280,
  deck: { x: 94, y: 122 },
  runButton: { x: 278, y: 80 },
  dealButton: { x: 278, y: 166 },
  heart: { x: 572, y: 120 },
  heartSize: 300,
  hint: { x: 360, y: 272 },
  roomY: 430,
  slotX: (i) => 98 + i * 175,
  weaponLabel: { x: 25, y: 752 },
  weapon: { x: 98, y: 890 },
  weaponInfo: { x: 25, y: 1020 },
  slainSpan: 330,
  discard: { x: 616, y: 890 },
  menu: { x: 128, y: 1150 },
  options: { x: 360, y: 1150 },
  newGame: { x: 592, y: 1150 },
  seed: { x: 16, y: 1266 },
  version: { x: 704, y: 1266 },
};

/**
 * Sideways / wide screens: 1440x810 (16:9). The room and the weapon row sit on the left,
 * deck, health and the game buttons in a column on the right.
 */
export const LANDSCAPE: Layout = {
  landscape: true,
  width: 1440,
  height: 810,
  deck: { x: 1150, y: 140 },
  runButton: { x: 1330, y: 98 },
  dealButton: { x: 1330, y: 184 },
  heart: { x: 1240, y: 400 },
  heartSize: 230,
  hint: { x: 540, y: 48 },
  roomY: 215,
  slotX: (i) => 278 + i * 175,
  weaponLabel: { x: 205, y: 535 },
  weapon: { x: 278, y: 655 },
  weaponInfo: { x: 205, y: 785 },
  slainSpan: 330,
  discard: { x: 803, y: 655 },
  menu: { x: 1240, y: 590 },
  options: { x: 1240, y: 672 },
  newGame: { x: 1240, y: 754 },
  seed: { x: 16, y: 798 },
  version: { x: 1424, y: 798 },
};

const landscapeQuery = window.matchMedia("(orientation: landscape)");

/** The layout in use. Live binding: modules that import it always see the current one. */
export let LAYOUT: Layout = landscapeQuery.matches ? LANDSCAPE : PORTRAIT;

/**
 * Follow the screen orientation (a CSS media query). `onChange` runs after LAYOUT has switched;
 * the game then resizes and every scene re-lays itself out.
 */
export function watchOrientation(onChange: (layout: Layout) => void): void {
  landscapeQuery.addEventListener("change", () => {
    LAYOUT = landscapeQuery.matches ? LANDSCAPE : PORTRAIT;
    onChange(LAYOUT);
  });
}
