import "@fontsource/pixelify-sans/400.css";
import "@fontsource/pixelify-sans/700.css";
import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";
import { LevelScene } from "./scenes/LevelScene";
import { HEIGHT, WIDTH } from "./ui/theme";

async function start(): Promise<void> {
  // Phaser rasterises text immediately, so make sure the font is ready first.
  await Promise.all([
    document.fonts.load('32px "Pixelify Sans"'),
    document.fonts.load('bold 32px "Pixelify Sans"'),
  ]).catch(() => undefined);

  new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    width: WIDTH,
    height: HEIGHT,
    backgroundColor: "#0f2a1f",
    // Smooth scaling for text; card textures opt into NEAREST in BootScene.
    antialias: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, LevelScene],
  });
}

void start();
