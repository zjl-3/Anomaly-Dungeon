import Phaser from 'phaser';
import type { Adventure } from './core/adventure';
import { VIEW_HEIGHT, VIEW_WIDTH } from './core/battle';
import { DungeonScene } from './DungeonScene';

/**
 * 手机横屏多为 19.5:9～20:9。逻辑画布保持 540 的高度，
 * 按设备长边比例扩宽，让横屏时战斗画面铺满屏幕；桌面端仍保持 960×540。
 */
function getLogicalWidth(): number {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  const aspect = Math.max(width, height) / Math.min(width, height);
  return Phaser.Math.Clamp(Math.round(VIEW_HEIGHT * aspect), VIEW_WIDTH, 1440);
}

export function createDungeonGame(parent: HTMLElement, session: Adventure): Phaser.Game {
  const logicalWidth = getLogicalWidth();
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
      width: logicalWidth,
      height: VIEW_HEIGHT,
    },
    scene: [new DungeonScene(session)],
  });
}
