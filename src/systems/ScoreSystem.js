import { GAME_SETTINGS } from "../config/gameConfig";

const BEST_KEY = "drimo_best_score";

// Score = coins collected x GAME_SETTINGS.coinValue (10 points each).
// Distance is still tracked (HUD + game over screen) but gives no points.
export default class ScoreSystem {
  constructor(hud) {
    this.hud = hud;

    this.score = 0;
    this.coins = 0;

    this.distance = 0; // meters
    this.hits = 0;

    this.best = this.loadBest();

    this.lastScore = -1;
    this.lastCoins = -1;

    this.update();
  }

  // =================================
  // BEST SCORE (localStorage)
  // =================================

  loadBest() {
    try {
      const value = window.localStorage.getItem(BEST_KEY);
      return value ? parseInt(value, 10) || 0 : 0;
    } catch (error) {
      return 0;
    }
  }

  saveBest(value) {
    try {
      window.localStorage.setItem(BEST_KEY, String(value));
    } catch (error) {
      // Storage unavailable (private mode, etc.). Ignore.
    }
  }

  // Call once when the run ends
  submitFinalScore() {
    const isNewBest = this.score > this.best;

    if (isNewBest) {
      this.best = this.score;
      this.saveBest(this.best);
    }

    return {
      best: this.best,
      isNewBest
    };
  }

  // =================================
  // EVENTS
  // =================================

  // Returns the points gained (for the floating text)
  collectCoin() {
    this.coins += 1;

    this.update();

    return GAME_SETTINGS.coinValue;
  }

  registerHit() {
    this.hits += 1;
  }

  addDistance(meters) {
    this.distance += meters;

    this.hud.updateDistance(Math.floor(this.distance));
  }

  // =================================
  // HUD
  // =================================

  update() {
    this.score = this.coins * GAME_SETTINGS.coinValue;

    if (
      this.score !== this.lastScore ||
      this.coins !== this.lastCoins
    ) {
      this.lastScore = this.score;
      this.lastCoins = this.coins;

      this.hud.updateScore(this.score, this.coins);
    }

    this.hud.updateDistance(Math.floor(this.distance));
  }
}