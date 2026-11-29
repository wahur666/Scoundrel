import "@fontsource/chakra-petch/400.css";
import "@fontsource/chakra-petch/700.css";
import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";
import { LevelScene } from "./scenes/LevelScene";
import { HEIGHT, RES, WIDTH } from "./ui/theme";
import { installPerf } from "./debug/perf";

async function start(): Promise<void> {
  // Phaser rasterises text immediately, so make sure the font is ready first.
  await Promise.all([
    document.fonts.load('32px "Chakra Petch"'),
    document.fonts.load('bold 32px "Chakra Petch"'),
  ]).catch(() => undefined);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    width: WIDTH * RES,
    height: HEIGHT * RES,
    backgroundColor: "#0f2a1f",
    // Smooth scaling for text; card textures opt into NEAREST in BootScene.
    antialias: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, LevelScene],
  });
  installPerf(game);
}

void start();
