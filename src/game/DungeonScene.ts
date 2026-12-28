import Phaser from 'phaser';
import type { Adventure } from './core/adventure';
import {
  ANOMALIES,
  ANOMALY_IDS,
  BOSSES,
  CURSES,
  SPECIALS,
  SYNERGIES,
  THEMES,
  getThemeForRoom,
} from './core/content';
import { gameAudio } from './audio';
import {
  ARENA,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  anomalyLevel,
  bossThresholds,
  specialLevel,
  getActiveSynergies,
  type Battle,
  type EnemyState,
  type FxEvent,
} from './core/battle';

const FONT_FAMILY = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif';

const HERO_ROWS = [
  '....hhhh....',
  '...hhhhhh...',
  '...hkhhkh...',
  '...hhhhhh...',
  '....hhhh....',
  '..cccccccc..',
  '.dccccccccd.',
  '.dccccccccd.',
  '..cccccccc..',
  '...aaaaaa...',
  '...cccccc...',
  '...cc..cc...',
  '...cc..cc...',
  '...bb..bb...',
  '..bbb..bbb..',
] as const;

const HERO_PALETTE: Record<string, string> = {
  h: '#fff0cf',
  k: '#071722',
  c: '#5ed9f4',
  d: '#b2f8ff',
  a: '#ffbd5c',
  b: '#286b91',
};

const HERO_SIDE_ROWS = [
  '....hhhh....',
  '...hhhhhh...',
  '...hhhhkh...',
  '...hhhhhhh..',
  '....hhhhh...',
  '..ccccccc...',
  '.dccccccc...',
  '.dccccccc...',
  '..ccccccc...',
  '...aaaaaa...',
  '...cccccc...',
  '...cc..cc...',
  '..cc....cc..',
  '..bb....bb..',
  '.bbb....bbb.',
] as const;

const SLIME_ROWS = [
  '....qqqqqq....',
  '..qqhhhhhhqq..',
  '.qhhhhhhhhhhq.',
  'qhhhhhhhhhhhhq',
  'hhhEEhhhhEEhhh',
  'hhhEWhhhhEWhhh',
  'hhhEEhhhhEEhhh',
  'qhhhhhhhhhhhhq',
  '.qhhhhhhhhhhq.',
  '..qqqqqqqqqq..',
] as const;

const SLIME_PALETTE: Record<string, string> = {
  q: '#5a3a9e',
  h: '#8c5fd0',
  E: '#ff5eaa',
  W: '#fff3fb',
};

const SHOOTER_ROWS = [
  '....hhhh....',
  '...hhhhhh...',
  '..hhhhhhhh..',
  '..heehheeh..',
  '..hhhhhhhh..',
  '...hhhhhh...',
  '..dddddddd..',
  '.dddddddddd.',
  '.ddddaadddd.',
  '.ddddaadddd.',
  '.dddddddddd.',
  '..dddddddd..',
  '..dd....dd..',
  '..dd....dd..',
  '..ff....ff..',
  '.fff....fff.',
] as const;

const SHOOTER_PALETTE: Record<string, string> = {
  h: '#5f74be',
  e: '#ffc45c',
  d: '#2b2859',
  a: '#ffbd54',
  f: '#7e5bd7',
};

const CHARGER_ROWS = [
  '..h......h..',
  '.hhh....hhh.',
  '..hhhhhhhh..',
  '.hhhhhhhhhh.',
  '.hhEEhhEEhh.',
  'hhhhhhhhhhhh',
  'hhhhhhhhhhhh',
  '.hhhhhhhhhh.',
  '..hh..hh..hh',
  '..ff..ff..ff',
  'fff..ff..ff.',
] as const;

const SPLITTER_PALETTE: Record<string, string> = {
  q: '#2e6a4a',
  h: '#57bd80',
  E: '#ffe36b',
  W: '#fffbe0',
};

const MINION_PALETTE: Record<string, string> = {
  q: '#3d1f5f',
  h: '#7843ad',
  E: '#ff70c0',
  W: '#fff4ff',
};

const TURRET_ROWS = [
  '....hhhhhh....',
  '...hhhhhhhh...',
  '..hhddddddhh..',
  '..hhddEEddhh..',
  '...dddddddd...',
  '....dddddd....',
  '...dddddddd...',
  '..dddddddddd..',
  '..gggggggggg..',
  '..gg..gg..gg..',
  '.gggggggggggg.',
  '..gggggggggg..',
] as const;

const TURRET_PALETTE: Record<string, string> = {
  h: '#8fe7ff',
  d: '#2f5f96',
  E: '#ffe36b',
  g: '#4e6d90',
};

const SHIELD_ROWS = [
  '....hhhh....',
  '...hhhhhh...',
  '..hhhEEhhh..',
  '..hhhEEhhh..',
  '...hhhhhh...',
  '..gggggggg..',
  '.dggggggggd.',
  '.dggggggggd.',
  '..gggggggg..',
  '...aaaaaa...',
  '...gggggg...',
  '...gg..gg...',
  '...gg..gg...',
  '...bb..bb...',
  '..bbb..bbb..',
] as const;

const SHIELD_PALETTE: Record<string, string> = {
  h: '#ffe7a6',
  E: '#4a3115',
  g: '#c89a3c',
  d: '#fff0a0',
  a: '#ffd85a',
  b: '#6d4a1f',
};

const CORE_ROWS = [
  '....hh....',
  '...hhhh...',
  '..hhdhhh..',
  '.hhddddhh.',
  '.hddEEddh.',
  '.hddEEddh.',
  '.hhddddhh.',
  '..hhddhh..',
  '...hhhh...',
  '....hh....',
  '....ff....',
  '...ffff...',
] as const;

const CORE_PALETTE: Record<string, string> = {
  h: '#c5f4ff',
  d: '#62c7ff',
  E: '#ffffff',
  f: '#3465b0',
};

const DARK_HERO_PALETTE: Record<string, string> = {
  h: '#b7afd9',
  k: '#ff5470',
  c: '#3c365a',
  d: '#7770a8',
  a: '#ff5470',
  b: '#1d1a2e',
};

const CHARGER_PALETTE: Record<string, string> = {
  h: '#ff9a52',
  E: '#fff4d0',
  f: '#5a2d18',
};

const CHEST_PALETTE: Record<string, string> = {
  o: '#110a14',
  g: '#d69942',
  y: '#ffd166',
  l: '#ffe7a0',
  b: '#6f3c2f',
  a: '#fff3b5',
};

const CHEST_ROWS = [
  '.....oooooo.....',
  '...ooyyyyyyoo...',
  '..oyyyyyyyyyyo..',
  '.oyyyyyyyyyyyyo.',
  '.oyoggggggggoyo.',
  'oyyobbbbbbbbboyy',
  'oyyobbbbaabbbboy',
  'oyyobbbbaabbbboy',
  'oyyobbbbaabbbboy',
  '.ooobbbbbbbbooo.',
  '...oooooooooo...',
] as const;

const ENEMY_TEXTURE: Record<Exclude<EnemyState['kind'], 'boss'>, string> = {
  patrol: 'enemy-patrol',
  shooter: 'enemy-shooter',
  charger: 'enemy-charger',
  splitter: 'enemy-splitter',
  turret: 'enemy-turret',
  shield: 'enemy-shield',
  minion: 'enemy-minion',
  core: 'enemy-core',
  darkPlayer: 'enemy-dark-player',
};

const PHASE_ROMAN = ['I', 'II', 'III'] as const;
const ARENA_TILE = 32;
const HINT_Y = 520;
const HUD_HEIGHT = 124;
const TOUCH_DASH_Y = 482;
const TOUCH_DASH_RADIUS = 33;

interface PixCell {
  x: number;
  y: number;
  color: string;
}

function getPixCells(rows: readonly string[], palette: Record<string, string>): PixCell[] {
  const cells: PixCell[] = [];
  rows.forEach((row, y) => {
    [...row].forEach((character, x) => {
      if (character !== '.' && palette[character]) {
        cells.push({ x, y, color: palette[character] });
      }
    });
  });
  return cells;
}

function createSpriteTexture(
  scene: Phaser.Scene,
  key: string,
  rows: readonly string[],
  palette: Record<string, string>,
  scale: number,
): void {
  const width = (rows[0].length + 2) * scale;
  const height = (rows.length + 2) * scale;
  const graphics = scene.make.graphics({}, false);
  const cells = getPixCells(rows, palette);

  graphics.fillStyle(0x080510, 1);
  for (const cell of cells) {
    graphics.fillRect(cell.x * scale, cell.y * scale, 3 * scale, 3 * scale);
  }
  for (const cell of cells) {
    graphics.fillStyle(Phaser.Display.Color.HexStringToColor(cell.color).color, 1);
    graphics.fillRect((cell.x + 1) * scale, (cell.y + 1) * scale, scale, scale);
  }

  graphics.generateTexture(key, width, height);
  graphics.destroy();
}

function createAbyssBossTexture(scene: Phaser.Scene, key: string, phase: 1 | 2 | 3): void {
  const graphics = scene.make.graphics({}, false);
  const unit = 4;
  const box = (x: number, y: number, width: number, height: number, color: number) => {
    graphics.fillStyle(color, 1).fillRect(x * unit, y * unit, width * unit, height * unit);
  };
  const mirror = (x: number, y: number, width: number, height: number, color: number) => {
    box(x, y, width, height, color);
    box(28 - x - width, y, width, height, color);
  };

  const outline = 0x090411;
  const body = phase === 1 ? 0x2c1844 : phase === 2 ? 0x421d4c : 0x58224e;
  const bodyLight = phase === 1 ? 0x482b66 : phase === 2 ? 0x70345e : 0x8a3b58;
  const horn = phase === 1 ? 0x5b3a7e : phase === 2 ? 0x87467f : 0xb05a66;
  const hornLight = phase === 1 ? 0x7c54a0 : phase === 2 ? 0xb4698b : 0xe48a69;
  const eye = phase === 1 ? 0xff69b6 : phase === 2 ? 0xff8961 : 0xfff0a0;
  const eyeDim = phase === 1 ? 0xa54181 : phase === 2 ? 0xc96b55 : 0xd5a552;
  const core = 0x13091f;
  const crack = phase === 1 ? 0x9d4e9e : phase === 2 ? 0xff8c61 : 0xffdd70;

  // 背后的尖角与暗影
  mirror(7, 6, 3, 5, outline);
  mirror(5, 4, 3, 5, outline);
  mirror(4, 1, 3, 5, outline);
  if (phase >= 2) {
    mirror(3, 0, 2, 5, outline);
    mirror(9, 2, 2, 4, outline);
  }
  if (phase === 3) {
    mirror(2, 2, 2, 4, eyeDim);
    mirror(7, 0, 2, 4, eyeDim);
    mirror(11, 0, 2, 4, eyeDim);
  }

  // 躯干轮廓
  box(8, 7, 12, 4, outline);
  box(5, 10, 18, 4, outline);
  box(3, 14, 22, 8, outline);
  box(5, 22, 18, 4, outline);
  box(8, 26, 12, 2, outline);
  mirror(1, 16, 4, 7, outline);
  mirror(23, 16, 4, 7, outline);

  // 尖角
  mirror(8, 7, 2, 4, horn);
  mirror(6, 5, 2, 4, horn);
  mirror(5, 2, 2, 4, horn);
  if (phase >= 2) {
    mirror(4, 1, 2, 4, horn);
    mirror(9, 3, 2, 4, hornLight);
  }
  if (phase === 3) {
    mirror(3, 3, 2, 3, hornLight);
    mirror(7, 1, 2, 3, hornLight);
  }

  // 兜帽与身体
  box(9, 8, 10, 3, body);
  box(6, 11, 16, 3, body);
  box(4, 15, 20, 7, body);
  box(6, 22, 16, 4, body);
  box(9, 25, 10, 2, body);
  mirror(2, 17, 3, 5, body);
  box(6, 15, 3, 5, bodyLight);
  box(8, 22, 7, 2, bodyLight);
  box(17, 20, 3, 5, bodyLight);
  box(12, 10, 4, 2, bodyLight);
  box(12, 16, 4, 6, core);

  // 眼睛与面部
  mirror(8, 13, 4, 3, eye);
  mirror(9, 14, 2, 2, eyeDim);
  box(13, 18, 2, 2, crack);
  if (phase >= 2) {
    mirror(8, 12, 4, 2, eye);
    box(13, 15, 2, 4, eye);
    box(14, 16, 1, 2, eyeDim);
    mirror(10, 16, 1, 4, crack);
    mirror(12, 19, 1, 2, crack);
  }
  if (phase === 3) {
    mirror(8, 13, 5, 2, eye);
    box(13, 13, 2, 5, eye);
    box(14, 14, 1, 3, eyeDim);
    mirror(9, 18, 1, 4, crack);
    mirror(15, 20, 1, 3, crack);
    box(13, 20, 2, 3, crack);
    mirror(6, 10, 1, 3, eyeDim);
  }

  // 裂纹和肩部光
  if (phase >= 2) {
    mirror(6, 18, 1, 3, crack);
    mirror(18, 16, 1, 3, crack);
  }
  if (phase === 3) {
    mirror(4, 14, 2, 1, eyeDim);
    mirror(22, 14, 2, 1, eyeDim);
    mirror(3, 22, 2, 2, eyeDim);
  }

  // 底部触须
  const tentacle = phase === 1 ? bodyLight : phase === 2 ? 0x7c3a6a : 0xb04e5c;
  mirror(6, 27, 3, 1, tentacle);
  mirror(12, 28, 2, 1, tentacle);
  mirror(4, 29, 2, 1, tentacle);

  graphics.generateTexture(key, 112, 120);
  graphics.destroy();
}

function createVoidBossTexture(scene: Phaser.Scene, key: string, phase: 1 | 2 | 3): void {
  const graphics = scene.make.graphics({}, false);
  const unit = 4;
  const box = (x: number, y: number, width: number, height: number, color: number) =>
    graphics.fillStyle(color, 1).fillRect(x * unit, y * unit, width * unit, height * unit);
  const mirror = (x: number, y: number, width: number, height: number, color: number) => {
    box(x, y, width, height, color);
    box(28 - x - width, y, width, height, color);
  };
  const outline = 0x05061a;
  const body = phase === 1 ? 0x151b4a : phase === 2 ? 0x241a60 : 0x351a70;
  const light = phase === 1 ? 0x303f82 : phase === 2 ? 0x4c3ca0 : 0x6c4dc4;
  const eye = phase === 1 ? 0x6ee7ff : phase === 2 ? 0xff8ce6 : 0xffffff;
  const eyeDim = phase === 1 ? 0x2b8fc9 : phase === 2 ? 0xbc4fa8 : 0xffdf8a;
  const accent = phase === 1 ? 0x7d8aff : phase === 2 ? 0x9b6aff : 0xffa65c;
  const core = 0x05061a;

  box(10, 5, 8, 4, outline);
  box(7, 8, 14, 5, outline);
  box(5, 12, 18, 10, outline);
  box(7, 22, 14, 5, outline);
  box(10, 27, 8, 2, outline);
  box(11, 6, 6, 2, body);
  box(8, 9, 12, 4, body);
  box(6, 13, 16, 8, body);
  box(8, 21, 12, 4, body);
  box(11, 25, 6, 2, body);
  box(7, 13, 3, 6, light);
  box(19, 15, 2, 5, light);
  box(12, 21, 4, 2, light);
  box(11, 11, 6, 6, eye);
  box(12, 12, 4, 4, eyeDim);
  box(13, 12, 2, 3, core);
  box(13, 14, 2, 1, eye);
  mirror(3, 14, 2, 2, accent);
  mirror(2, 20, 2, 2, accent);
  if (phase >= 2) {
    mirror(8, 15, 2, 2, eye);
    mirror(19, 9, 2, 2, accent);
    box(10, 23, 8, 1, eyeDim);
  }
  if (phase === 3) {
    mirror(4, 9, 2, 2, eye);
    mirror(18, 6, 2, 2, accent);
    box(9, 21, 10, 2, eyeDim);
    mirror(7, 28, 3, 1, light);
  }
  mirror(7, 29, 3, 1, light);
  box(13, 29, 2, 1, light);
  graphics.generateTexture(key, 112, 120);
  graphics.destroy();
}

function createChaosBossTexture(scene: Phaser.Scene, key: string, phase: 1 | 2 | 3): void {
  const graphics = scene.make.graphics({}, false);
  const unit = 4;
  const box = (x: number, y: number, width: number, height: number, color: number) =>
    graphics.fillStyle(color, 1).fillRect(x * unit, y * unit, width * unit, height * unit);
  const mirror = (x: number, y: number, width: number, height: number, color: number) => {
    box(x, y, width, height, color);
    box(28 - x - width, y, width, height, color);
  };
  const outline = 0x140709;
  const body = phase === 1 ? 0x5b2a15 : phase === 2 ? 0x7a3118 : 0xa13a1b;
  const light = phase === 1 ? 0x9a5220 : phase === 2 ? 0xc2662a : 0xe98a3b;
  const eye = phase === 1 ? 0xffd166 : phase === 2 ? 0xffbc54 : 0xfff3c4;
  const accent = phase === 1 ? 0xff6a2b : phase === 2 ? 0xff9a3d : 0xffe07a;
  const core = 0x1a0c08;

  mirror(4, 5, 3, 5, outline);
  mirror(4, 15, 3, 4, outline);
  box(8, 4, 12, 3, outline);
  box(6, 7, 16, 17, outline);
  box(8, 24, 12, 3, outline);
  if (phase >= 2) {
    mirror(2, 9, 3, 3, light);
    mirror(6, 2, 3, 3, outline);
  }
  if (phase === 3) {
    mirror(1, 17, 3, 3, eye);
    mirror(8, 1, 2, 2, eye);
  }
  box(9, 8, 10, 13, body);
  box(7, 10, 14, 8, body);
  box(9, 21, 10, 3, body);
  box(8, 10, 3, 6, light);
  box(18, 13, 3, 6, light);
  box(11, 21, 6, 2, light);
  box(10, 11, 8, 4, outline);
  box(11, 12, 6, 4, eye);
  box(12, 13, 4, 2, core);
  box(13, 13, 2, 2, accent);
  box(10, 17, 8, 2, light);
  if (phase >= 2) {
    box(9, 16, 2, 5, accent);
    box(17, 16, 2, 5, accent);
    box(12, 19, 4, 2, outline);
  }
  if (phase === 3) {
    box(8, 18, 12, 2, accent);
    box(12, 9, 4, 1, eye);
    mirror(5, 22, 2, 2, accent);
  }
  mirror(12, 27, 2, 2, outline);
  graphics.generateTexture(key, 112, 120);
  graphics.destroy();
}

function createNightBossTexture(scene: Phaser.Scene, key: string, phase: 1 | 2 | 3): void {
  const graphics = scene.make.graphics({}, false);
  const unit = 4;
  const box = (x: number, y: number, width: number, height: number, color: number) =>
    graphics.fillStyle(color, 1).fillRect(x * unit, y * unit, width * unit, height * unit);
  const mirror = (x: number, y: number, width: number, height: number, color: number) => {
    box(x, y, width, height, color);
    box(28 - x - width, y, width, height, color);
  };
  const outline = 0x050a17;
  const body = phase === 1 ? 0x1b3652 : phase === 2 ? 0x24496c : 0x2e6087;
  const light = phase === 1 ? 0x3f7197 : phase === 2 ? 0x5b98bd : 0x87c9e8;
  const eye = phase === 1 ? 0xcdf4ff : phase === 2 ? 0xffffff : 0x9a7dff;
  const accent = phase === 1 ? 0x9bdcff : phase === 2 ? 0xd7f7ff : 0xffe28a;
  // 月牙与尖刺
  mirror(7, 1, 3, 4, phase === 3 ? eye : accent);
  mirror(5, 4, 2, 3, phase === 3 ? eye : accent);
  mirror(8, 7, 3, 3, light);
  if (phase >= 2) {
    mirror(3, 9, 2, 4, accent);
  }
  if (phase === 3) {
    mirror(2, 5, 2, 4, eye);
    mirror(9, 0, 2, 3, accent);
  }

  // 兜帽与长袍
  box(11, 6, 6, 3, outline);
  box(8, 9, 12, 5, outline);
  box(6, 14, 16, 9, outline);
  box(8, 23, 12, 5, outline);
  box(11, 28, 6, 2, outline);
  box(12, 7, 4, 2, body);
  box(9, 10, 10, 4, body);
  box(7, 15, 14, 7, body);
  box(9, 22, 10, 4, body);
  box(11, 26, 6, 2, body);
  box(8, 15, 3, 6, light);
  box(18, 18, 2, 4, light);
  box(11, 21, 6, 2, light);
  mirror(10, 13, 3, 2, eye);
  box(13, 18, 2, 2, accent);
  if (phase >= 2) {
    mirror(9, 18, 2, 2, eye);
    box(13, 24, 2, 2, accent);
    mirror(5, 21, 2, 3, light);
  }
  if (phase === 3) {
    mirror(8, 12, 2, 2, accent);
    mirror(7, 27, 4, 1, light);
    box(12, 14, 4, 1, eye);
  }
  graphics.generateTexture(key, 112, 120);
  graphics.destroy();
}

function createNamelessBossTexture(scene: Phaser.Scene, key: string, phase: 1 | 2 | 3): void {
  const graphics = scene.make.graphics({}, false);
  const unit = 4;
  const box = (x: number, y: number, width: number, height: number, color: number) =>
    graphics.fillStyle(color, 1).fillRect(x * unit, y * unit, width * unit, height * unit);
  const mirror = (x: number, y: number, width: number, height: number, color: number) => {
    box(x, y, width, height, color);
    box(28 - x - width, y, width, height, color);
  };
  const outline = 0x050507;
  const body = phase === 1 ? 0x2a2a32 : phase === 2 ? 0x3d3d48 : 0x565664;
  const light = phase === 1 ? 0x6a6a7e : phase === 2 ? 0x8f8fa8 : 0xc2c2d8;
  const eye = phase === 1 ? 0xffffff : phase === 2 ? 0xf2f2ff : 0xffe7a1;
  const accent = 0xe4e4f2;
  const core = 0x0b0b10;

  // 残影 / 外框
  if (phase >= 2) {
    mirror(4, 13, 2, 9, light);
    mirror(5, 5, 2, 5, phase === 3 ? eye : light);
  }
  if (phase === 3) {
    mirror(2, 16, 2, 5, accent);
    mirror(6, 2, 2, 5, eye);
  }
  // 长袍
  box(11, 4, 6, 4, outline);
  box(8, 8, 12, 5, outline);
  box(6, 12, 16, 10, outline);
  box(8, 22, 12, 5, outline);
  box(11, 27, 6, 2, outline);
  box(12, 5, 4, 2, body);
  box(9, 9, 10, 4, body);
  box(7, 13, 14, 8, body);
  box(9, 21, 10, 4, body);
  box(12, 25, 4, 2, body);
  box(8, 13, 3, 6, light);
  box(18, 17, 2, 5, light);
  box(12, 20, 4, 2, light);
  box(11, 6, 6, 4, accent);
  box(12, 7, 2, 2, core);
  box(16, 7, 1, 2, core);
  box(13, 8, 2, 1, core);
  mirror(9, 14, 3, 2, eye);
  box(13, 18, 2, 3, core);
  if (phase >= 2) {
    mirror(8, 17, 2, 2, accent);
    box(13, 15, 2, 2, core);
    mirror(10, 21, 1, 4, light);
  }
  if (phase === 3) {
    mirror(8, 12, 2, 2, accent);
    box(12, 22, 4, 2, eye);
    mirror(3, 23, 2, 2, accent);
  }
  graphics.generateTexture(key, 112, 120);
  graphics.destroy();
}

function createUiTextures(scene: Phaser.Scene): void {
  const orb = scene.make.graphics({}, false);
  orb.fillStyle(0xffffff, 1);
  orb.fillRect(0, 0, 10, 10);
  orb.fillStyle(0xffffff, 0.65);
  orb.fillRect(2, 2, 3, 3);
  orb.generateTexture('orb', 10, 10);
  orb.destroy();

  const spark = scene.make.graphics({}, false);
  spark.fillStyle(0xffffff, 1);
  spark.fillRect(0, 0, 3, 3);
  spark.generateTexture('spark', 3, 3);
  spark.destroy();

  const mine = scene.make.graphics({}, false);
  mine.fillStyle(0x0a0612, 1).fillRect(2, 2, 16, 16);
  mine.fillStyle(0x3c2354, 1).fillRect(4, 4, 12, 12);
  mine.fillStyle(0xff82c8, 1).fillRect(7, 7, 6, 6);
  mine.fillStyle(0xffeeaa, 1).fillRect(9, 9, 2, 2);
  mine.generateTexture('mine', 20, 20);
  mine.destroy();
}

export class DungeonScene extends Phaser.Scene {
  private readonly session: Adventure;

  private viewWidth = VIEW_WIDTH;
  private viewOffsetX = 0;
  private hero!: Phaser.GameObjects.Image;
  private backdrop!: Phaser.GameObjects.Graphics;
  private trailGraphics!: Phaser.GameObjects.Graphics;
  private stateGraphics!: Phaser.GameObjects.Graphics;
  private worldUiGraphics!: Phaser.GameObjects.Graphics;
  private hudGraphics!: Phaser.GameObjects.Graphics;
  private joystickGraphics!: Phaser.GameObjects.Graphics;
  private sparkEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;

  private roomText!: Phaser.GameObjects.Text;
  private buildText!: Phaser.GameObjects.Text;
  private bossNameText!: Phaser.GameObjects.Text;
  private bossHpText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private shieldText!: Phaser.GameObjects.Text;
  private dashButtonText!: Phaser.GameObjects.Text;

  private enemySprites = new Map<number, Phaser.GameObjects.Image>();
  private bulletSprites = new Map<number, Phaser.GameObjects.Image>();
  private mineSprites = new Map<number, Phaser.GameObjects.Image>();
  private chestSprite: Phaser.GameObjects.Image | null = null;
  private chestTween: Phaser.Tweens.Tween | null = null;

  private cursorKeys?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW?: Phaser.Input.Keyboard.Key;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyS?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private keyE?: Phaser.Input.Keyboard.Key;
  private keyEnter?: Phaser.Input.Keyboard.Key;

  private renderedBattle: Battle | null = null;
  private heroLookX = 1;
  private trailSequence = 0;
  private lastTrailAt = -1;
  private trailPoints: Array<{
    x: number;
    y: number;
    life: number;
    maxLife: number;
    color: number;
  }> = [];
  private joyPointerId: number | null = null;
  private joyOriginX = 0;
  private joyOriginY = 0;
  private joyX = 0;
  private joyY = 0;
  private touchHint = false;
  private destroyed = false;
  constructor(session: Adventure) {
    super('dungeon');
    this.session = session;
  }

  create(): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.touchHint = Boolean(this.sys.game.device.input.touch);
    this.viewWidth = this.scale.width;
    this.viewOffsetX = Math.max(0, (this.viewWidth - VIEW_WIDTH) / 2);

    createSpriteTexture(this, 'hero-front', HERO_ROWS, HERO_PALETTE, 3);
    createSpriteTexture(this, 'hero-side', HERO_SIDE_ROWS, HERO_PALETTE, 3);
    createSpriteTexture(this, 'enemy-patrol', SLIME_ROWS, SLIME_PALETTE, 3);
    createSpriteTexture(this, 'enemy-shooter', SHOOTER_ROWS, SHOOTER_PALETTE, 3);
    createSpriteTexture(this, 'enemy-charger', CHARGER_ROWS, CHARGER_PALETTE, 3);
    createSpriteTexture(this, 'enemy-splitter', SLIME_ROWS, SPLITTER_PALETTE, 3);
    createSpriteTexture(this, 'enemy-turret', TURRET_ROWS, TURRET_PALETTE, 3);
    createSpriteTexture(this, 'enemy-shield', SHIELD_ROWS, SHIELD_PALETTE, 3);
    createSpriteTexture(this, 'enemy-minion', SLIME_ROWS, MINION_PALETTE, 2);
    createSpriteTexture(this, 'enemy-core', CORE_ROWS, CORE_PALETTE, 3);
    createSpriteTexture(this, 'enemy-dark-player', HERO_ROWS, DARK_HERO_PALETTE, 3);
    createSpriteTexture(this, 'chest', CHEST_ROWS, CHEST_PALETTE, 3);
    createAbyssBossTexture(this, 'boss-abyss-1', 1);
    createAbyssBossTexture(this, 'boss-abyss-2', 2);
    createAbyssBossTexture(this, 'boss-abyss-3', 3);
    createVoidBossTexture(this, 'boss-void-1', 1);
    createVoidBossTexture(this, 'boss-void-2', 2);
    createVoidBossTexture(this, 'boss-void-3', 3);
    createChaosBossTexture(this, 'boss-chaos-1', 1);
    createChaosBossTexture(this, 'boss-chaos-2', 2);
    createChaosBossTexture(this, 'boss-chaos-3', 3);
    createNightBossTexture(this, 'boss-night-1', 1);
    createNightBossTexture(this, 'boss-night-2', 2);
    createNightBossTexture(this, 'boss-night-3', 3);
    createNamelessBossTexture(this, 'boss-nameless-1', 1);
    createNamelessBossTexture(this, 'boss-nameless-2', 2);
    createNamelessBossTexture(this, 'boss-nameless-3', 3);
    createUiTextures(this);

    this.cameras.main.setBackgroundColor('#06040d');
    this.cameras.main.setScroll(-this.viewOffsetX, 0);
    this.backdrop = this.add.graphics().setDepth(-10);
    this.trailGraphics = this.add.graphics().setDepth(4);
    this.stateGraphics = this.add.graphics().setDepth(5);
    this.worldUiGraphics = this.add.graphics().setDepth(90);
    this.hudGraphics = this.add.graphics().setDepth(100);
    this.joystickGraphics = this.add.graphics().setDepth(110);
    this.hudGraphics.setScrollFactor(0);
    this.joystickGraphics.setScrollFactor(0);
    this.hero = this.add.image(0, 0, 'hero-front').setDepth(20).setVisible(false);

    this.sparkEmitter = this.add.particles(0, 0, 'spark', {
      emitting: false,
      lifespan: { min: 160, max: 420 },
      speed: { min: 35, max: 185 },
      scale: { start: 1.6, end: 0 },
      alpha: { start: 1, end: 0 },
      gravityY: 120,
      blendMode: 'ADD',
    });
    this.sparkEmitter.setDepth(60);

    this.createHud();
    this.setupInput();
    this.hero.setVisible(false);
  }

  private createHud(): void {
    const base = {
      fontFamily: FONT_FAMILY,
      color: '#f0edff',
      stroke: '#07050d',
      strokeThickness: 4,
    };

    this.roomText = this.add
      .text(this.viewWidth / 2, 10, '', {
        ...base,
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f5e5ba',
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(101);

    this.buildText = this.add
      .text(this.viewWidth - 54, 14, '', {
        ...base,
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        color: '#d4c7ef',
        lineSpacing: 2,
        align: 'right',
        wordWrap: {
          width: Math.min(340, Math.max(240, this.viewWidth - 720)),
          useAdvancedWrap: true,
        },
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(101);

    this.bossNameText = this.add
      .text(this.viewWidth / 2, 35, '', {
        ...base,
        fontSize: '14px',
        color: '#ffd6e8',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(101)
      .setVisible(false);

    this.bossHpText = this.add
      .text(this.viewWidth / 2, 61, '', {
        ...base,
        fontSize: '11px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(101)
      .setVisible(false);

    this.hintText = this.add
      .text(this.viewWidth / 2, HINT_Y, '', {
        ...base,
        fontSize: '12px',
        color: '#aaa2c2',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(101);

    this.shieldText = this.add
      .text(186, 49, '', {
        ...base,
        fontSize: '13px',
        color: '#7de8ff',
        strokeThickness: 3,
      })
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(101);

    this.dashButtonText = this.add
      .text(this.viewWidth - 36, TOUCH_DASH_Y, '冲', {
        ...base,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffd166',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(111)
      .setVisible(false);

    this.add
      .text(24, 7, '生命', {
        ...base,
        fontSize: '11px',
        color: '#b3a8cb',
        strokeThickness: 2,
      })
      .setScrollFactor(0)
      .setDepth(101);
    this.add
      .text(24, 49, '冲刺', {
        ...base,
        fontSize: '11px',
        color: '#b3a8cb',
        strokeThickness: 2,
      })
      .setScrollFactor(0)
      .setDepth(101);
  }

  private setupInput(): void {
    const keyboard = this.input.keyboard;
    if (keyboard) {
      this.cursorKeys = keyboard.createCursorKeys();
      this.keyW = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyA = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyS = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.keyD = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keyE = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.keyEnter = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
      keyboard.addCapture([
        Phaser.Input.Keyboard.KeyCodes.SPACE,
        Phaser.Input.Keyboard.KeyCodes.UP,
        Phaser.Input.Keyboard.KeyCodes.DOWN,
        Phaser.Input.Keyboard.KeyCodes.LEFT,
        Phaser.Input.Keyboard.KeyCodes.RIGHT,
      ]);
    }

    this.input.addPointer(2);
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.on('pointerupoutside', this.handlePointerUp, this);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.session.phase === 'chest') {
      if (this.session.openChest()) gameAudio.trigger('chest');
      return;
    }
    if (this.session.phase !== 'playing') return;

    if (pointer.wasTouch) {
      if (pointer.x < this.viewWidth * 0.5) {
        if (this.joyPointerId === null) {
          this.joyPointerId = pointer.id;
          this.joyOriginX = pointer.x;
          this.joyOriginY = pointer.y;
          this.joyX = 0;
          this.joyY = 0;
        }
      } else {
        if (this.session.tryDash()) gameAudio.trigger('dash');
      }
      return;
    }

    if (pointer.button === 0) {
      if (this.session.tryDashToward(pointer.worldX, pointer.worldY)) {
        gameAudio.trigger('dash');
      }
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.joyPointerId) return;
    const dx = pointer.x - this.joyOriginX;
    const dy = pointer.y - this.joyOriginY;
    const length = Math.hypot(dx, dy);
    if (length < 3) {
      this.joyX = 0;
      this.joyY = 0;
      return;
    }
    const clamped = Math.min(length, 58) / 58;
    this.joyX = (dx / length) * clamped;
    this.joyY = (dy / length) * clamped;
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.joyPointerId) return;
    this.joyPointerId = null;
    this.joyX = 0;
    this.joyY = 0;
  }

  private handleShutdown(): void {
    this.destroyed = true;
    this.enemySprites.clear();
    this.bulletSprites.clear();
    this.mineSprites.clear();
  }

  update(_time: number, delta: number): void {
    if (this.destroyed) return;
    const dt = Math.min(delta / 1000, 0.05);
    const session = this.session;
    const battle = session.battle;
    const canControl = session.phase === 'playing' || session.phase === 'chest';

    if (canControl) {
      this.applyKeyboardAndJoystickInput(battle);
    } else {
      this.resetJoystick();
    }

    if (session.phase === 'playing' || session.phase === 'chest') {
      session.update(dt);
    }

    const currentBattle = session.battle;

    if (currentBattle !== this.renderedBattle) {
      this.clearRoomObjects();
      this.renderedBattle = currentBattle;
      if (currentBattle) {
        this.drawArena(currentBattle);
      }
    }

    if (!currentBattle) {
      this.clearRoomVisuals();
      return;
    }
    const boss = currentBattle.enemies.find((enemy) => enemy.kind === 'boss');
    gameAudio.setScene(
      getThemeForRoom(currentBattle.room),
      currentBattle.room % 5 === 0,
      boss?.phase ?? 1,
    );

    this.processFx(currentBattle);
    this.syncActors(currentBattle);
    this.updateTrail(currentBattle, dt);
    this.drawWorldState(currentBattle);
    this.updateHud(currentBattle);
    this.drawJoystick();
  }

  private applyKeyboardAndJoystickInput(battle: Battle | null): void {
    const keyboardMoveX =
      (this.cursorKeys?.right.isDown || this.keyD?.isDown ? 1 : 0) -
      (this.cursorKeys?.left.isDown || this.keyA?.isDown ? 1 : 0);
    const keyboardMoveY =
      (this.cursorKeys?.down.isDown || this.keyS?.isDown ? 1 : 0) -
      (this.cursorKeys?.up.isDown || this.keyW?.isDown ? 1 : 0);

    let moveX = keyboardMoveX;
    let moveY = keyboardMoveY;
    if (this.joyPointerId !== null) {
      moveX = this.joyX;
      moveY = this.joyY;
    }
    this.session.setMoveInput(moveX, moveY);

    const space = this.cursorKeys?.space;
    const dashPressed = space ? Phaser.Input.Keyboard.JustDown(space) : false;
    if (dashPressed) {
      if (this.session.phase === 'playing') {
        if (this.session.tryDash()) gameAudio.trigger('dash');
      } else if (this.session.phase === 'chest') {
        if (this.session.openChest()) gameAudio.trigger('chest');
      }
    }

    const interactPressed =
      (this.keyE ? Phaser.Input.Keyboard.JustDown(this.keyE) : false) ||
      (this.keyEnter ? Phaser.Input.Keyboard.JustDown(this.keyEnter) : false);
    if (interactPressed && this.session.phase === 'chest') {
      if (this.session.openChest()) gameAudio.trigger('chest');
    }

    void battle;
  }

  private resetJoystick(): void {
    this.joyPointerId = null;
    this.joyX = 0;
    this.joyY = 0;
  }

  private drawArena(battle: Battle): void {
    const g = this.backdrop;
    g.clear();
    const bossRoom = battle.room % 5 === 0;
    const themeId = getThemeForRoom(battle.room);
    const theme = THEMES[themeId];
    const palette = bossRoom ? theme.boss : theme.normal;
    const color = (hex: string): number => Phaser.Display.Color.HexStringToColor(hex).color;
    const wallA = color(palette.wallA);
    const wallB = color(palette.wallB);
    const wallEdge = color(palette.wallEdge);
    const floorA = color(palette.floorA);
    const floorB = color(palette.floorB);
    const accent = color(palette.accent);
    const glow = color(palette.glow);
    const tile = ARENA_TILE;
    const cols = Math.round(ARENA.width / tile);
    const rows = Math.round(ARENA.height / tile);
    const extraCols = Math.ceil(this.viewOffsetX / tile);

    g.fillStyle(floorB, 1).fillRect(-this.viewOffsetX, 0, this.viewWidth, VIEW_HEIGHT);

    // subtle floor grid and border
    for (let gy = 0; gy < rows; gy += 1) {
      for (let gx = -extraCols; gx < cols + extraCols; gx += 1) {
        const px = ARENA.x + gx * tile;
        const py = ARENA.y + gy * tile;
        if (gx < 0 || gx >= cols) {
          g.fillStyle((Math.abs(gx) + gy) % 2 === 0 ? wallB : 0x090611, 1);
          g.fillRect(px, py, tile, tile);
          g.fillStyle(0x07050d, 0.45);
          g.fillRect(px + tile - 1, py, 1, tile);
          g.fillRect(px, py + tile - 1, tile, 1);
          if ((Math.abs(gx) * 7 + gy * 11) % 23 === 0) {
            g.fillStyle(accent, 0.22);
            g.fillRect(px + 8, py + 12, 8, 2);
            g.fillRect(px + 19, py + 20, 3, 3);
          }
          continue;
        }
        const isBorder = gy === 0 || gy === rows - 1 || gx === 0 || gx === cols - 1;
        if (isBorder) {
          g.fillStyle((gx + gy) % 2 === 0 ? wallA : wallB, 1);
          g.fillRect(px, py, tile, tile);
          g.fillStyle(wallEdge, 0.55);
          g.fillRect(px, py, tile, 3);
          g.fillStyle(0x090611, 0.5);
          g.fillRect(px, py + tile - 3, tile, 3);
          if ((gx + gy) % 4 === 0) {
            g.fillStyle(accent, 0.38);
            g.fillRect(px + 10, py + 14, 4, 4);
            g.fillRect(px + 19, py + 19, 3, 3);
          }
        } else {
          g.fillStyle((gx + gy) % 2 === 0 ? floorA : floorB, 1);
          g.fillRect(px, py, tile, tile);
          g.fillStyle(0x0d0915, 0.32);
          g.fillRect(px + tile - 1, py, 1, tile);
          g.fillRect(px, py + tile - 1, tile, 1);
          if ((gx * 7 + gy * 11) % 13 === 0) {
            g.fillStyle(accent, bossRoom ? 0.45 : 0.22);
            g.fillRect(px + 6, py + 9, 10, 2);
            g.fillRect(px + 13, py + 11, 5, 2);
            g.fillRect(px + 18, py + 9, 2, 4);
          }
          if ((gx * 5 + gy * 3) % 17 === 0) {
            g.fillStyle(accent, bossRoom ? 0.55 : 0.25);
            g.fillRect(px + 23, py + 23, 3, 3);
          }
        }
      }
    }

    g.lineStyle(2, accent, 0.85);
    g.strokeRect(
      ARENA.left - 2,
      ARENA.top - 2,
      ARENA.right - ARENA.left + 4,
      ARENA.bottom - ARENA.top + 4,
    );

    // four wall sconces
    const torches = [160, 328, 632, 800];
    for (const x of torches) {
      g.fillStyle(glow, 0.2).fillCircle(x, ARENA.y + 16, 26);
      g.fillStyle(glow, 0.8).fillRect(x - 4, ARENA.y + 2, 8, 10);
      g.fillStyle(0xfff4d9, 0.92).fillRect(x - 2, ARENA.y + 6, 4, 9);
      g.fillStyle(0x392b50, 1).fillRect(x - 8, ARENA.y + 14, 16, 4);
      g.fillStyle(0x151022, 1).fillRect(x - 4, ARENA.y + 18, 8, 12);
    }

    // floor-side torches for a warm floor edge
    for (const x of [ARENA.left + 20, ARENA.right - 20]) {
      g.fillStyle(glow, 0.16).fillCircle(x, ARENA.bottom - 14, 24);
      g.fillStyle(accent, 0.9).fillRect(x - 4, ARENA.bottom - 18, 8, 10);
      g.fillStyle(glow, 0.85).fillRect(x - 2, ARENA.bottom - 15, 4, 8);
    }

    if (themeId === 'starfall') {
      for (let index = 0; index < 34; index += 1) {
        const x =
          ARENA.left + 20 + ((index * 137 + battle.room * 31) % (ARENA.right - ARENA.left - 40));
        const y = ARENA.top + 18 + ((index * 79 + battle.room * 17) % 300);
        g.fillStyle(index % 3 === 0 ? glow : accent, 0.18 + (index % 4) * 0.08);
        g.fillRect(x, y, index % 5 === 0 ? 3 : 2, index % 5 === 0 ? 3 : 2);
      }
      g.lineStyle(1, accent, 0.16);
      g.strokeCircle(ARENA.centerX, ARENA.centerY, 138);
      g.strokeCircle(ARENA.centerX, ARENA.centerY, 196);
    } else if (themeId === 'forge') {
      for (let index = 0; index < 16; index += 1) {
        const x = ARENA.left + 24 + ((index * 97 + battle.room * 11) % 760);
        const y = ARENA.bottom - 15 - ((index * 37) % 42);
        g.fillStyle(index % 2 === 0 ? glow : accent, 0.2 + (index % 3) * 0.1);
        g.fillRect(x, y, 3 + (index % 3), 3 + (index % 2));
      }
      g.lineStyle(2, accent, 0.2);
      g.strokeCircle(ARENA.left + 70, ARENA.bottom - 66, 30);
      g.strokeCircle(ARENA.right - 70, ARENA.top + 62, 24);
      g.lineStyle(3, accent, 0.14);
      g.strokeCircle(ARENA.left + 70, ARENA.bottom - 66, 15);
    } else if (themeId === 'moon') {
      g.fillStyle(glow, 0.16).fillCircle(ARENA.centerX, 112, 32);
      g.fillStyle(accent, 0.78).fillCircle(ARENA.centerX, 112, 21);
      g.fillStyle(floorB, 1).fillCircle(ARENA.centerX + 11, 105, 19);
      for (let index = 0; index < 13; index += 1) {
        const x = ARENA.left + 28 + ((index * 113 + battle.room * 19) % 760);
        const y = ARENA.top + 20 + ((index * 67) % 300);
        g.fillStyle(glow, 0.2);
        g.fillRect(x, y, 2, 2);
      }
    } else if (themeId === 'blank') {
      g.lineStyle(1, accent, 0.14);
      for (let index = 0; index < 5; index += 1) {
        g.strokeRect(
          ARENA.centerX - 60 - index * 24,
          ARENA.centerY - 32 - index * 12,
          120 + index * 48,
          64 + index * 24,
        );
      }
    }

    // corners
    g.fillStyle(0x0b0815, 1);
    g.fillRect(0, ARENA.y, ARENA.x, VIEW_HEIGHT - ARENA.y);
    g.fillRect(
      ARENA.x + ARENA.width,
      ARENA.y,
      VIEW_WIDTH - ARENA.x - ARENA.width,
      VIEW_HEIGHT - ARENA.y,
    );
  }

  private clearRoomObjects(): void {
    for (const sprite of this.enemySprites.values()) sprite.destroy();
    for (const sprite of this.bulletSprites.values()) sprite.destroy();
    for (const sprite of this.mineSprites.values()) sprite.destroy();
    this.enemySprites.clear();
    this.bulletSprites.clear();
    this.mineSprites.clear();
    this.trailSequence = 0;
    this.lastTrailAt = -1;
    this.trailPoints = [];
    this.trailGraphics.clear();
    this.stateGraphics.clear();
    this.worldUiGraphics.clear();
    this.heroLookX = 1;
    if (this.chestTween) {
      this.chestTween.remove();
      this.chestTween = null;
    }
    this.chestSprite?.destroy();
    this.chestSprite = null;
    this.hero.setVisible(false);
  }

  private clearRoomVisuals(): void {
    this.backdrop.clear();
    this.hudGraphics.clear();
    this.trailGraphics.clear();
    this.stateGraphics.clear();
    this.worldUiGraphics.clear();
    this.roomText.setText('');
    this.buildText.setText('');
    this.bossNameText.setVisible(false);
    this.bossHpText.setVisible(false);
    this.hintText.setText('');
    this.shieldText.setText('');
  }

  private syncActors(battle: Battle): void {
    const player = battle.player;
    const moving = Math.hypot(player.moveX, player.moveY) > 0.05 || player.dashTimer > 0;
    if (moving) {
      const strideX = player.dashTimer > 0 ? player.dashDirX : player.moveX;
      if (Math.abs(strideX) > 0.1) {
        this.heroLookX = strideX < 0 ? -1 : 1;
      }
    }
    const heroTexture = moving ? 'hero-side' : 'hero-front';
    if (this.hero.texture.key !== heroTexture) {
      this.hero.setTexture(heroTexture);
    }
    this.hero.setVisible(battle.outcome !== 'dead');
    this.hero.setPosition(Math.round(player.x), Math.round(player.y));
    this.hero.setFlipX(moving && this.heroLookX < 0);
    this.hero.setAlpha(player.invuln > 0 && Math.floor(battle.time * 18) % 2 === 0 ? 0.5 : 1);

    const livingIds = new Set(battle.enemies.map((enemy) => enemy.id));
    for (const [id, sprite] of this.enemySprites) {
      if (!livingIds.has(id)) {
        sprite.destroy();
        this.enemySprites.delete(id);
      }
    }
    for (const enemy of battle.enemies) {
      const desiredKey =
        enemy.kind === 'boss'
          ? `boss-${enemy.bossType ?? 'abyss'}-${enemy.phase ?? 1}`
          : ENEMY_TEXTURE[enemy.kind];
      let sprite = this.enemySprites.get(enemy.id);
      if (!sprite) {
        sprite = this.add
          .image(enemy.x, enemy.y, desiredKey)
          .setDepth(enemy.kind === 'boss' ? 12 : 14);
        this.enemySprites.set(enemy.id, sprite);
        if (enemy.kind === 'boss') {
          sprite.setAlpha(0);
          this.tweens.add({
            targets: sprite,
            alpha: 1,
            duration: 320,
            ease: 'Sine.easeOut',
          });
        }
      } else if (sprite.texture.key !== desiredKey) {
        sprite.setTexture(desiredKey);
      }
      sprite.setVisible(!enemy.hidden);
      sprite.setPosition(Math.round(enemy.x), Math.round(enemy.y));
      if (enemy.kind !== 'boss') {
        sprite.setFlipX(enemy.x > player.x);
        const idleBob = Math.round(Math.sin(battle.time * 4 + enemy.id) * 1.5);
        sprite.y += idleBob;
      }
    }

    const bulletIds = new Set(battle.bullets.map((bullet) => bullet.id));
    for (const [id, sprite] of this.bulletSprites) {
      if (!bulletIds.has(id)) {
        sprite.destroy();
        this.bulletSprites.delete(id);
      }
    }
    for (const bullet of battle.bullets) {
      let sprite = this.bulletSprites.get(bullet.id);
      if (!sprite) {
        sprite = this.add.image(bullet.x, bullet.y, 'orb').setDepth(30);
        sprite.setScale(bullet.radius > 5 ? 1.2 : 1);
        this.bulletSprites.set(bullet.id, sprite);
      }
      sprite.setPosition(Math.round(bullet.x), Math.round(bullet.y));
      sprite.setTint(Phaser.Display.Color.HexStringToColor(bullet.color).color);
      sprite.setAlpha(bullet.hostile ? 0.95 : 0.75);
    }

    const mineIds = new Set(battle.mines.map((mine) => mine.id));
    for (const [id, sprite] of this.mineSprites) {
      if (!mineIds.has(id)) {
        sprite.destroy();
        this.mineSprites.delete(id);
      }
    }
    for (const mine of battle.mines) {
      let sprite = this.mineSprites.get(mine.id);
      if (!sprite) {
        sprite = this.add.image(mine.x, mine.y, 'mine').setDepth(8);
        this.mineSprites.set(mine.id, sprite);
      }
      sprite.setPosition(Math.round(mine.x), Math.round(mine.y));
      sprite.setTint(
        mine.fuse < 0.55 && Math.floor(battle.time * 18) % 2 === 0 ? 0xff6f81 : 0xffc16d,
      );
      sprite.setRotation(battle.time * 0.6 + mine.id);
    }

    if (battle.chest && !this.chestSprite) {
      this.chestSprite = this.add
        .image(battle.chest.x, battle.chest.y, 'chest')
        .setDepth(18)
        .setScale(1.25);
      this.chestTween = this.tweens.add({
        targets: this.chestSprite,
        y: battle.chest.y - 6,
        duration: 800,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      });
    } else if (!battle.chest && this.chestSprite) {
      this.chestTween?.remove();
      this.chestTween = null;
      this.chestSprite.destroy();
      this.chestSprite = null;
    }
  }

  private updateTrail(battle: Battle, dt: number): void {
    const player = battle.player;
    for (const point of this.trailPoints) {
      point.life -= dt;
    }
    this.trailPoints = this.trailPoints.filter((point) => point.life > 0);

    if (player.dashTimer > 0 && battle.time >= this.lastTrailAt + 0.018) {
      const color = this.getTrailColor(battle, this.trailSequence);
      if (color !== null) {
        this.lastTrailAt = battle.time;
        this.trailSequence += 1;
        this.trailPoints.push({
          x: Math.round(player.x),
          y: Math.round(player.y),
          life: 0.38,
          maxLife: 0.38,
          color,
        });

        const afterimage = this.add
          .image(Math.round(player.x), Math.round(player.y), 'hero-side')
          .setDepth(6)
          .setFlipX(this.heroLookX < 0)
          .setAlpha(0.45)
          .setTint(color)
          .setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({
          targets: afterimage,
          alpha: 0,
          scale: 1.1,
          duration: 380,
          ease: 'Cubic.easeOut',
          onComplete: () => afterimage.destroy(),
        });
      }
    }

    this.trailGraphics.clear();
    for (const point of this.trailPoints) {
      const ratio = Math.max(0, point.life / point.maxLife);
      this.trailGraphics.fillStyle(point.color, 0.2 * ratio);
      this.trailGraphics.fillRect(point.x - 13, point.y - 16, 26, 32);
      this.trailGraphics.fillStyle(point.color, 0.36 * ratio);
      this.trailGraphics.fillRect(point.x - 7, point.y - 11, 14, 22);
      this.trailGraphics.fillStyle(0xffffff, 0.12 * ratio);
      this.trailGraphics.fillRect(point.x - 3, point.y - 6, 6, 12);
    }
  }

  private getTrailColor(battle: Battle, sequence: number): number | null {
    const ids = ANOMALY_IDS.filter((id) => anomalyLevel(this.session.run, id) > 0);
    if (ids.length === 0) return null;
    if (ids.length >= 5) {
      const hue = (((sequence * 0.16 + battle.time * 0.05) % 1) + 1) % 1;
      const color = Phaser.Display.Color.HSVToRGB(hue, 0.72, 1);
      return color.color;
    }
    const palette = ANOMALIES[ids[sequence % ids.length]];
    return Phaser.Display.Color.HexStringToColor(palette.color).color;
  }

  private drawWorldState(battle: Battle): void {
    const g = this.stateGraphics;
    const ui = this.worldUiGraphics;
    g.clear();
    ui.clear();

    const theme = THEMES[getThemeForRoom(battle.room)];
    const palette = battle.room % 5 === 0 ? theme.boss : theme.normal;
    const accent = Phaser.Display.Color.HexStringToColor(palette.accent).color;
    const glow = Phaser.Display.Color.HexStringToColor(palette.glow).color;

    for (const breakable of battle.breakables) {
      const r = breakable.radius;
      const points = [
        { x: breakable.x, y: breakable.y - r * 1.22 },
        { x: breakable.x + r * 0.82, y: breakable.y },
        { x: breakable.x, y: breakable.y + r * 1.22 },
        { x: breakable.x - r * 0.82, y: breakable.y },
      ];
      g.fillStyle(0x080510, 0.95).fillPoints(
        points.map((point) => ({
          x: breakable.x + (point.x - breakable.x) * 1.18,
          y: breakable.y + (point.y - breakable.y) * 1.18,
        })),
        true,
      );
      g.fillStyle(accent, 0.8).fillPoints(points, true);
      g.fillStyle(glow, 0.25).fillRect(breakable.x - 4, breakable.y - r, 8, r * 1.8);
      g.lineStyle(2, 0x06040d, 0.85).strokePoints(points, true);
    }

    for (const hazard of battle.hazards) {
      const ratio = Math.max(0, hazard.life / hazard.maxLife);
      if (hazard.kind === 'frost') {
        g.fillStyle(0xb8f4ff, 0.1 + 0.12 * ratio);
        g.fillCircle(hazard.x, hazard.y, hazard.radius);
        g.lineStyle(1, 0xd6fbff, 0.24 * ratio);
        g.strokeCircle(hazard.x, hazard.y, hazard.radius);
      } else if (hazard.kind === 'gravityWell') {
        g.fillStyle(0x726dff, 0.11);
        g.fillCircle(hazard.x, hazard.y, hazard.radius);
        g.lineStyle(2, 0xaaa5ff, 0.22 + 0.15 * ratio);
        g.strokeCircle(hazard.x, hazard.y, hazard.radius * 0.34);
        g.strokeCircle(hazard.x, hazard.y, hazard.radius * 0.66);
        g.lineStyle(2, 0x7a8cff, 0.6 * ratio);
        g.strokeCircle(hazard.x, hazard.y, hazard.radius);
      } else if (hazard.kind === 'delayedBlast') {
        const pulse = 0.65 + 0.25 * Math.sin(battle.time * 20);
        g.fillStyle(0x9dff8f, 0.08 + 0.1 * ratio);
        g.fillCircle(hazard.x, hazard.y, hazard.radius);
        g.lineStyle(2, 0xc4ffb9, 0.35 + 0.4 * pulse);
        g.strokeCircle(hazard.x, hazard.y, hazard.radius * (0.8 + 0.12 * pulse));
        g.fillStyle(0xe6ffd9, 0.7).fillCircle(hazard.x, hazard.y, 5);
      } else if (hazard.kind === 'decoy') {
        g.fillStyle(0xf0a6ff, 0.17);
        g.fillCircle(hazard.x, hazard.y, 23);
        g.fillStyle(0xf3b7ff, 0.78);
        g.fillCircle(hazard.x, hazard.y - 9, 8);
        g.fillRect(hazard.x - 7, hazard.y - 2, 14, 15);
        g.fillStyle(0x381b4b, 0.85);
        g.fillRect(hazard.x - 4, hazard.y - 11, 3, 3);
        g.fillRect(hazard.x + 2, hazard.y - 11, 3, 3);
        g.lineStyle(2, 0xf0a6ff, 0.5 * ratio);
        g.strokeCircle(hazard.x, hazard.y, 24);
      } else if (hazard.kind === 'blackhole') {
        g.fillStyle(0x02020a, 0.94).fillCircle(hazard.x, hazard.y, hazard.radius);
        g.lineStyle(3, 0x8a6cff, 0.38 + 0.25 * ratio);
        g.strokeCircle(hazard.x, hazard.y, hazard.radius * 0.9);
        g.lineStyle(1, 0xc7b8ff, 0.45);
        g.strokeCircle(hazard.x, hazard.y, hazard.radius * 1.35);
        g.lineStyle(2, 0x3c2d84, 0.8);
        g.strokeCircle(hazard.x, hazard.y, hazard.radius * 0.55);
      } else if (hazard.kind === 'deathBomb') {
        const pulse = 0.5 + 0.5 * Math.sin(battle.time * 18);
        g.fillStyle(0xff5a44, 0.1 + 0.15 * pulse);
        g.fillCircle(hazard.x, hazard.y, hazard.radius);
        g.lineStyle(2, 0xffb06a, 0.4 + 0.35 * pulse);
        g.strokeCircle(hazard.x, hazard.y, hazard.radius * (0.7 + 0.18 * pulse));
      } else if (hazard.kind === 'bloodMist') {
        g.fillStyle(0xcc3344, 0.12 + 0.08 * ratio);
        g.fillCircle(hazard.x, hazard.y, hazard.radius);
        g.lineStyle(2, 0xff6d78, 0.25 * ratio);
        g.strokeCircle(hazard.x, hazard.y, hazard.radius * 0.72);
      }
    }

    for (const ally of battle.allies) {
      const bob = Math.sin(battle.time * 9 + ally.id) * 1.5;
      g.fillStyle(0x66ffcc, 0.16).fillCircle(ally.x, ally.y + bob, 14);
      g.fillStyle(0x7dffd8, 0.85);
      g.fillRect(ally.x - 5, ally.y - 6 + bob, 10, 11);
      g.fillStyle(0x153b34, 0.9);
      g.fillRect(ally.x - 3, ally.y - 3 + bob, 2, 2);
      g.fillRect(ally.x + 1, ally.y - 3 + bob, 2, 2);
    }

    for (const enemy of battle.enemies) {
      if (enemy.dead || enemy.hidden) continue;
      if (enemy.kind !== 'boss' && enemy.hp < enemy.maxHp) {
        const x = Math.round(enemy.x - 18);
        const y = Math.round(enemy.y - enemy.radius - 18);
        ui.fillStyle(0x130c1d, 0.9).fillRect(x, y, 36, 5);
        ui.fillStyle(0xff658f, 1).fillRect(
          x,
          y,
          Math.round(36 * Math.max(0, enemy.hp / enemy.maxHp)),
          5,
        );
        if ((enemy.shieldHp ?? 0) > 0) {
          ui.fillStyle(0xffe36c, 1).fillRect(
            x,
            y - 4,
            36 * Math.min(1, (enemy.shieldHp ?? 0) / Math.max(1, enemy.maxShieldHp ?? 1)),
            3,
          );
        }
      } else if (enemy.kind !== 'boss' && (enemy.shieldHp ?? 0) > 0) {
        // 满血护盾怪也要显示护盾条。
        const x = Math.round(enemy.x - 18);
        const y = Math.round(enemy.y - enemy.radius - 22);
        ui.fillStyle(0xffe36c, 0.9).fillRect(
          x,
          y,
          36 * Math.min(1, (enemy.shieldHp ?? 0) / Math.max(1, enemy.maxShieldHp ?? 1)),
          3,
        );
      }
      if ((enemy.shieldHp ?? 0) > 0) {
        ui.lineStyle(2, 0xffe36c, 0.4 + 0.25 * Math.sin(battle.time * 8));
        ui.strokeCircle(enemy.x, enemy.y, enemy.radius + 8);
      }
      if (enemy.kind === 'boss' && enemy.protected) {
        ui.lineStyle(2, 0xd9ccff, 0.36 + 0.16 * Math.sin(battle.time * 5));
        ui.strokeCircle(enemy.x, enemy.y, enemy.radius + 11);
      }
      if (enemy.freezeTimer && enemy.freezeTimer > 0) {
        ui.lineStyle(2, 0xc7f6ff, 0.72);
        ui.strokeCircle(enemy.x, enemy.y, enemy.radius + 4);
      } else if (enemy.slowTimer && enemy.slowTimer > 0) {
        ui.lineStyle(1, 0x9ddfff, 0.45);
        ui.strokeCircle(enemy.x, enemy.y, enemy.radius + 4);
      }
      if ((enemy.chargeTimer ?? 0) > 0) {
        ui.lineStyle(2, 0xff5f73, 0.55 + 0.35 * Math.sin(battle.time * 20));
        ui.strokeCircle(enemy.x, enemy.y, enemy.radius + 6);
        ui.fillStyle(0xff5f73, 0.9).fillTriangle(
          enemy.x - 4,
          enemy.y - enemy.radius - 25,
          enemy.x + 4,
          enemy.y - enemy.radius - 25,
          enemy.x,
          enemy.y - enemy.radius - 17,
        );
      }
    }
  }

  private processFx(battle: Battle): void {
    for (const fx of battle.drainFx()) {
      this.handleFx(fx, battle);
    }
  }

  private handleFx(fx: FxEvent, battle: Battle): void {
    if (fx.kind === 'explosion') {
      gameAudio.trigger('explode');
      const radius = fx.radius ?? 50;
      const ring = this.add.circle(fx.x, fx.y, radius, 0xffb45c, 0.18).setDepth(40);
      ring.setStrokeStyle(3, 0xffe2a0, 0.85);
      this.tweens.add({
        targets: ring,
        scale: 1.18,
        alpha: 0,
        duration: 270,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });
      this.sparkEmitter.explode(12, fx.x, fx.y);
      this.cameras.main.shake(90, 0.0035);
      return;
    }

    if (fx.kind === 'hit') {
      gameAudio.trigger('hit');
      this.sparkEmitter.explode(3, fx.x, fx.y - 6);
      const label = this.add
        .text(fx.x, fx.y - 24, String(Math.max(1, Math.round(fx.value ?? 1))), {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '14px',
          fontStyle: 'bold',
          color: fx.color ?? '#ffffff',
          stroke: '#0a0612',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(80);
      this.tweens.add({
        targets: label,
        y: label.y - 18,
        alpha: 0,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => label.destroy(),
      });
      return;
    }

    if (fx.kind === 'enemyKilled') {
      gameAudio.trigger('enemyKilled');
      this.sparkEmitter.explode(11, fx.x, fx.y);
      return;
    }

    if (fx.kind === 'playerHit') {
      gameAudio.trigger('playerHit');
      this.cameras.main.shake(170, 0.007);
      this.cameras.main.flash(90, 255, 92, 120);
      this.sparkEmitter.explode(8, fx.x, fx.y);
      return;
    }

    if (fx.kind === 'shieldBreak') {
      gameAudio.trigger('shieldBreak');
      this.sparkEmitter.explode(7, fx.x, fx.y);
      this.cameras.main.flash(70, 100, 220, 255);
      return;
    }

    if (fx.kind === 'bossPhase') {
      gameAudio.trigger('bossPhase');
      if (fx.color === 'defeated') {
        this.cameras.main.shake(360, 0.014);
        this.cameras.main.flash(260, 255, 230, 190);
        this.sparkEmitter.explode(36, fx.x, fx.y);
      } else {
        this.cameras.main.shake(220, 0.009);
        this.cameras.main.flash(180, 255, 170, 150);
        this.sparkEmitter.explode(22, fx.x, fx.y);
      }
      return;
    }

    if (fx.kind === 'gameover' && battle.outcome === 'dead') {
      gameAudio.trigger('gameover');
      this.cameras.main.shake(320, 0.012);
      this.sparkEmitter.explode(24, fx.x, fx.y);
      return;
    }

    if (fx.kind === 'break') {
      gameAudio.trigger('break');
      this.sparkEmitter.explode(8, fx.x, fx.y);
      this.cameras.main.shake(70, 0.003);
      return;
    }

    if (fx.kind === 'heal') {
      gameAudio.trigger('heal');
      const label = this.add
        .text(fx.x, fx.y - 28, '+1', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#9dffb0',
          stroke: '#06120a',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(80);
      this.tweens.add({
        targets: label,
        y: label.y - 16,
        alpha: 0,
        duration: 380,
        ease: 'Cubic.easeOut',
        onComplete: () => label.destroy(),
      });
      return;
    }

    if (fx.kind === 'warp') {
      gameAudio.trigger('warp');
      const ring = this.add.circle(fx.x, fx.y, fx.radius ?? 70, 0xc9b0ff, 0.1).setDepth(40);
      ring.setStrokeStyle(2, 0xe3d4ff, 0.7);
      this.tweens.add({
        targets: ring,
        scale: 1.2,
        alpha: 0,
        duration: 260,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });
    }
  }

  private updateHud(battle: Battle): void {
    const hud = this.hudGraphics;
    const run = this.session.run;
    const player = battle.player;
    const boss = battle.enemies.find((enemy) => enemy.kind === 'boss');
    hud.clear();

    hud.fillStyle(0x07060f, 0.94).fillRect(0, 0, this.viewWidth, HUD_HEIGHT);
    hud.fillStyle(0x322244, 0.95).fillRect(0, HUD_HEIGHT - 2, this.viewWidth, 2);

    // health hearts
    for (let index = 0; index < run.maxHp; index += 1) {
      const x = 58 + index * 17;
      const y = 21;
      const filled = index < Math.ceil(run.hp);
      hud.fillStyle(filled ? 0xff628c : 0x34243f, 1);
      hud.fillRect(x + 3, y, 8, 3);
      hud.fillRect(x, y + 3, 14, 5);
      hud.fillRect(x + 2, y + 8, 10, 3);
      hud.fillRect(x + 5, y + 11, 4, 3);
      if (filled) {
        hud.fillStyle(0xffb7c8, 0.9).fillRect(x + 3, y + 1, 3, 2);
      }
    }

    // dash charges
    for (let index = 0; index < player.maxDashCharges; index += 1) {
      hud.fillStyle(index < player.dashCharges ? 0x70e7fa : 0x2b2338, 1);
      hud.fillRect(58 + index * 19, 51, 15, 9);
      if (index < player.dashCharges) {
        hud.fillStyle(0xe3fdff, 0.9).fillRect(60 + index * 19, 52, 6, 2);
      }
    }

    const shieldParts: string[] = [];
    if (player.shortShieldCharges > 0) {
      shieldParts.push(`短盾 ×${player.shortShieldCharges}`);
    }
    if (player.shieldCharges > 0) {
      shieldParts.push(`护盾 ×${player.shieldCharges}`);
    }
    if (specialLevel(this.session.run, 'ally') > 0) {
      shieldParts.push(`友军 ×${Math.min(5, battle.allies.length + battle.mines.length)}`);
    }
    this.shieldText.setText(shieldParts.join('  '));

    const bossRoom = battle.room % 5 === 0;
    const theme = THEMES[getThemeForRoom(battle.room)];
    this.roomText.setText(`第 ${battle.room} 间  ·  ${theme.name}${bossRoom ? '  ·  BOSS' : ''}`);

    const ownedAnomalies = ANOMALY_IDS.filter((id) => anomalyLevel(run, id) > 0);
    const anomalyParts = ownedAnomalies.map(
      (id) => `${ANOMALIES[id].glyph}${anomalyLevel(run, id)}`,
    );
    const buildParts: string[] = [`异象 ${ownedAnomalies.length}/22  ${anomalyParts.join(' ')}`];
    let specialLine = '';
    if (run.special) {
      specialLine = `特殊 ${SPECIALS[run.special.id].name} Lv${run.special.level}`;
    }
    const synergies = getActiveSynergies(run);
    let synergyLine = '';
    if (synergies.length > 0) {
      synergyLine =
        synergies.length <= 3
          ? `★ ${synergies.map((id) => SYNERGIES[id].name).join(' · ')}`
          : `★ 联动 ${synergies.length}/11`;
    }
    if (specialLine && synergyLine) {
      buildParts.push(`${specialLine}  ${synergyLine}`);
    } else if (specialLine || synergyLine) {
      buildParts.push(specialLine || synergyLine);
    }
    if (run.curses.length > 0) {
      buildParts.push(
        `诅咒 ${run.curses.length}  ${run.curses.map((id) => CURSES[id].glyph).join(' ')}`,
      );
    }
    this.buildText.setText(buildParts.join('\n'));

    const visibleBoss = boss && !boss.hidden ? boss : null;
    if (visibleBoss) {
      const phase = visibleBoss.phase ?? 1;
      const thresholds = bossThresholds(visibleBoss.maxHp);
      const definition = visibleBoss.bossType ? BOSSES[visibleBoss.bossType] : null;
      const phaseName = definition?.phaseNames[phase - 1] ?? `形态 ${PHASE_ROMAN[phase - 1]}`;
      const protection = visibleBoss.protected ? ' · 无敌' : '';
      this.bossNameText
        .setVisible(true)
        .setText(`${definition?.name ?? visibleBoss.name} · ${phaseName}${protection}`);
      const shield =
        (visibleBoss.shieldHp ?? 0) > 0 ? `  护盾 ${Math.ceil(visibleBoss.shieldHp ?? 0)}` : '';
      this.bossHpText
        .setVisible(true)
        .setText(`${Math.ceil(visibleBoss.hp)} / ${visibleBoss.maxHp}${shield}`);

      const bx = this.viewWidth / 2 - 184;
      const by = 60;
      const bw = 368;
      const bh = 16;
      hud.fillStyle(0x200c1c, 0.96).fillRect(bx, by, bw, bh);
      const ratio = Math.max(0, Math.min(1, visibleBoss.hp / visibleBoss.maxHp));
      const baseColor = Phaser.Display.Color.HexStringToColor(visibleBoss.color).color;
      const barColor = phase === 1 ? baseColor : phase === 2 ? 0xff8d62 : 0xffd166;
      hud.fillStyle(barColor, 1).fillRect(bx, by, Math.round(bw * ratio), bh);
      hud.fillStyle(0xffffff, 0.22).fillRect(bx, by, Math.round(bw * ratio), 4);
      hud.fillStyle(0xf4ebff, 0.82);
      for (const threshold of [thresholds.next, thresholds.final]) {
        const tx = bx + Math.round((threshold / visibleBoss.maxHp) * bw);
        hud.fillRect(tx, by, 2, bh);
      }
      hud.lineStyle(2, 0x100b1c, 1);
      hud.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
    } else {
      this.bossNameText.setVisible(false);
      this.bossHpText.setVisible(false);
    }

    if (this.session.phase === 'chest') {
      this.hintText.setColor('#ffe39b');
      this.hintText.setText('宝箱已出现  ·  点击画面 / 按 E 开启');
    } else if (this.session.phase === 'playing') {
      this.hintText.setColor('#aaa2c2');
      this.hintText.setText(
        this.touchHint
          ? '左半屏滑动移动  ·  右半屏点击冲刺'
          : 'WASD / 方向键 移动  ·  空格 / 鼠标左键 冲刺',
      );
    } else {
      this.hintText.setText('');
    }

    this.dashButtonText.setVisible(this.touchHint && this.session.phase === 'playing');
  }

  private drawJoystick(): void {
    const g = this.joystickGraphics;
    g.clear();

    if (this.joystickPointerActive()) {
      const radius = 55;
      const knobX = this.joyOriginX + this.joyX * radius;
      const knobY = this.joyOriginY + this.joyY * radius;
      g.fillStyle(0x0b0716, 0.4).fillCircle(this.joyOriginX, this.joyOriginY, radius);
      g.lineStyle(2, 0x88e8ff, 0.34).strokeCircle(this.joyOriginX, this.joyOriginY, radius);
      g.fillStyle(0x8beaff, 0.42).fillCircle(knobX, knobY, 19);
      g.lineStyle(2, 0xd7fbff, 0.75).strokeCircle(knobX, knobY, 19);
    }

    if (this.touchHint && this.session.phase === 'playing') {
      const bx = this.viewWidth - 36;
      const by = TOUCH_DASH_Y;
      g.fillStyle(0x130d21, 0.75).fillCircle(bx, by, TOUCH_DASH_RADIUS);
      g.lineStyle(2, 0xffd166, 0.72).strokeCircle(bx, by, TOUCH_DASH_RADIUS);
      g.lineStyle(1, 0x2a1c37, 0.9).strokeCircle(bx, by, TOUCH_DASH_RADIUS - 9);
    }
  }

  private joystickPointerActive(): boolean {
    return this.joyPointerId !== null && this.session.phase === 'playing';
  }
}
