import Phaser from 'phaser';

const PARTICLE_COLORS = [0x6fe8ff, 0xb78cff, 0xffc46d, 0xff6d9d];

class CoverScene extends Phaser.Scene {
  constructor() {
    super('cover');
  }

  create() {
    const width = this.scale.width;
    const height = this.scale.height;

    const spark = this.make.graphics({}, false);
    spark.fillStyle(0xffffff, 1);
    spark.fillRect(0, 0, 3, 3);
    spark.generateTexture('cover-spark', 3, 3);
    spark.destroy();

    this.add.particles(0, 0, 'cover-spark', {
      x: { min: 0, max: width },
      y: { min: 0, max: height },
      lifespan: { min: 6000, max: 12000 },
      speedX: { min: -10, max: 10 },
      speedY: { min: -24, max: -5 },
      quantity: 1,
      frequency: 190,
      alpha: { start: 0.62, end: 0 },
      scale: { start: 1, end: 0.45 },
      tint: PARTICLE_COLORS,
      blendMode: 'ADD',
    });

    this.add.particles(0, 0, 'cover-spark', {
      x: { min: -15, max: 45 },
      y: { min: 0, max: height },
      lifespan: { min: 7000, max: 13000 },
      speedX: { min: 22, max: 70 },
      speedY: { min: -9, max: 9 },
      frequency: 420,
      alpha: { start: 0.42, end: 0 },
      scale: { start: 0.8, end: 0.3 },
      tint: 0x6fe8ff,
      blendMode: 'ADD',
    });
  }
}

export function createCoverGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    transparent: true,
    banner: false,
    audio: { noAudio: true },
    render: {
      antialias: false,
      pixelArt: true,
      roundPixels: true,
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: parent.clientWidth || window.innerWidth,
      height: parent.clientHeight || window.innerHeight,
    },
    scene: CoverScene,
  });
}
