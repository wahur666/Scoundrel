import "@fontsource/chakra-petch/400.css";
import "@fontsource/chakra-petch/700.css";
import Phaser from "phaser";
import "./ui/pwa"; // listens for the install prompt from the start
import { translateDom } from "./i18n";
import { BootScene } from "./scenes/BootScene";
import { LevelScene } from "./scenes/LevelScene";
import { MenuScene } from "./scenes/MenuScene";
import { LAYOUT, RES, watchOrientation } from "./ui/theme";
import { installPerf } from "./debug/perf";

async function start(): Promise<void> {
  translateDom();
  window.splash?.progress(0.1);
  // Phaser rasterises text immediately, so make sure the font is ready first.
  await Promise.all([
    document.fonts.load('32px "Chakra Petch"'),
    document.fonts.load('bold 32px "Chakra Petch"'),
  ]).catch(() => undefined);
  window.splash?.progress(0.2);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    width: LAYOUT.width * RES,
    height: LAYOUT.height * RES,
    backgroundColor: "#0f2a1f",
    // Smooth scaling for text; card textures opt into NEAREST in BootScene.
    antialias: true,
    // Only listen on the canvas. With window listeners Phaser also sees presses on the HTML
    // dialogs (Options, How to Play) and clicks the game button underneath.
    input: { windowEvents: false },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, MenuScene, LevelScene],
  });
  installPerf(game);
  // Turning the phone (or a wide window): resize the game; scenes re-lay out on the resize event.
  watchOrientation((layout) => game.scale.setGameSize(layout.width * RES, layout.height * RES));
}

start().catch((e: unknown) => {
  console.error(e);
  window.splash?.error("failed");
});
