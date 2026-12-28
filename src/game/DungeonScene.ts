import Phaser from 'phaser';
import type { Adventure } from './core/adventure';
import { ANOMALIES, ANOMALY_IDS, SPECIALS, SYNERGIES } from './core/content';
import {
  ARENA,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  anomalyLevel,
  bossThresholds,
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
};

const PHASE_ROMAN = ['I', 'II', 'III'] as const;
const ARENA_TILE = 32;
const HINT_Y = 520;
const TOUCH_DASH_X = 924;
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

function createBossTexture(scene: Phaser.Scene, key: string, phase: 1 | 2 | 3): void {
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

  private hero!: Phaser.GameObjects.Image;
  private backdrop!: Phaser.GameObjects.Graphics;
  private trailGraphics!: Phaser.GameObjects.Graphics;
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

    createSpriteTexture(this, 'hero-front', HERO_ROWS, HERO_PALETTE, 3);
    createSpriteTexture(this, 'hero-side', HERO_SIDE_ROWS, HERO_PALETTE, 3);
    createSpriteTexture(this, 'enemy-patrol', SLIME_ROWS, SLIME_PALETTE, 3);
    createSpriteTexture(this, 'enemy-shooter', SHOOTER_ROWS, SHOOTER_PALETTE, 3);
    createSpriteTexture(this, 'chest', CHEST_ROWS, CHEST_PALETTE, 3);
    createBossTexture(this, 'boss-1', 1);
    createBossTexture(this, 'boss-2', 2);
    createBossTexture(this, 'boss-3', 3);
    createUiTextures(this);

    this.cameras.main.setBackgroundColor('#06040d');
    this.backdrop = this.add.graphics().setDepth(-10);
    this.trailGraphics = this.add.graphics().setDepth(4);
    this.hudGraphics = this.add.graphics().setDepth(100);
    this.joystickGraphics = this.add.graphics().setDepth(110);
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
      .text(VIEW_WIDTH / 2, 10, '', {
        ...base,
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f5e5ba',
      })
      .setOrigin(0.5, 0)
      .setDepth(101);

    this.buildText = this.add
      .text(VIEW_WIDTH - 22, 14, '', {
        ...base,
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        color: '#d4c7ef',
        lineSpacing: 3,
        align: 'right',
        wordWrap: { width: 250, useAdvancedWrap: true },
      })
      .setOrigin(1, 0)
      .setDepth(101);

    this.bossNameText = this.add
      .text(VIEW_WIDTH / 2, 35, '', {
        ...base,
        fontSize: '14px',
        color: '#ffd6e8',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0)
      .setDepth(101)
      .setVisible(false);

    this.bossHpText = this.add
      .text(VIEW_WIDTH / 2, 61, '', {
        ...base,
        fontSize: '11px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(101)
      .setVisible(false);

    this.hintText = this.add
      .text(VIEW_WIDTH / 2, HINT_Y, '', {
        ...base,
        fontSize: '12px',
        color: '#aaa2c2',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0)
      .setDepth(101);

    this.shieldText = this.add
      .text(186, 49, '', {
        ...base,
        fontSize: '13px',
        color: '#7de8ff',
        strokeThickness: 3,
      })
      .setOrigin(0, 0)
      .setDepth(101);

    this.dashButtonText = this.add
      .text(TOUCH_DASH_X, TOUCH_DASH_Y, '冲', {
        ...base,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffd166',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(111)
      .setVisible(false);

    this.add
      .text(24, 7, '生命', {
        ...base,
        fontSize: '11px',
        color: '#b3a8cb',
        strokeThickness: 2,
      })
      .setDepth(101);
    this.add
      .text(24, 49, '冲刺', {
        ...base,
        fontSize: '11px',
        color: '#b3a8cb',
        strokeThickness: 2,
      })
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
      this.session.openChest();
      return;
    }
    if (this.session.phase !== 'playing') return;

    if (pointer.wasTouch) {
      if (pointer.x < VIEW_WIDTH * 0.5) {
        if (this.joyPointerId === null) {
          this.joyPointerId = pointer.id;
          this.joyOriginX = pointer.x;
          this.joyOriginY = pointer.y;
          this.joyX = 0;
          this.joyY = 0;
        }
      } else {
        this.session.tryDash();
      }
      return;
    }

    if (pointer.button === 0) {
      this.session.tryDashToward(pointer.x, pointer.y);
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

    this.processFx(currentBattle);
    this.syncActors(currentBattle);
    this.updateTrail(currentBattle, dt);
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
        this.session.tryDash();
      } else if (this.session.phase === 'chest') {
        this.session.openChest();
      }
    }

    const interactPressed =
      (this.keyE ? Phaser.Input.Keyboard.JustDown(this.keyE) : false) ||
      (this.keyEnter ? Phaser.Input.Keyboard.JustDown(this.keyEnter) : false);
    if (interactPressed && this.session.phase === 'chest') {
      this.session.openChest();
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
    const wallA = bossRoom ? 0x3a1928 : 0x261a38;
    const wallB = bossRoom ? 0x29111e : 0x1c132b;
    const wallEdge = bossRoom ? 0x5d2d38 : 0x3d2e56;
    const floorA = bossRoom ? 0x25141e : 0x1a1325;
    const floorB = bossRoom ? 0x1d101a : 0x171020;
    const accent = bossRoom ? 0xd95f52 : 0x5b4090;
    const tile = ARENA_TILE;
    const cols = Math.round(ARENA.width / tile);
    const rows = Math.round(ARENA.height / tile);

    g.fillStyle(0x06040d, 1).fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    g.fillStyle(0x08060f, 1).fillRect(0, 0, VIEW_WIDTH, ARENA.y - 2);
    g.fillStyle(0x31223f, 0.9).fillRect(0, ARENA.y - 2, VIEW_WIDTH, 2);

    // subtle floor grid and border
    for (let gy = 0; gy < rows; gy += 1) {
      for (let gx = 0; gx < cols; gx += 1) {
        const isBorder = gy === 0 || gy === rows - 1 || gx === 0 || gx === cols - 1;
        const px = ARENA.x + gx * tile;
        const py = ARENA.y + gy * tile;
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
      g.fillStyle(0xff9e4d, 0.24).fillCircle(x, ARENA.y + 16, 26);
      g.fillStyle(0xffb04d, 0.85).fillRect(x - 4, ARENA.y + 2, 8, 10);
      g.fillStyle(0xffe08a, 0.95).fillRect(x - 2, ARENA.y + 6, 4, 9);
      g.fillStyle(0x392b50, 1).fillRect(x - 8, ARENA.y + 14, 16, 4);
      g.fillStyle(0x151022, 1).fillRect(x - 4, ARENA.y + 18, 8, 12);
    }

    // floor-side torches for a warm floor edge
    for (const x of [ARENA.left + 20, ARENA.right - 20]) {
      g.fillStyle(0xff854d, 0.18).fillCircle(x, ARENA.bottom - 14, 24);
      g.fillStyle(0xbd6c40, 0.9).fillRect(x - 4, ARENA.bottom - 18, 8, 10);
      g.fillStyle(0xffe08c, 0.85).fillRect(x - 2, ARENA.bottom - 15, 4, 8);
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
        enemy.kind === 'boss' ? `boss-${enemy.phase ?? 1}` : ENEMY_TEXTURE[enemy.kind];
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

  private processFx(battle: Battle): void {
    for (const fx of battle.drainFx()) {
      this.handleFx(fx, battle);
    }
  }

  private handleFx(fx: FxEvent, battle: Battle): void {
    if (fx.kind === 'explosion') {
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
      this.sparkEmitter.explode(11, fx.x, fx.y);
      return;
    }

    if (fx.kind === 'playerHit') {
      this.cameras.main.shake(170, 0.007);
      this.cameras.main.flash(90, 255, 92, 120);
      this.sparkEmitter.explode(8, fx.x, fx.y);
      return;
    }

    if (fx.kind === 'shieldBreak') {
      this.sparkEmitter.explode(7, fx.x, fx.y);
      this.cameras.main.flash(70, 100, 220, 255);
      return;
    }

    if (fx.kind === 'bossPhase') {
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
      this.cameras.main.shake(320, 0.012);
      this.sparkEmitter.explode(24, fx.x, fx.y);
    }
  }

  private updateHud(battle: Battle): void {
    const hud = this.hudGraphics;
    const run = this.session.run;
    const player = battle.player;
    const boss = battle.enemies.find((enemy) => enemy.kind === 'boss');
    hud.clear();

    hud.fillStyle(0x07060f, 0.94).fillRect(0, 0, VIEW_WIDTH, 95);
    hud.fillStyle(0x322244, 0.95).fillRect(0, 94, VIEW_WIDTH, 2);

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

    this.shieldText.setText(player.shieldCharges > 0 ? `护盾 ×${player.shieldCharges}` : '');

    const bossRoom = battle.room % 5 === 0;
    this.roomText.setText(`第 ${battle.room} 间  ·  ${bossRoom ? '深渊王座' : '深渊熔窟'}`);

    const buildParts: string[] = [];
    const anomalyParts = ANOMALY_IDS.filter((id) => anomalyLevel(run, id) > 0).map(
      (id) => `${ANOMALIES[id].name} ${anomalyLevel(run, id)}`,
    );
    buildParts.push(anomalyParts.length > 0 ? anomalyParts.join(' · ') : '尚未获得异象');
    if (run.special) {
      buildParts.push(`特殊：${SPECIALS[run.special.id].name} Lv${run.special.level}`);
    }
    const synergies = getActiveSynergies(run);
    if (synergies.length > 0) {
      buildParts.push(synergies.map((id) => `★ ${SYNERGIES[id].name}`).join(' · '));
    }
    this.buildText.setText(buildParts.join('\n'));

    if (boss) {
      const phase = boss.phase ?? 1;
      const thresholds = bossThresholds(boss.maxHp);
      this.bossNameText.setVisible(true).setText(`深渊之主  ·  形态 ${PHASE_ROMAN[phase - 1]}`);
      this.bossHpText.setVisible(true).setText(`${Math.ceil(boss.hp)} / ${boss.maxHp}`);

      const bx = 296;
      const by = 60;
      const bw = 368;
      const bh = 16;
      hud.fillStyle(0x200c1c, 0.96).fillRect(bx, by, bw, bh);
      const ratio = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
      const barColor = phase === 1 ? 0xee5eaa : phase === 2 ? 0xff8d62 : 0xffd166;
      hud.fillStyle(barColor, 1).fillRect(bx, by, Math.round(bw * ratio), bh);
      hud.fillStyle(0xffffff, 0.22).fillRect(bx, by, Math.round(bw * ratio), 4);
      hud.fillStyle(0xf4ebff, 0.82);
      for (const threshold of [thresholds.next, thresholds.final]) {
        const tx = bx + Math.round((threshold / boss.maxHp) * bw);
        hud.fillRect(tx, by, 2, bh);
      }
      hud.lineStyle(2, 0x100b1c, 1);
      hud.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
    } else {
      this.bossNameText.setVisible(false);
      this.bossHpText.setVisible(false);
    }

    // non-boss health bars
    for (const enemy of battle.enemies) {
      if (enemy.kind === 'boss' || enemy.hp >= enemy.maxHp) continue;
      const x = Math.round(enemy.x - 18);
      const y = Math.round(enemy.y - enemy.radius - 18);
      hud.fillStyle(0x130c1d, 0.9).fillRect(x, y, 36, 5);
      hud
        .fillStyle(0xff658f, 1)
        .fillRect(x, y, Math.round(36 * Math.max(0, enemy.hp / enemy.maxHp)), 5);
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
      const bx = TOUCH_DASH_X;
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
