import Phaser from 'phaser';
import type { Adventure } from './core/adventure';
import { VIEW_HEIGHT, VIEW_WIDTH } from './core/battle';
import { DungeonScene } from './DungeonScene';

export function createDungeonGame(parent: HTMLElement, session: Adventure): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#06040d',
    banner: false,
    audio: { noAudio: true },
    render: {
      antialias: false,
      pixelArt: true,
      roundPixels: true,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: VIEW_WIDTH,
      height: VIEW_HEIGHT,
    },
    scene: [new DungeonScene(session)],
  });
}
