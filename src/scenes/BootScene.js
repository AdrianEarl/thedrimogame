import Phaser from "phaser";

import LoadingScreen from "../ui/LoadingScreen";

// Loads only the few small loading screen images, then starts the
// game. GameScene then loads everything else while the loading
// screen is showing.
export default class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload() {
    LoadingScreen.preload(this);
  }

  create() {
    this.scene.start("GameScene");
  }
}