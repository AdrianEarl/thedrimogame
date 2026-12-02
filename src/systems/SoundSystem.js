// All sounds and the background music, except the coin pickup
// (the coin sound is still loaded in GameScene as "coin-sfx").
//
// Every file is optional: if a file is missing or fails to load,
// that sound is simply skipped. To add a sound, drop the file in
// public/assets/soundassets, add a line below, and call
// this.sfx.play("<name>") where it should happen.

const AUDIO_PATH = "/assets/soundassets";

// name -> file + volume. GameScene plays them with sfx.play(name).
// Volumes are kept lower than the music (1 = full) so the
// background music stays in front. The coin sound volume is
// COIN_VOLUME in GameScene.js.
export const SOUND_FILES = {
  jump: { file: "Drimo-Jump-Sound.mp3", volume: 0.25 },
  hit: { file: "Drimo-Hit-Sound.mp3", volume: 0.4 },
  death: { file: "Drimo-Death.mp3", volume: 0.5 }
};

// Looping background music (public/assets/soundassets).
// The file name must match exactly, including capitalization.
// 1 is the maximum volume Phaser allows.
export const MUSIC_FILE = { file: "Background-music.mp3", volume: 1 };

const sfxKey = (name) => `sfx-${name}`;
const MUSIC_KEY = "music";

export default class SoundSystem {
  // Called from GameScene.preload()
  static preload(scene) {
    // A missing or undecodable file is skipped quietly in-game, so
    // say so in the browser console (F12) to make it easy to find
    scene.load.on("loaderror", (file) => {
      if (file.type === "audio") {
        console.warn(
          `[Drimo] Sound failed to load: "${file.key}" (${file.url}). ` +
            "Check the file exists, the name matches exactly, and " +
            "it is not too big for the host."
        );
      }
    });

    for (const [name, def] of Object.entries(SOUND_FILES)) {
      scene.load.audio(sfxKey(name), `${AUDIO_PATH}/${def.file}`);
    }

    if (MUSIC_FILE) {
      scene.load.audio(MUSIC_KEY, `${AUDIO_PATH}/${MUSIC_FILE.file}`);
    }
  }

  constructor(scene) {
    this.scene = scene;

    this.music = null;

    // The scene restarts on R: stop the music with it
    scene.events.once("shutdown", () => this.destroy());
  }

  // Plays a one-shot sound (skipped quietly if it did not load)
  play(name, config = {}) {
    const def = SOUND_FILES[name];
    const key = sfxKey(name);

    if (!def || !this.scene.cache.audio.exists(key)) return;

    this.scene.sound.play(key, {
      volume: def.volume,
      ...config
    });
  }

  playMusic() {
    if (!MUSIC_FILE) return;

    if (!this.scene.cache.audio.exists(MUSIC_KEY)) {
      if (!this.warnedMusic) {
        this.warnedMusic = true;

        console.warn(
          "[Drimo] Background music is not loaded, so it can't play. " +
            "See the 'Sound failed to load' / 'Failed to process file' " +
            "messages above."
        );
      }

      return;
    }

    if (!this.music) {
      this.music = this.scene.sound.add(MUSIC_KEY, {
        loop: true,
        volume: MUSIC_FILE.volume
      });
    }

    if (!this.music.isPlaying) {
      this.music.play();
    }
  }

  stopMusic() {
    if (this.music) {
      this.music.stop();
    }
  }

  destroy() {
    if (this.music) {
      this.music.stop();
      this.music.destroy();
      this.music = null;
    }
  }
}