export const FONT = '"Chakra Petch", "Segoe UI", Arial, sans-serif';

/** Internal render scale: the game is laid out at 720x1280 but drawn at 2x so text and shapes stay sharp on phones. */
export const RES = 2;

export const WIDTH = 720;
export const HEIGHT = 1280;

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

export const LAYOUT = {
  deck: { x: 94, y: 122 },
  runButton: { x: 278, y: 80 },
  dealButton: { x: 278, y: 166 },
  heart: { x: 572, y: 120 },
  hint: { y: 272 },
  roomY: 430,
  slotX: (i: number) => 98 + i * 175,
  weaponLabelY: 752,
  weapon: { x: 98, y: 890 },
  discard: { x: 616, y: 890 },
  menu: { x: 125, y: 1150 },
  options: { x: 345, y: 1150 },
  newGame: { x: 580, y: 1150 },
};
