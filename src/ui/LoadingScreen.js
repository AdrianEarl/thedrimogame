import { GAME_SETTINGS } from "../config/gameConfig";

// =================================
// LOADING SCREEN SETTINGS (edit these to match your files)
// =================================

// Put the files in public/assets/loading/
// Every file is optional: if one is missing, a plain shape is
// drawn instead, so the loading screen never breaks the game.
const LOADING_PATH = "/assets/loading";

const FILES = {
  background: "Loading-Background.png", // full screen picture
  logo: "Loading-Logo.png",             // small logo above the bar
  head: "Loading-Head.png",             // Drimo's head, bounces while loading
  frame: "Loading-Bar-Frame.png",       // border: transparent middle
  fill: "Loading-Bar-Fill.png"          // seamless strip that scrolls
};

const KEY = {
  background: "loading-background",
  logo: "loading-logo",
  head: "loading-head",
  frame: "loading-bar-frame",
  fill: "loading-bar-fill"
};

// Bar position and on-screen width (game is 1920 x 1080)
const BAR = { x: 960, y: 900, width: 1000 };

// How much of the frame's border covers the fill, in pixels of the
// frame IMAGE (not the screen). Raise these if the fill pokes out
// past the border, lower them if there is a gap.
const FILL_PADDING = { x: 14, y: 12 };

// Color of the moving fill. The strip image should be white or
// light gray so this color shows. Use 0xffffff to keep the strip's
// own colors.
const FILL_COLOR = 0xffd447;

// Seconds for the strip to slide by one full tile
const FILL_SCROLL_SECONDS = 1.2;

// Logo position and max width
const LOGO = { x: 960, y: 380, maxWidth: 900 };

// Drimo's head: position, on-screen width, and the bounce
// (height in pixels, seconds per bounce)
const HEAD = { x: 960, y: 560, width: 256, bounce: 26, seconds: 0.45 };

// Used when the frame / fill images are missing
const FALLBACK_FRAME_COLOR = 0xffffff;
const FALLBACK_FILL_COLOR = 0xffd447;

const LABEL = "LOADING";
const DEPTH = 1000;

export default class LoadingScreen {
  // Called from BootScene.preload()
  static preload(scene) {
    for (const name of Object.keys(FILES)) {
      scene.load.image(KEY[name], `${LOADING_PATH}/${FILES[name]}`);
    }
  }

  constructor(scene) {
    this.scene = scene;

    this.parts = [];
    this.fill = null;
    this.fallback = null;
    this.scrollTween = null;
    this.headTween = null;

    this.openLeft = 0;
    this.openWidth = 0;
    this.openHeight = 0;

    this.build();

    scene.load.on("progress", this.setProgress, this);
    scene.load.once("complete", this.destroy, this);

    this.setProgress(0);
  }

  add(object) {
    object.setDepth(DEPTH);
    this.parts.push(object);

    return object;
  }

  // =================================
  // BUILD
  // =================================

  build() {
    const scene = this.scene;
    const textures = scene.textures;

    const w = GAME_SETTINGS.width;
    const h = GAME_SETTINGS.height;

    // BACKGROUND (solid color, then the picture on top if it exists)
    this.add(scene.add.rectangle(w / 2, h / 2, w, h, 0x111111));

    if (textures.exists(KEY.background)) {
      const picture = scene.add.image(w / 2, h / 2, KEY.background);

      picture.setScale(Math.max(w / picture.width, h / picture.height));

      this.add(picture);
    }

    // LOGO
    if (textures.exists(KEY.logo)) {
      const logo = scene.add.image(LOGO.x, LOGO.y, KEY.logo);

      logo.setScale(Math.min(1, LOGO.maxWidth / logo.width));

      this.add(logo);
    }

    // DRIMO'S HEAD (bounces up and down with a little squash)
    if (textures.exists(KEY.head)) {
      const head = scene.add.image(HEAD.x, HEAD.y, KEY.head);

      const scale = HEAD.width / head.width;

      head.setScale(scale);
      head.setOrigin(0.5, 1);

      this.add(head);

      this.headTween = scene.tweens.add({
        targets: head,
        y: HEAD.y - HEAD.bounce,
        scaleY: scale * 1.06,
        scaleX: scale * 0.97,
        duration: (HEAD.seconds * 1000) / 2,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut"
      });
    }

    // LABEL + PERCENT
    this.label = this.add(
      scene.add
        .text(BAR.x, BAR.y - 90, LABEL, {
          fontFamily: "Arial",
          fontSize: "42px",
          color: "#ffffff",
          fontStyle: "bold",
          stroke: "#000000",
          strokeThickness: 8
        })
        .setOrigin(0.5)
    );

    // BAR
    if (textures.exists(KEY.frame)) {
      this.buildImageBar();
    } else {
      this.buildFallbackBar();
    }
  }

  buildImageBar() {
    const scene = this.scene;

    // Fill first (behind), border on top
    const frameImage = scene.textures.get(KEY.frame).getSourceImage();

    const scale = BAR.width / frameImage.width;

    const frameWidth = frameImage.width * scale;
    const frameHeight = frameImage.height * scale;

    this.openLeft = BAR.x - frameWidth / 2 + FILL_PADDING.x * scale;
    this.openWidth = frameWidth - FILL_PADDING.x * 2 * scale;
    this.openHeight = frameHeight - FILL_PADDING.y * 2 * scale;

    if (scene.textures.exists(KEY.fill)) {
      const stripImage = scene.textures.get(KEY.fill).getSourceImage();

      this.fill = this.add(
        scene.add.tileSprite(
          this.openLeft,
          BAR.y,
          1,
          this.openHeight,
          KEY.fill
        )
      );

      this.fill.setOrigin(0, 0.5);

      // The strip is scaled so it is as tall as the opening
      const tileScale = this.openHeight / stripImage.height;

      this.fill.setTileScale(tileScale, tileScale);

      if (FILL_COLOR !== 0xffffff && this.fill.setTint) {
        this.fill.setTint(FILL_COLOR);
      }

      // Slide the strip sideways, forever. One full tile per loop
      // so the pattern repeats without a jump.
      this.scrollTween = scene.tweens.add({
        targets: this.fill,
        tilePositionX: { from: 0, to: stripImage.width },
        duration: FILL_SCROLL_SECONDS * 1000,
        repeat: -1
      });
    } else {
      this.buildFallbackFill();
    }

    this.add(scene.add.image(BAR.x, BAR.y, KEY.frame).setScale(scale));
  }

  buildFallbackBar() {
    const scene = this.scene;

    const height = 70;

    this.openLeft = BAR.x - BAR.width / 2 + 8;
    this.openWidth = BAR.width - 16;
    this.openHeight = height - 16;

    this.buildFallbackFill();

    const frame = scene.add.graphics();

    frame.lineStyle(8, FALLBACK_FRAME_COLOR, 1);
    frame.strokeRoundedRect(
      BAR.x - BAR.width / 2,
      BAR.y - height / 2,
      BAR.width,
      height,
      16
    );

    this.add(frame);
  }

  buildFallbackFill() {
    this.fallback = this.add(this.scene.add.graphics());
  }

  // =================================
  // PROGRESS (0 to 1)
  // =================================

  setProgress(value) {
    const progress = Math.max(0, Math.min(1, value));

    if (this.fill) {
      // Crop the strip to the loaded part
      this.fill.width = Math.max(1, this.openWidth * progress);
    }

    if (this.fallback) {
      this.fallback.clear();
      this.fallback.fillStyle(FALLBACK_FILL_COLOR, 1);
      this.fallback.fillRoundedRect(
        this.openLeft,
        BAR.y - this.openHeight / 2,
        Math.max(1, this.openWidth * progress),
        this.openHeight,
        10
      );
    }

    this.label.setText(`${LABEL}  ${Math.round(progress * 100)}%`);
  }

  // =================================
  // CLEANUP
  // =================================

  destroy() {
    this.scene.load.off("progress", this.setProgress, this);

    if (this.scrollTween) {
      this.scrollTween.stop();
      this.scrollTween = null;
    }

    if (this.headTween) {
      this.headTween.stop();
      this.headTween = null;
    }

    for (const part of this.parts) {
      part.destroy();
    }

    this.parts = [];
    this.fill = null;
    this.fallback = null;
  }
}