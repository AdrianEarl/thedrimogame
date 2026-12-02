import Phaser from "phaser";

import BootScene from "./scenes/BootScene.js";
import GameScene from "./scenes/GameScene";
import { GAME_CONFIG } from "./config/gameConfig";

const config = {
  ...GAME_CONFIG,
  scene: [BootScene, GameScene]
};

new Phaser.Game(config);