import {
  ANOMALIES,
  ANOMALY_IDS,
  BOSSES,
  SYNERGIES,
  SYNERGY_IDS,
  getBossForRoom,
  type AnomalyId,
  type BossId,
  type CurseId,
  type SpecialId,
  type SynergyId,
} from './content';
import type { Rng } from './rng';

export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 540;
export const ARENA = {
  x: 32,
  y: 96,
  width: 896,
  height: 416,
  left: 64,
  right: 896,
  top: 128,
  bottom: 480,
  centerX: 480,
  centerY: 304,
} as const;

export const PLAYER_SPEED = 190;
export const DASH_TIME = 0.13;
export const DASH_DISTANCE = 180;
export const DASH_COOLDOWN = 0.6;
// 主动冲刺结束后的保护时间；派生冲刺不会获得这段保护。
export const DASH_GRACE_TIME = 1;
export const ECHO_DELAY = 0.25;
export const CLEAR_DELAY = 0.45;
const INVULN_AFTER_HIT = 1;
const DERIVED_IFRAME = 0.07;
export const MAX_SHIELD = 3;

const CHARGE_RATES = [0, 0.12, 0.18, 0.25] as const;
const GUARD_CAPS = [0, 8, 11, 14] as const;
const TANK_MAX_HP = [0, 15, 18, 20] as const;
const LONG_DISTANCE = [1, 1.55, 1.85, 2.15] as const;
const LONG_COOLDOWN = [1, 1.25, 1.35, 1.45] as const;
const BURST_RADIUS = [0, 58, 78, 78] as const;
const MINE_RADIUS = [0, 50, 68, 68] as const;
const RETURN_DELAY = [0, 0.42, 0.32, 0.25] as const;
const MAGNET_RADIUS = [0, 150, 203, 203] as const;
const DELAY_RADIUS = [0, 58, 76, 92] as const;
const GRAVITY_RADIUS = [0, 100, 125, 150] as const;
const GRAVITY_TIME = [0, 1.2, 1.5, 1.8] as const;
const FROST_RADIUS = [0, 18, 24, 30] as const;
const FROST_TIME = [0, 1.4, 1.8, 2.2] as const;
const FROST_SPEED = [1, 0.55, 0.45, 0.35] as const;
const GLASS_IFRAME_BONUS = [0, 0.2, 0.5, 0.5] as const;
const DECOY_LIFE = [0, 2.4, 3.2, 4.2] as const;
const DECOY_HITS = [0, 2, 3, 4] as const;
const DECOY_RADIUS = 18;
const BLACKHOLE_RADIUS = 72;

export type EnemyKind =
  | 'patrol'
  | 'shooter'
  | 'charger'
  | 'splitter'
  | 'turret'
  | 'shield'
  | 'minion'
  | 'core'
  | 'darkPlayer'
  | 'boss';

export interface SpecialSlot {
  id: SpecialId;
  level: number;
}

export interface RunState {
  room: number;
  cleared: number;
  baseDamage: number;
  hp: number;
  maxHp: number;
  anomalies: Partial<Record<AnomalyId, number>>;
  special: SpecialSlot | null;
  curses: CurseId[];
  /** 连续未选择输出牌的次数，用于前期保底。 */
  dryPicks: number;
  /** 诅咒回声造成的本房临时降级。 */
  tempPenalty: { id: AnomalyId; room: number } | null;
  /** 贫血时累计的半次治疗。 */
  healCarry: number;
  kills: number;
}

export function createRun(): RunState {
  return {
    room: 0,
    cleared: 0,
    baseDamage: 1,
    hp: 5,
    maxHp: 5,
    anomalies: {},
    special: null,
    curses: [],
    dryPicks: 0,
    tempPenalty: null,
    healCarry: 0,
    kills: 0,
  };
}

export function anomalyLevel(run: RunState, id: AnomalyId): number {
  const level = run.anomalies[id] ?? 0;
  if (level > 0 && run.tempPenalty?.id === id && run.tempPenalty.room === run.room) {
    return Math.max(1, level - 1);
  }
  return level;
}

export function specialLevel(run: RunState, id: SpecialId): number {
  return run.special?.id === id ? run.special.level : 0;
}

export function hasSpecial(run: RunState, id: SpecialId): boolean {
  return specialLevel(run, id) > 0;
}

export function hasSynergy(run: RunState, id: SynergyId): boolean {
  const definition = SYNERGIES[id];
  return definition.requires.every((requirement) => anomalyLevel(run, requirement) > 0);
}

export function hasCurse(run: RunState, id: CurseId): boolean {
  return run.curses.includes(id);
}

export function addCurse(run: RunState, id: CurseId): boolean {
  if (run.curses.includes(id)) return false;
  run.curses.push(id);
  if (id === 'frail') {
    run.maxHp = Math.max(1, run.maxHp - 1);
    run.hp = Math.min(run.hp, run.maxHp);
  }
  return true;
}

export function healRun(run: RunState, amount: number, cap = run.maxHp): number {
  const effectiveCap = Math.min(run.maxHp, cap);
  if (amount <= 0 || run.hp >= effectiveCap) return 0;
  let effective = amount;
  if (hasCurse(run, 'anemia')) {
    run.healCarry += amount * 0.5;
    effective = Math.floor(run.healCarry + 1e-9);
    run.healCarry -= effective;
  }
  const before = run.hp;
  run.hp = Math.min(effectiveCap, run.hp + effective);
  return run.hp - before;
}

export function getActiveSynergies(run: RunState): SynergyId[] {
  return SYNERGY_IDS.filter((id) => hasSynergy(run, id));
}

function tankDamageMultiplier(run: RunState): number {
  if (!hasSpecial(run, 'tank')) return 1;
  return Math.max(0.45, 1 - 0.05 * Math.max(0, run.maxHp - 5));
}

export function getGlobalMultiplier(run: RunState): number {
  if (run.special?.id !== 'global') return 1;
  return [1, 2, 2.5, 3, 3.5][Math.min(4, run.special.level)] ?? 1;
}

const ALLY_BONUS_BY_COUNT = [0, 0.6, 1.2, 2, 3, 6] as const;

export function getAllyBonusMultiplier(run: RunState, allyCount: number): number {
  const level = specialLevel(run, 'ally');
  if (level <= 0) return 1;
  const count = Math.max(0, Math.min(5, Math.floor(allyCount)));
  return 1 + ALLY_BONUS_BY_COUNT[count] * (1 + 0.15 * (level - 1));
}

function hitDamageForMissing(run: RunState, missingHp: number, allyCount = 0): number {
  let damage = run.baseDamage;
  const charge = specialLevel(run, 'charge');
  if (charge > 0) {
    damage *= 1 + Math.max(0, missingHp) * CHARGE_RATES[charge];
  }
  damage *= tankDamageMultiplier(run);
  damage *= getGlobalMultiplier(run);
  damage *= getAllyBonusMultiplier(run, allyCount);
  const guard = specialLevel(run, 'guard');
  if (guard > 0) {
    damage = Math.min(damage, GUARD_CAPS[guard]);
  }
  return Math.max(1, damage);
}

export function getPlayerHitDamage(run: RunState, allyCount = 0): number {
  return hitDamageForMissing(run, Math.max(0, run.maxHp - run.hp), allyCount);
}

export function getDashDistance(run: RunState): number {
  const longLevel = anomalyLevel(run, 'long');
  let distance = DASH_DISTANCE * LONG_DISTANCE[longLevel];
  if (hasSynergy(run, 'mega_dash')) {
    distance *= 1.5;
  }
  return distance;
}

export function getDashCooldown(run: RunState): number {
  let cooldown = DASH_COOLDOWN * LONG_COOLDOWN[anomalyLevel(run, 'long')];
  if (hasCurse(run, 'lag')) cooldown *= 1.25;
  const glassLevel = anomalyLevel(run, 'glass');
  if (glassLevel >= 3) cooldown *= 0.65;
  else if (glassLevel >= 2) cooldown *= 0.8;
  return cooldown;
}

function getBurstFactor(run: RunState): number {
  const level = anomalyLevel(run, 'burst');
  if (level <= 0) return 0;
  return level >= 3 ? 2 : 1;
}

function getMineFactor(run: RunState): number {
  const level = anomalyLevel(run, 'mine');
  if (level <= 0) return 0;
  return level >= 3 ? 2 : 1;
}

export function getBurstRadius(run: RunState): number {
  return BURST_RADIUS[anomalyLevel(run, 'burst')];
}

export function estimatePower(run: RunState): number {
  const baseline = createRun();
  const currentChains = simulateChains(run);
  const baselineChains = simulateChains(baseline);
  return Math.max(1, (currentChains * estimateChainDamage(run)) / (baselineChains * 1));
}

function chainDuration(run: RunState): number {
  const echo = anomalyLevel(run, 'echo');
  const returnLevel = anomalyLevel(run, 'return');
  const timeLoop = hasSynergy(run, 'time_loop');
  let time = DASH_TIME + echo * (ECHO_DELAY + DASH_TIME);
  if (returnLevel > 0) {
    time += RETURN_DELAY[returnLevel] + DASH_TIME;
    if (timeLoop && echo > 0) {
      time += echo * (ECHO_DELAY + DASH_TIME);
    }
  }
  return time;
}

function simulateChains(run: RunState): number {
  const maxCharges = Math.max(1, 1 + anomalyLevel(run, 'double'));
  const cooldownDuration = getDashCooldown(run);
  const busyDuration = chainDuration(run);
  const step = 0.005;
  let charges = maxCharges;
  let cooldown = 0;
  let busyUntil = 0;
  let chains = 0;
  for (let time = 0; time < 3 - 1e-9; time += step) {
    if (cooldown > 0) {
      cooldown = Math.max(0, cooldown - step);
    }
    if (cooldown <= 0 && charges < maxCharges) {
      charges += 1;
      if (charges < maxCharges) {
        cooldown = cooldownDuration;
      }
    }
    if (time >= busyUntil && charges > 0) {
      charges -= 1;
      chains += 1;
      if (cooldown <= 0) {
        cooldown = cooldownDuration;
      }
      busyUntil = time + busyDuration;
    }
  }
  return chains;
}

function estimateChainDamage(run: RunState): number {
  const echo = anomalyLevel(run, 'echo');
  const returnLevel = anomalyLevel(run, 'return');
  const timeLoop = hasSynergy(run, 'time_loop');
  const dashCount = 1 + echo + (returnLevel > 0 ? 1 + (timeLoop && echo > 0 ? echo : 0) : 0);
  const expectedMissing = Math.floor(Math.max(0, run.maxHp - 1) / 2);
  const allyCount = specialLevel(run, 'ally') > 0 ? 2 : 0;
  const hit = hitDamageForMissing(run, expectedMissing, allyCount);
  const burst = anomalyLevel(run, 'burst') > 0 ? hit * getBurstFactor(run) : 0;
  const delayed = anomalyLevel(run, 'delay') > 0 ? hit : 0;
  let perDash = hit + burst + delayed;
  if (hasSynergy(run, 'slow_burst') && burst > 0 && delayed > 0) {
    // 缓爆把两次爆炸合并成一次，但伤害是两份之和，只结算一次命中。
    perDash = hit + burst + delayed;
  }
  const mine = anomalyLevel(run, 'mine') > 0 ? hit * getMineFactor(run) : 0;
  return Math.max(1, dashCount * perDash + mine);
}

export function bossThresholds(maxHp: number): { next: number; final: number } {
  return {
    next: Math.ceil(maxHp * 0.66),
    final: Math.ceil(maxHp * 0.33),
  };
}

export type DashKind = 'manual' | 'blood' | 'echo' | 'return';
export type DamageSource = 'dash' | 'explosion' | 'magnet' | 'reflect' | 'ally' | 'debug';
export type BattleOutcome = 'active' | 'chest' | 'dead';
export type HazardKind =
  'delayedBlast' | 'gravityWell' | 'frost' | 'decoy' | 'blackhole' | 'deathBomb' | 'bloodMist';

export interface QueuedDash {
  kind: 'echo' | 'return';
  dirX: number;
  dirY: number;
  distance: number | null;
  delay: number;
}

export interface PlayerState {
  x: number;
  y: number;
  radius: number;
  facingX: number;
  facingY: number;
  moveX: number;
  moveY: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  dashSpeed: number;
  dashStartX: number;
  dashStartY: number;
  dashKind: DashKind | null;
  dashHitIds: number[];
  dashWallIds: number[];
  dashBounceCount: number;
  dashVectorX: number;
  dashVectorY: number;
  dashCharges: number;
  maxDashCharges: number;
  dashCooldown: number;
  invuln: number;
  shieldCharges: number;
  shortShieldCharges: number;
  shortShieldTimer: number;
  queue: QueuedDash[];
  queueTimer: number;
  reflectCooldown: number;
  frostSpawnTimer: number;
}

export interface EnemyState {
  id: number;
  kind: EnemyKind;
  name: string;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  color: string;
  dead: boolean;
  dirX: number;
  dirY: number;
  shootTimer?: number;
  phase?: 1 | 2 | 3;
  attackTimer?: number;
  bossType?: BossId;
  shieldHp?: number;
  maxShieldHp?: number;
  /** 当前是否被领域/军团保护，伤害会被拒绝。 */
  protected?: boolean;
  hidden?: boolean;
  enraged?: boolean;
  summonTimer?: number;
  spinAngle?: number;
  spinTimer?: number;
  chargeTimer?: number;
  chargeTime?: number;
  chargeDirX?: number;
  chargeDirY?: number;
  slowTimer?: number;
  slowFactor?: number;
  freezeTimer?: number;
  scatterTimer?: number;
}

export interface BulletState {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  damage: number;
  hostile: boolean;
  reflected: boolean;
  color: string;
  homing?: boolean;
  turnRate?: number;
  /** 用于避免同一颗子弹反复触发诱饵反射。 */
  hitDecoyId?: number;
}

export interface MineState {
  id: number;
  x: number;
  y: number;
  fuse: number;
  radius: number;
  factor: number;
}

export interface ChestState {
  kind: 'anomaly' | 'special';
  x: number;
  y: number;
}

export interface BreakableState {
  id: number;
  x: number;
  y: number;
  radius: number;
}

export interface AllyState {
  id: number;
  x: number;
  y: number;
  radius: number;
  life: number;
  dashTimer: number;
  dashTimerCooldown: number;
  dirX: number;
  dirY: number;
  fast: boolean;
}

export interface HazardState {
  id: number;
  kind: HazardKind;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
  slowFactor?: number;
  slowTime?: number;
  clearBullets?: boolean;
  hits?: number;
  pull?: number;
  healTimer?: number;
  burstOnEnd?: boolean;
  burstRadius?: number;
  burstDamage?: number;
  friendly?: boolean;
  delayOnly?: boolean;
}

export type FxKind =
  | 'dash'
  | 'hit'
  | 'enemyKilled'
  | 'playerHit'
  | 'explosion'
  | 'bossPhase'
  | 'chest'
  | 'shieldBreak'
  | 'gameover'
  | 'break'
  | 'heal'
  | 'warp';

export interface FxEvent {
  kind: FxKind;
  x: number;
  y: number;
  radius?: number;
  value?: number;
  color?: string;
}

const START_X = ARENA.left + 96;
const ENEMY_COLORS = {
  patrol: '#9b6ce6',
  shooter: '#ffb15c',
  charger: '#ffa04f',
  splitter: '#9be86e',
  turret: '#74d7ff',
  shield: '#ffe36c',
  minion: '#d78bff',
  core: '#b7dcff',
  darkPlayer: '#5f5f8a',
  boss: '#ee59a4',
};

const ENEMY_NAMES: Record<Exclude<EnemyKind, 'boss'>, string> = {
  patrol: '穴居史莱姆',
  shooter: '余烬术士',
  charger: '狂奔兽',
  splitter: '裂变史莱姆',
  turret: '哨戒炮台',
  shield: '铁壁守卫',
  minion: '深渊仆从',
  core: '永夜核心',
  darkPlayer: '暗影勇者',
};

const ENEMY_BASE_HP: Record<Exclude<EnemyKind, 'boss'>, number> = {
  patrol: 3,
  shooter: 2,
  charger: 3,
  splitter: 4,
  turret: 2,
  shield: 3,
  minion: 2,
  core: 3,
  darkPlayer: 8,
};

const ENEMY_RADIUS: Record<Exclude<EnemyKind, 'boss'>, number> = {
  patrol: 15,
  shooter: 14,
  charger: 14,
  splitter: 17,
  turret: 15,
  shield: 15,
  minion: 10,
  core: 14,
  darkPlayer: 12,
};

function distance(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function normalize(x: number, y: number): { x: number; y: number } {
  const length = Math.hypot(x, y);
  if (length < 1e-8) return { x: 1, y: 0 };
  return { x: x / length, y: y / length };
}

export class Battle {
  readonly room: number;
  readonly power: number;
  readonly rng: Rng;
  readonly run: RunState;

  time = 0;
  player: PlayerState;
  enemies: EnemyState[] = [];
  bullets: BulletState[] = [];
  mines: MineState[] = [];
  breakables: BreakableState[] = [];
  allies: AllyState[] = [];
  hazards: HazardState[] = [];
  chest: ChestState | null = null;
  outcome: BattleOutcome = 'active';
  clearTimer = CLEAR_DELAY;
  fx: FxEvent[] = [];
  roomKills = 0;
  glassShatterUsed = false;
  breakDrops = 0;

  private nextId = 1;

  constructor(run: RunState, room: number, rng: Rng, power = estimatePower(run)) {
    this.run = run;
    this.room = room;
    this.rng = rng;
    this.power = power;
    run.room = room;

    const maxDashCharges = 1 + anomalyLevel(run, 'double');
    this.player = {
      x: START_X,
      y: ARENA.centerY,
      radius: 11,
      facingX: 1,
      facingY: 0,
      moveX: 0,
      moveY: 0,
      dashTimer: 0,
      dashDirX: 1,
      dashDirY: 0,
      dashSpeed: 0,
      dashStartX: START_X,
      dashStartY: ARENA.centerY,
      dashKind: null,
      dashHitIds: [],
      dashWallIds: [],
      dashBounceCount: 0,
      dashVectorX: 0,
      dashVectorY: 0,
      dashCharges: maxDashCharges,
      maxDashCharges,
      dashCooldown: 0,
      invuln: 0.6,
      shieldCharges: 0,
      shortShieldCharges: 0,
      shortShieldTimer: 0,
      queue: [],
      queueTimer: 0,
      reflectCooldown: 0,
      frostSpawnTimer: 0,
    };

    this.spawnEnemies();
    if (room % 5 !== 0) {
      this.spawnBreakables();
    }
  }

  setMoveInput(x: number, y: number): void {
    const length = Math.hypot(x, y);
    if (length > 1) {
      this.player.moveX = x / length;
      this.player.moveY = y / length;
    } else {
      this.player.moveX = x;
      this.player.moveY = y;
    }
  }

  tryDash(dx?: number, dy?: number): boolean {
    if (this.outcome !== 'active') return false;
    const player = this.player;
    if (player.dashTimer > 0) return false;

    let direction = normalize(dx ?? 0, dy ?? 0);
    if (dx === undefined || dy === undefined || Math.hypot(dx, dy) < 0.01) {
      direction = normalize(player.moveX, player.moveY);
      if (Math.hypot(player.moveX, player.moveY) < 0.01) {
        direction = normalize(player.facingX, player.facingY);
      }
    }

    const kind: DashKind = player.dashCharges > 0 ? 'manual' : 'blood';
    if (player.dashCharges <= 0) {
      if (anomalyLevel(this.run, 'blood') <= 0 || this.run.hp <= 1) {
        return false;
      }
      this.run.hp -= 1;
      this.fx.push({ kind: 'heal', x: player.x, y: player.y, color: '#cc3333' });
    }

    player.queue = [];
    player.queueTimer = 0;
    if (player.dashCharges > 0) {
      player.dashCharges -= 1;
    }
    if (player.dashCooldown <= 0) {
      player.dashCooldown = getDashCooldown(this.run);
    }
    player.facingX = direction.x;
    player.facingY = direction.y;

    if (hasSpecial(this.run, 'guard')) {
      player.shieldCharges = Math.min(MAX_SHIELD, player.shieldCharges + 1);
    }
    if (anomalyLevel(this.run, 'mine') > 0) {
      const mineLevel = anomalyLevel(this.run, 'mine');
      this.mines.push({
        id: this.nextId++,
        x: player.x,
        y: player.y,
        fuse: 1.8,
        radius: MINE_RADIUS[mineLevel],
        factor: mineLevel >= 3 ? 2 : 1,
      });
    }

    this.beginDash(direction.x, direction.y, kind);
    return true;
  }

  tryDashToward(targetX: number, targetY: number): boolean {
    const dx = targetX - this.player.x;
    const dy = targetY - this.player.y;
    if (Math.hypot(dx, dy) < 6) return this.tryDash();
    return this.tryDash(dx, dy);
  }

  update(dt: number): void {
    if (this.outcome === 'dead') return;
    this.time += dt;

    this.updatePlayer(dt);
    if (this.isDead()) return;
    const slowLevel = anomalyLevel(this.run, 'slow');
    const worldDt =
      this.player.dashTimer > 0 && slowLevel > 0 ? dt * [1, 0.3, 0.2, 0.1][slowLevel] : dt;

    if (this.outcome === 'active') {
      this.updateEnemies(worldDt);
      if (this.isDead()) return;
      this.updateBullets(worldDt);
      if (this.isDead()) return;
      this.updateAllies(dt);
      this.updateHazards(dt);
      if (this.isDead()) return;
      this.updateMines(dt);
      if (this.isDead()) return;
    }

    this.enemies = this.enemies.filter((enemy) => !enemy.dead);

    if (this.outcome === 'active') {
      if (this.enemies.length === 0) {
        this.clearTimer -= dt;
        if (this.clearTimer <= 0) {
          this.outcome = 'chest';
          this.chest = {
            kind: this.room % 5 === 0 ? 'special' : 'anomaly',
            x: ARENA.centerX,
            y: ARENA.centerY,
          };
          this.bullets = [];
          this.mines = [];
          this.hazards = [];
          this.allies = [];
          this.fx.push({ kind: 'chest', x: this.chest.x, y: this.chest.y });
        }
      } else {
        this.clearTimer = CLEAR_DELAY;
      }
    }
  }

  drainFx(): FxEvent[] {
    const events = this.fx;
    this.fx = [];
    return events;
  }

  private isDead(): boolean {
    return this.outcome === 'dead';
  }

  damageEnemy(enemy: EnemyState, rawDamage: number, source: DamageSource = 'dash'): void {
    if (enemy.dead || rawDamage <= 0) return;
    const damage = rawDamage;
    if (enemy.kind === 'boss') {
      if (this.isBossProtected(enemy)) return;
      if (enemy.bossType === 'chaos' && source === 'magnet') return;
      if (enemy.bossType === 'chaos' && (enemy.shieldHp ?? 0) > 0) {
        const absorbed = Math.min(enemy.shieldHp ?? 0, damage);
        enemy.shieldHp = Math.max(0, (enemy.shieldHp ?? 0) - absorbed);
        this.fx.push({
          kind: 'hit',
          x: enemy.x,
          y: enemy.y,
          value: absorbed,
          color: '#ffd166',
        });
        if ((enemy.shieldHp ?? 0) <= 0) {
          this.fx.push({ kind: 'shieldBreak', x: enemy.x, y: enemy.y });
        }
        return;
      }
    }

    if ((enemy.shieldHp ?? 0) > 0) {
      const absorbed = Math.min(enemy.shieldHp ?? 0, damage);
      enemy.shieldHp = Math.max(0, (enemy.shieldHp ?? 0) - absorbed);
      this.fx.push({
        kind: 'hit',
        x: enemy.x,
        y: enemy.y,
        value: absorbed,
        color: '#ffe36c',
      });
      if ((enemy.shieldHp ?? 0) <= 0) {
        this.fx.push({ kind: 'shieldBreak', x: enemy.x, y: enemy.y });
      }
      return;
    }

    if (enemy.kind === 'boss' && enemy.phase && enemy.phase < 3) {
      const thresholds = bossThresholds(enemy.maxHp);
      const target =
        enemy.phase === 1 ? thresholds.next : enemy.phase === 2 ? thresholds.final : null;
      if (target !== null && enemy.hp > target && enemy.hp - damage <= target) {
        enemy.hp = target;
        enemy.phase = (enemy.phase + 1) as 2 | 3;
        enemy.attackTimer = Math.max(enemy.attackTimer ?? 1, 1.05);
        if (enemy.bossType === 'chaos') {
          enemy.shieldHp = Math.round([0, 6, 8, 10][enemy.phase] * this.power);
          enemy.maxShieldHp = enemy.shieldHp;
        } else if (enemy.bossType === 'abyss') {
          enemy.summonTimer = Math.min(enemy.summonTimer ?? 1, 0.55);
        }
        this.fx.push({ kind: 'bossPhase', x: enemy.x, y: enemy.y, value: enemy.phase });
        return;
      }
    }

    enemy.hp = Math.max(0, enemy.hp - damage);
    this.fx.push({ kind: 'hit', x: enemy.x, y: enemy.y, value: damage, color: enemy.color });

    if (enemy.hp <= 0) {
      this.killEnemy(enemy, source);
    }
  }

  private spawnEnemies(): void {
    if (this.room % 5 === 0) {
      this.spawnBoss();
      return;
    }

    const count = Math.min(1 + Math.ceil(this.room / 2), 7);
    const pool: Array<Exclude<EnemyKind, 'boss'>> = ['patrol'];
    if (this.room >= 2) pool.push('shooter');
    if (this.room >= 3) pool.push('charger');
    if (this.room >= 6) pool.push('splitter');
    if (this.room >= 8) pool.push('turret');
    if (this.room >= 10) pool.push('shield');

    for (let index = 0; index < count; index += 1) {
      let kind = this.rng.pick(pool);
      if (
        this.room >= 2 &&
        index === count - 1 &&
        !this.enemies.some((e) => e.kind === 'shooter')
      ) {
        kind = 'shooter';
      }
      this.spawnEnemy(kind);
    }
  }

  private enemyHpMultiplier(): number {
    return hasCurse(this.run, 'armor') ? 1.25 : 1;
  }

  private enemyDamage(): number {
    if (this.room >= 20) return 3;
    if (this.room >= 10) return 2;
    return 1;
  }

  private spawnPoint(radius: number): { x: number; y: number } {
    for (let tries = 0; tries < 80; tries += 1) {
      const x = this.rng.range(ARENA.left + radius + 8, ARENA.right - radius - 8);
      const y = this.rng.range(ARENA.top + radius + 8, ARENA.bottom - radius - 8);
      if (distance(x, y, this.player.x, this.player.y) < 150) continue;
      if (
        this.enemies.some((enemy) => distance(x, y, enemy.x, enemy.y) < radius + enemy.radius + 18)
      ) {
        continue;
      }
      return { x, y };
    }
    return {
      x: ARENA.right - radius - 20,
      y: ARENA.top + radius + 20,
    };
  }

  private spawnEnemy(kind: Exclude<EnemyKind, 'boss'>, at?: { x: number; y: number }): EnemyState {
    const radius = ENEMY_RADIUS[kind];
    const point = at ?? this.spawnPoint(radius);
    let maximumHp = Math.max(
      1,
      Math.round(
        ENEMY_BASE_HP[kind] *
          this.power *
          this.enemyHpMultiplier() *
          (kind === 'darkPlayer' ? 0.7 : 1),
      ),
    );
    if (kind === 'darkPlayer') {
      maximumHp = Math.max(3, maximumHp);
    }

    const speed =
      kind === 'patrol'
        ? 56
        : kind === 'shooter'
          ? 46
          : kind === 'charger'
            ? 66
            : kind === 'splitter'
              ? 36
              : kind === 'turret' || kind === 'core'
                ? 0
                : kind === 'minion'
                  ? 88
                  : kind === 'darkPlayer'
                    ? 84
                    : 50;
    const direction =
      kind === 'patrol' || kind === 'splitter'
        ? normalize(this.rng.range(-1, 1), this.rng.range(-1, 1))
        : { x: 0, y: 0 };

    const enemy: EnemyState = {
      id: this.nextId++,
      kind,
      name: ENEMY_NAMES[kind],
      x: point.x,
      y: point.y,
      radius,
      hp: maximumHp,
      maxHp: maximumHp,
      damage: this.enemyDamage(),
      speed,
      color: ENEMY_COLORS[kind],
      dead: false,
      dirX: direction.x,
      dirY: direction.y,
      slowTimer: 0,
      freezeTimer: 0,
    };

    if (kind === 'shooter') {
      enemy.shootTimer = this.rng.range(0.8, 1.8);
    } else if (kind === 'charger' || kind === 'turret' || kind === 'darkPlayer') {
      enemy.attackTimer = this.rng.range(0.8, 1.8);
    }
    if (kind === 'shield') {
      enemy.shieldHp = Math.max(2, Math.round(2 * this.power));
      enemy.maxShieldHp = enemy.shieldHp;
    }

    this.enemies.push(enemy);
    return enemy;
  }

  private spawnBoss(): void {
    const bossId = getBossForRoom(this.room);
    const definition = BOSSES[bossId];
    const maximumHp = Math.max(
      6,
      Math.round(definition.baseHp * this.power * (hasCurse(this.run, 'bossRage') ? 1.2 : 1)),
    );
    const boss: EnemyState = {
      id: this.nextId++,
      kind: 'boss',
      name: definition.name,
      x: ARENA.centerX + 90,
      y: ARENA.centerY,
      radius: 36,
      hp: maximumHp,
      maxHp: maximumHp,
      damage: this.enemyDamage(),
      speed: 44,
      color: definition.color,
      dead: false,
      dirX: -1,
      dirY: 0,
      phase: 1,
      attackTimer: 1.1,
      bossType: bossId,
      summonTimer: 2,
      spinAngle: 0,
      spinTimer: 0,
      scatterTimer: 2.4,
      shieldHp: 0,
      maxShieldHp: 0,
      protected: false,
      hidden: false,
      enraged: false,
    };

    if (bossId === 'chaos') {
      boss.shieldHp = Math.round(6 * this.power);
      boss.maxShieldHp = boss.shieldHp;
    } else if (bossId === 'night') {
      boss.protected = true;
    } else if (bossId === 'nameless') {
      boss.protected = true;
      boss.hidden = true;
    }

    this.enemies.push(boss);

    if (bossId === 'night') {
      for (let index = 0; index < 3; index += 1) {
        const angle = (index / 3) * Math.PI * 2 + this.rng.range(-0.3, 0.3);
        this.spawnEnemy('core', {
          x: clamp(boss.x + Math.cos(angle) * 140, ARENA.left + 32, ARENA.right - 32),
          y: clamp(boss.y + Math.sin(angle) * 100, ARENA.top + 32, ARENA.bottom - 32),
        });
      }
    } else if (bossId === 'nameless') {
      const dark = this.spawnEnemy('darkPlayer', {
        x: ARENA.centerX + 190,
        y: ARENA.centerY,
      });
      dark.attackTimer = 0.8;
    }
  }

  private spawnBreakables(): void {
    const count = Math.min(3 + Math.floor(this.room / 3), 7);
    let placed = 0;
    for (let tries = 0; tries < 180 && placed < count; tries += 1) {
      const radius = this.rng.range(15, 21);
      const x = this.rng.range(ARENA.left + radius + 18, ARENA.right - radius - 18);
      const y = this.rng.range(ARENA.top + radius + 18, ARENA.bottom - radius - 18);
      if (Math.abs(y - ARENA.centerY) < 54) continue;
      if (distance(x, y, this.player.x, this.player.y) < 130) continue;
      if (this.enemies.some((enemy) => distance(x, y, enemy.x, enemy.y) < 58)) continue;
      if (
        this.breakables.some(
          (breakable) => distance(x, y, breakable.x, breakable.y) < radius + breakable.radius + 42,
        )
      ) {
        continue;
      }
      this.breakables.push({ id: this.nextId++, x, y, radius });
      placed += 1;
    }
  }

  private beginDash(dirX: number, dirY: number, kind: DashKind, distanceOverride?: number): void {
    const player = this.player;
    const direction = normalize(dirX, dirY);
    const dashDistance = distanceOverride ?? getDashDistance(this.run);
    player.dashDirX = direction.x;
    player.dashDirY = direction.y;
    player.dashTimer = DASH_TIME;
    player.dashSpeed = dashDistance / DASH_TIME;
    player.dashStartX = player.x;
    player.dashStartY = player.y;
    player.dashKind = kind;
    player.dashHitIds = [];
    player.dashWallIds = [];
    player.dashBounceCount = 0;
    player.dashVectorX = 0;
    player.dashVectorY = 0;
    player.frostSpawnTimer = 0;
    const glassBonus =
      kind === 'manual' || kind === 'blood'
        ? GLASS_IFRAME_BONUS[anomalyLevel(this.run, 'glass')]
        : 0;
    player.invuln = Math.max(
      player.invuln,
      kind === 'manual' || kind === 'blood'
        ? DASH_TIME + DASH_GRACE_TIME + glassBonus
        : DERIVED_IFRAME,
    );
    this.fx.push({ kind: 'dash', x: player.x, y: player.y, color: kind });
  }

  private updatePlayer(dt: number): void {
    const player = this.player;
    player.invuln = Math.max(0, player.invuln - dt);
    player.reflectCooldown = Math.max(0, player.reflectCooldown - dt);
    if (player.shortShieldTimer > 0) {
      player.shortShieldTimer = Math.max(0, player.shortShieldTimer - dt);
      if (player.shortShieldTimer <= 0) {
        player.shortShieldCharges = 0;
      }
    }

    if (player.dashCooldown > 0) {
      player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    }
    if (player.dashCooldown <= 0 && player.dashCharges < player.maxDashCharges) {
      player.dashCharges += 1;
      if (player.dashCharges < player.maxDashCharges) {
        player.dashCooldown = getDashCooldown(this.run);
      }
    }

    if (player.dashTimer > 0) {
      this.advanceDash(dt);
      return;
    }

    this.movePlayerWithInput(dt);

    if (player.queue.length > 0) {
      player.queueTimer -= dt;
      if (player.queueTimer <= 0) {
        const next = player.queue.shift();
        if (next) {
          player.queueTimer = player.queue[0]?.delay ?? 0;
          this.beginDash(next.dirX, next.dirY, next.kind, next.distance ?? undefined);
        }
      }
    }
  }

  private advanceDash(dt: number): void {
    const player = this.player;
    const stepTime = Math.min(dt, player.dashTimer);
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    const stepDistance = player.dashSpeed * stepTime;
    const substeps = 4;
    const frostLevel = anomalyLevel(this.run, 'frost');
    let blocked = false;

    for (let step = 0; step < substeps && stepTime > 0; step += 1) {
      const stepX = (player.dashDirX * stepDistance) / substeps;
      const stepY = (player.dashDirY * stepDistance) / substeps;
      player.dashVectorX += stepX;
      player.dashVectorY += stepY;
      blocked = this.moveDashSubstep(stepX, stepY);

      if (frostLevel > 0) {
        player.frostSpawnTimer -= stepTime / substeps;
        if (player.frostSpawnTimer <= 0) {
          player.frostSpawnTimer = 0.055;
          this.spawnFrostPatch(player.x, player.y, frostLevel);
        }
      }

      this.checkDashHits();
      if (blocked || this.isDead()) break;
    }

    this.reflectBullets();
    if (player.dashTimer <= 0 || blocked) {
      this.finishDash();
    }
  }

  private moveDashSubstep(dx: number, dy: number): boolean {
    const player = this.player;
    const boundaryLevel = anomalyLevel(this.run, 'boundary');
    const bounceLimit = anomalyLevel(this.run, 'bounce');
    const minX = ARENA.left + player.radius;
    const maxX = ARENA.right - player.radius;
    const minY = ARENA.top + player.radius;
    const maxY = ARENA.bottom - player.radius;
    const spanX = maxX - minX;
    const spanY = maxY - minY;
    let nx = player.x + dx;
    let ny = player.y + dy;
    let blocked = false;

    if (nx < minX || nx > maxX) {
      if (boundaryLevel >= 1) {
        nx = nx < minX ? nx + spanX : nx - spanX;
        this.handleBoundaryExit(nx, ny);
      } else if (bounceLimit > 0 && player.dashBounceCount < bounceLimit) {
        player.dashDirX *= -1;
        player.dashBounceCount += 1;
        nx = clamp(nx, minX, maxX);
      } else {
        nx = clamp(nx, minX, maxX);
        blocked = true;
      }
    }

    if (ny < minY || ny > maxY) {
      if (boundaryLevel >= 2) {
        ny = ny < minY ? ny + spanY : ny - spanY;
        this.handleBoundaryExit(nx, ny);
      } else if (bounceLimit > 0 && player.dashBounceCount < bounceLimit) {
        player.dashDirY *= -1;
        player.dashBounceCount += 1;
        ny = clamp(ny, minY, maxY);
      } else {
        ny = clamp(ny, minY, maxY);
        blocked = true;
      }
    }

    const phaseLevel = anomalyLevel(this.run, 'phase');
    const fragileLevel = anomalyLevel(this.run, 'fragile');
    for (const breakable of [...this.breakables]) {
      if (distance(nx, ny, breakable.x, breakable.y) >= player.radius + breakable.radius) {
        continue;
      }

      if (phaseLevel > 0) {
        if (!player.dashWallIds.includes(breakable.id)) {
          player.dashWallIds.push(breakable.id);
          if (phaseLevel >= 2) {
            player.dashCooldown = Math.max(0, player.dashCooldown * 0.7);
          }
          if (phaseLevel >= 3) {
            this.explode(breakable.x, breakable.y, 46, this.getDashDamage());
          }
        }
        if (fragileLevel > 0 && hasSynergy(this.run, 'phase_smash')) {
          this.breakBreakable(breakable);
        }
        continue;
      }

      if (fragileLevel > 0) {
        this.breakBreakable(breakable);
        continue;
      }

      if (bounceLimit > 0 && player.dashBounceCount < bounceLimit) {
        const normal = normalize(nx - breakable.x, ny - breakable.y);
        const dot = player.dashDirX * normal.x + player.dashDirY * normal.y;
        player.dashDirX -= 2 * dot * normal.x;
        player.dashDirY -= 2 * dot * normal.y;
        player.dashBounceCount += 1;
        nx = clamp(breakable.x + normal.x * (player.radius + breakable.radius + 0.5), minX, maxX);
        ny = clamp(breakable.y + normal.y * (player.radius + breakable.radius + 0.5), minY, maxY);
      } else {
        nx = player.x;
        ny = player.y;
        blocked = true;
        break;
      }
    }

    player.x = clamp(nx, minX, maxX);
    player.y = clamp(ny, minY, maxY);
    return blocked;
  }

  private movePlayerWithInput(dt: number): void {
    const player = this.player;
    let { moveX, moveY } = player;
    const length = Math.hypot(moveX, moveY);
    if (length < 0.01) return;
    moveX /= Math.max(1, length);
    moveY /= Math.max(1, length);
    let nx = clamp(
      player.x + moveX * PLAYER_SPEED * dt,
      ARENA.left + player.radius,
      ARENA.right - player.radius,
    );
    let ny = clamp(
      player.y + moveY * PLAYER_SPEED * dt,
      ARENA.top + player.radius,
      ARENA.bottom - player.radius,
    );
    for (const breakable of this.breakables) {
      if (distance(nx, ny, breakable.x, breakable.y) >= player.radius + breakable.radius) continue;
      const normal = normalize(nx - breakable.x, ny - breakable.y);
      nx = breakable.x + normal.x * (player.radius + breakable.radius + 0.2);
      ny = breakable.y + normal.y * (player.radius + breakable.radius + 0.2);
    }
    player.x = clamp(nx, ARENA.left + player.radius, ARENA.right - player.radius);
    player.y = clamp(ny, ARENA.top + player.radius, ARENA.bottom - player.radius);
    player.facingX = moveX;
    player.facingY = moveY;
  }

  private getDashDamage(): number {
    return getPlayerHitDamage(this.run, this.getAllyCount());
  }

  private getAllyCount(): number {
    return Math.min(5, this.allies.length + this.mines.length);
  }

  private addShortShield(charges: number, duration: number): void {
    if (charges <= 0) return;
    this.player.shortShieldCharges = Math.min(MAX_SHIELD, this.player.shortShieldCharges + charges);
    this.player.shortShieldTimer = Math.max(this.player.shortShieldTimer, duration);
  }

  private breakBreakable(breakable: BreakableState): void {
    const index = this.breakables.indexOf(breakable);
    if (index < 0) return;
    this.breakables.splice(index, 1);
    this.fx.push({
      kind: 'break',
      x: breakable.x,
      y: breakable.y,
      radius: breakable.radius,
      color: '#ffaa44',
    });

    const fragileLevel = anomalyLevel(this.run, 'fragile');
    if (fragileLevel >= 2) {
      this.addShortShield(1, 4);
      this.player.dashCooldown = Math.max(0, this.player.dashCooldown - 0.15);
    }
    if (fragileLevel >= 3) {
      for (const enemy of this.enemies) {
        if (enemy.dead || enemy.hidden) continue;
        const dx = enemy.x - breakable.x;
        const dy = enemy.y - breakable.y;
        const gap = Math.hypot(dx, dy) || 1;
        if (gap < 82) {
          const push = enemy.kind === 'boss' ? 10 : 26;
          enemy.x = clamp(
            enemy.x + (dx / gap) * push,
            ARENA.left + enemy.radius,
            ARENA.right - enemy.radius,
          );
          enemy.y = clamp(
            enemy.y + (dy / gap) * push,
            ARENA.top + enemy.radius,
            ARENA.bottom - enemy.radius,
          );
        }
      }
      this.clearHostileBullets(breakable.x, breakable.y, 82);
    }
    if (fragileLevel > 0) {
      this.tryBreakDrop();
    }
    if (
      anomalyLevel(this.run, 'bounce') > 0 &&
      !hasSynergy(this.run, 'fragile_bounce') &&
      this.player.dashBounceCount < anomalyLevel(this.run, 'bounce')
    ) {
      this.player.dashBounceCount += 1;
    }
  }

  private tryBreakDrop(): void {
    if (this.breakDrops >= 3) return;
    this.breakDrops += 1;
    const roll = this.rng.next();
    if (roll < 0.45) {
      const healed = healRun(this.run, 1);
      if (healed > 0) {
        this.fx.push({ kind: 'heal', x: this.player.x, y: this.player.y, color: '#ff6688' });
      }
    } else if (roll < 0.82) {
      this.addShortShield(1, 4);
      this.fx.push({ kind: 'shieldBreak', x: this.player.x, y: this.player.y });
    } else {
      const eligible = ANOMALY_IDS.filter(
        (id) =>
          anomalyLevel(this.run, id) > 0 && (this.run.anomalies[id] ?? 0) < ANOMALIES[id].maxLevel,
      );
      if (eligible.length > 0) {
        const id = this.rng.pick(eligible);
        this.run.anomalies[id] = (this.run.anomalies[id] ?? 0) + 1;
        this.fx.push({
          kind: 'break',
          x: this.player.x,
          y: this.player.y,
          color: ANOMALIES[id].color,
        });
      } else {
        const healed = healRun(this.run, 1);
        if (healed > 0) {
          this.fx.push({ kind: 'heal', x: this.player.x, y: this.player.y, color: '#ff6688' });
        }
      }
    }
  }

  private clearHostileBullets(x: number, y: number, radius: number): void {
    this.bullets = this.bullets.filter(
      (bullet) => !bullet.hostile || distance(bullet.x, bullet.y, x, y) > radius,
    );
  }

  private spawnFrostPatch(x: number, y: number, level: number): void {
    const radius = FROST_RADIUS[level];
    const life = FROST_TIME[level];
    this.hazards.push({
      id: this.nextId++,
      kind: 'frost',
      x,
      y,
      radius,
      life,
      maxLife: life,
      damage: 0,
      slowFactor: FROST_SPEED[level],
      slowTime: 0.35,
    });
    if (this.hazards.length > 160) {
      this.hazards = this.hazards
        .filter((hazard) => hazard.kind !== 'frost')
        .concat(this.hazards.filter((hazard) => hazard.kind === 'frost').slice(-80));
    }
  }

  private handleBoundaryExit(x: number, y: number): void {
    if (anomalyLevel(this.run, 'boundary') < 3) return;
    this.clearHostileBullets(x, y, 86);
    this.applySlowInRadius(x, y, 96, 0.55, 1.2);
    this.fx.push({ kind: 'warp', x, y, radius: 86 });
  }

  private applySlow(enemy: EnemyState, factor: number, duration: number): void {
    enemy.slowFactor = Math.min(enemy.slowFactor ?? 1, factor);
    enemy.slowTimer = Math.max(enemy.slowTimer ?? 0, duration);
  }

  private applySlowInRadius(
    x: number,
    y: number,
    radius: number,
    factor: number,
    duration: number,
  ): void {
    for (const enemy of [...this.enemies]) {
      if (enemy.dead || enemy.hidden || enemy.kind === 'core') continue;
      if (distance(x, y, enemy.x, enemy.y) >= radius + enemy.radius) continue;
      this.applySlow(enemy, factor, duration);
    }
  }

  private checkDashHits(): void {
    const player = this.player;
    const damage = this.getDashDamage();
    const swapLevel = anomalyLevel(this.run, 'swap');
    for (const enemy of this.enemies) {
      if (enemy.dead || player.dashHitIds.includes(enemy.id)) continue;
      if (distance(player.x, player.y, enemy.x, enemy.y) < player.radius + enemy.radius + 2) {
        player.dashHitIds.push(enemy.id);
        this.damageEnemy(enemy, damage, 'dash');
        if (
          swapLevel > 0 &&
          !enemy.dead &&
          !enemy.hidden &&
          this.breakables.every(
            (breakable) =>
              distance(enemy.x, enemy.y, breakable.x, breakable.y) >=
              player.radius + breakable.radius + 1,
          )
        ) {
          const swapX = enemy.x;
          const swapY = enemy.y;
          enemy.x = player.x;
          enemy.y = player.y;
          player.x = swapX;
          player.y = swapY;
          if (swapLevel >= 2) {
            player.invuln = Math.max(player.invuln, 0.5);
          }
          if (swapLevel >= 3) {
            this.explodeAt(enemy.x, enemy.y, 45, damage);
          }
        }
      }
    }
  }

  private reflectBullets(): void {
    const level = anomalyLevel(this.run, 'magnet');
    if (level <= 0) return;
    const radius = MAGNET_RADIUS[level];
    for (const bullet of this.bullets) {
      if (!bullet.hostile) continue;
      if (distance(bullet.x, bullet.y, this.player.x, this.player.y) > radius) continue;
      bullet.hostile = false;
      bullet.reflected = true;
      bullet.vx *= -1;
      bullet.vy *= -1;
      bullet.life = 3;
      bullet.damage = level >= 3 ? 2 : 1;
      bullet.color = '#6fe8ff';
    }
  }

  private finishDash(): void {
    const player = this.player;
    const finishedKind = player.dashKind;
    player.dashTimer = 0;
    const damage = this.getDashDamage();
    const burstLevel = anomalyLevel(this.run, 'burst');
    const delayLevel = anomalyLevel(this.run, 'delay');
    const gravityLevel = anomalyLevel(this.run, 'gravity');
    const burstDamage = damage * getBurstFactor(this.run);
    const burstRadius = getBurstRadius(this.run);
    const slowBurst = hasSynergy(this.run, 'slow_burst');
    const gravityBurst = hasSynergy(this.run, 'gravity_burst');
    let burstHandled = false;

    if (delayLevel > 0 && burstLevel > 0 && slowBurst) {
      const mergedRadius = Math.max(burstRadius, DELAY_RADIUS[delayLevel]) * 1.5;
      this.scheduleDelayedBlast(player.x, player.y, mergedRadius, burstDamage + damage, delayLevel);
      burstHandled = true;
    } else if (delayLevel > 0) {
      this.scheduleDelayedBlast(player.x, player.y, DELAY_RADIUS[delayLevel], damage, delayLevel);
    }

    if (gravityLevel > 0) {
      const useGravityBurst = gravityBurst && burstLevel > 0 && !burstHandled;
      this.spawnGravityWell(
        player.x,
        player.y,
        gravityLevel,
        useGravityBurst ? burstRadius * 1.25 : undefined,
        useGravityBurst ? burstDamage : undefined,
      );
      if (useGravityBurst) burstHandled = true;
    }

    if (burstLevel > 0 && !burstHandled) {
      this.explodeAt(player.x, player.y, burstRadius, burstDamage);
    }

    if (anomalyLevel(this.run, 'decoy') > 0) {
      this.spawnDecoy(player.x, player.y, anomalyLevel(this.run, 'decoy'));
    }
    if (finishedKind === 'blood' && anomalyLevel(this.run, 'blood') >= 3) {
      this.spawnBloodMist(player.x, player.y);
    }

    if (finishedKind === 'manual' || finishedKind === 'blood') {
      const dx = player.dashVectorX;
      const dy = player.dashVectorY;
      const displacement = Math.hypot(dx, dy);
      const echoLevel = anomalyLevel(this.run, 'echo');
      const returnLevel = anomalyLevel(this.run, 'return');
      const queue: QueuedDash[] = [];

      for (let index = 0; index < echoLevel; index += 1) {
        queue.push({
          kind: 'echo',
          dirX: player.dashDirX,
          dirY: player.dashDirY,
          distance: null,
          delay: ECHO_DELAY,
        });
      }

      if (returnLevel > 0 && displacement > 3) {
        const returnDirX = -dx / displacement;
        const returnDirY = -dy / displacement;
        queue.push({
          kind: 'return',
          dirX: returnDirX,
          dirY: returnDirY,
          distance: displacement,
          delay: RETURN_DELAY[returnLevel],
        });

        if (hasSynergy(this.run, 'time_loop') && echoLevel > 0) {
          for (let index = 0; index < echoLevel; index += 1) {
            queue.push({
              kind: 'echo',
              dirX: returnDirX,
              dirY: returnDirY,
              distance: null,
              delay: ECHO_DELAY,
            });
          }
        }
      }

      player.queue = queue;
      player.queueTimer = queue[0]?.delay ?? 0;
    }

    player.dashKind = null;
  }

  private scheduleDelayedBlast(
    x: number,
    y: number,
    radius: number,
    damage: number,
    delayLevel: number,
  ): void {
    this.hazards.push({
      id: this.nextId++,
      kind: 'delayedBlast',
      x,
      y,
      radius,
      life: 0.65,
      maxLife: 0.65,
      damage,
      slowFactor: delayLevel >= 2 ? 0.55 : undefined,
      slowTime: delayLevel >= 2 ? 1.4 : undefined,
      clearBullets: delayLevel >= 3,
      friendly: true,
    });
  }

  private spawnGravityWell(
    x: number,
    y: number,
    gravityLevel: number,
    burstRadius?: number,
    burstDamage?: number,
  ): void {
    if (this.hazards.filter((hazard) => hazard.kind === 'gravityWell').length >= 5) {
      this.hazards = this.hazards
        .filter((hazard) => hazard.kind !== 'gravityWell')
        .concat(this.hazards.filter((hazard) => hazard.kind === 'gravityWell').slice(-3));
    }
    this.hazards.push({
      id: this.nextId++,
      kind: 'gravityWell',
      x,
      y,
      radius: GRAVITY_RADIUS[gravityLevel],
      life: GRAVITY_TIME[gravityLevel],
      maxLife: GRAVITY_TIME[gravityLevel],
      damage: 0,
      pull: 135 + gravityLevel * 25,
      clearBullets: gravityLevel >= 3,
      burstOnEnd: burstRadius !== undefined,
      burstRadius,
      burstDamage: burstDamage ?? 0,
      friendly: true,
    });
  }

  private spawnDecoy(x: number, y: number, decoyLevel: number): void {
    const existing = this.hazards.filter((hazard) => hazard.kind === 'decoy');
    if (existing.length >= 3) {
      const oldest = existing[0];
      this.hazards = this.hazards.filter((hazard) => hazard !== oldest);
    }
    this.hazards.push({
      id: this.nextId++,
      kind: 'decoy',
      x,
      y,
      radius: DECOY_RADIUS,
      life: DECOY_LIFE[decoyLevel],
      maxLife: DECOY_LIFE[decoyLevel],
      damage: 0,
      hits: DECOY_HITS[decoyLevel],
      friendly: true,
    });
  }

  private spawnBloodMist(x: number, y: number): void {
    const life = 2.2 + (hasSynergy(this.run, 'blood_cycle') ? 0.5 : 0);
    this.hazards.push({
      id: this.nextId++,
      kind: 'bloodMist',
      x,
      y,
      radius: 86,
      life,
      maxLife: life,
      damage: 0,
      slowFactor: 0.65,
      slowTime: 0.4,
      healTimer: 0.7,
      friendly: true,
    });
  }

  private updateEnemies(dt: number): void {
    for (const enemy of [...this.enemies]) {
      if (enemy.dead) continue;
      if (enemy.freezeTimer && enemy.freezeTimer > 0) {
        enemy.freezeTimer = Math.max(0, enemy.freezeTimer - dt);
        if (enemy.freezeTimer > 0) continue;
      }

      let slow = 1;
      if (enemy.slowTimer && enemy.slowTimer > 0) {
        enemy.slowTimer = Math.max(0, enemy.slowTimer - dt);
        if (enemy.slowTimer > 0) {
          slow = enemy.slowFactor ?? 1;
        } else {
          enemy.slowFactor = 1;
        }
      }
      const mania = hasCurse(this.run, 'mania');
      const moveDt = dt * slow * (mania ? 1.2 : 1);
      const attackDt = dt * slow * (mania ? 1.15 : 1);

      switch (enemy.kind) {
        case 'patrol':
          this.updatePatrol(enemy, moveDt);
          break;
        case 'shooter':
          this.updateShooter(enemy, moveDt, attackDt);
          break;
        case 'charger':
          this.updateCharger(enemy, moveDt, attackDt);
          break;
        case 'splitter':
          this.updateSplitter(enemy, moveDt);
          break;
        case 'turret':
          this.updateTurret(enemy, attackDt);
          break;
        case 'shield':
          this.updateShieldEnemy(enemy, moveDt);
          break;
        case 'minion':
          this.updateMinion(enemy, moveDt);
          break;
        case 'core':
          break;
        case 'darkPlayer':
          this.updateDarkPlayer(enemy, moveDt, attackDt);
          break;
        case 'boss':
          this.updateBoss(enemy, moveDt, attackDt);
          break;
      }

      if (this.outcome !== 'active') return;
      if (enemy.dead || enemy.hidden) continue;

      if (
        distance(enemy.x, enemy.y, this.player.x, this.player.y) <
        enemy.radius + this.player.radius + 1
      ) {
        if (hasSpecial(this.run, 'tank') && this.player.reflectCooldown <= 0) {
          this.player.reflectCooldown = 0.45;
          const tankLevel = specialLevel(this.run, 'tank');
          this.damageEnemy(
            enemy,
            1 + Math.floor(this.run.maxHp / 5) + (tankLevel >= 2 ? tankLevel - 1 : 0),
            'reflect',
          );
          this.player.invuln = Math.max(this.player.invuln, 0.12);
          if (enemy.dead) continue;
        }
        this.hitPlayer(enemy.damage);
        if (this.outcome !== 'active') return;
      }
    }
  }

  private getActiveDecoy(): HazardState | undefined {
    return this.hazards.find(
      (hazard) => hazard.kind === 'decoy' && hazard.life > 0 && (hazard.hits ?? 0) > 0,
    );
  }

  private getAimPoint(): { x: number; y: number } {
    const decoy = this.getActiveDecoy();
    return decoy ? { x: decoy.x, y: decoy.y } : { x: this.player.x, y: this.player.y };
  }

  private getLurePoint(enemy: EnemyState): { x: number; y: number } {
    if (enemy.kind === 'boss' || enemy.kind === 'darkPlayer' || enemy.kind === 'core') {
      return { x: this.player.x, y: this.player.y };
    }
    return this.getAimPoint();
  }

  private moveEnemyToward(
    enemy: EnemyState,
    x: number,
    y: number,
    speed: number,
    dt: number,
  ): void {
    const dx = x - enemy.x;
    const dy = y - enemy.y;
    const gap = Math.hypot(dx, dy) || 1;
    enemy.x = clamp(
      enemy.x + (dx / gap) * speed * dt,
      ARENA.left + enemy.radius,
      ARENA.right - enemy.radius,
    );
    enemy.y = clamp(
      enemy.y + (dy / gap) * speed * dt,
      ARENA.top + enemy.radius,
      ARENA.bottom - enemy.radius,
    );
  }

  private updatePatrol(enemy: EnemyState, dt: number): void {
    if (this.getActiveDecoy()) {
      const target = this.getAimPoint();
      this.moveEnemyToward(enemy, target.x, target.y, enemy.speed, dt);
      return;
    }
    enemy.x += enemy.dirX * enemy.speed * dt;
    if (enemy.x < ARENA.left + enemy.radius || enemy.x > ARENA.right - enemy.radius) {
      enemy.x = clamp(enemy.x, ARENA.left + enemy.radius, ARENA.right - enemy.radius);
      enemy.dirX *= -1;
    }
    enemy.y += enemy.dirY * enemy.speed * dt;
    if (enemy.y < ARENA.top + enemy.radius || enemy.y > ARENA.bottom - enemy.radius) {
      enemy.y = clamp(enemy.y, ARENA.top + enemy.radius, ARENA.bottom - enemy.radius);
      enemy.dirY *= -1;
    }
  }

  private updateShooter(enemy: EnemyState, moveDt: number, attackDt: number): void {
    const target = this.getAimPoint();
    const dx = target.x - enemy.x;
    const dy = target.y - enemy.y;
    const gap = Math.hypot(dx, dy) || 1;
    if (gap < 145) {
      enemy.x -= (dx / gap) * enemy.speed * moveDt;
      enemy.y -= (dy / gap) * enemy.speed * moveDt;
    } else if (gap > 235) {
      enemy.x += (dx / gap) * enemy.speed * moveDt;
      enemy.y += (dy / gap) * enemy.speed * moveDt;
    }
    enemy.x = clamp(enemy.x, ARENA.left + enemy.radius, ARENA.right - enemy.radius);
    enemy.y = clamp(enemy.y, ARENA.top + enemy.radius, ARENA.bottom - enemy.radius);

    enemy.shootTimer = (enemy.shootTimer ?? 1) - attackDt;
    if ((enemy.shootTimer ?? 1) <= 0) {
      enemy.shootTimer = 2.4;
      this.spawnBullet(enemy.x, enemy.y, Math.atan2(dy, dx), 170, enemy.damage, '#ffb46b');
    }
  }

  private updateCharger(enemy: EnemyState, moveDt: number, attackDt: number): void {
    const target = this.getAimPoint();
    const dx = target.x - enemy.x;
    const dy = target.y - enemy.y;
    const gap = Math.hypot(dx, dy) || 1;

    if ((enemy.chargeTimer ?? 0) > 0) {
      enemy.chargeTimer = Math.max(0, (enemy.chargeTimer ?? 0) - attackDt);
      if ((enemy.chargeTimer ?? 0) <= 0) {
        enemy.chargeTime = 0.34;
        enemy.chargeDirX = dx / gap;
        enemy.chargeDirY = dy / gap;
      }
      return;
    }

    if ((enemy.chargeTime ?? 0) > 0) {
      enemy.chargeTime = Math.max(0, (enemy.chargeTime ?? 0) - moveDt);
      const step = 335 * moveDt;
      const nx = clamp(
        enemy.x + (enemy.chargeDirX ?? 0) * step,
        ARENA.left + enemy.radius,
        ARENA.right - enemy.radius,
      );
      const ny = clamp(
        enemy.y + (enemy.chargeDirY ?? 0) * step,
        ARENA.top + enemy.radius,
        ARENA.bottom - enemy.radius,
      );
      const hitWall = nx === enemy.x && (enemy.chargeDirX ?? 0) !== 0;
      enemy.x = nx;
      enemy.y = ny;
      if (hitWall || ny === enemy.y) {
        enemy.chargeTime = 0;
      }
      return;
    }

    if (gap > 86) {
      this.moveEnemyToward(enemy, target.x, target.y, enemy.speed * 0.55, moveDt);
    }
    enemy.attackTimer = (enemy.attackTimer ?? 1) - attackDt;
    if ((enemy.attackTimer ?? 1) <= 0) {
      enemy.attackTimer = 2.3;
      enemy.chargeTimer = 0.5;
    }
  }

  private updateSplitter(enemy: EnemyState, dt: number): void {
    const target = this.getAimPoint();
    this.moveEnemyToward(enemy, target.x, target.y, enemy.speed, dt);
  }

  private updateTurret(enemy: EnemyState, attackDt: number): void {
    enemy.attackTimer = (enemy.attackTimer ?? 1) - attackDt;
    if ((enemy.attackTimer ?? 1) > 0) return;
    enemy.attackTimer = 2.1;
    const count = 5;
    const offset = this.time * 0.4;
    for (let index = 0; index < count; index += 1) {
      this.spawnBullet(
        enemy.x,
        enemy.y,
        offset + (index / count) * Math.PI * 2,
        92,
        enemy.damage,
        '#74d7ff',
      );
    }
  }

  private updateShieldEnemy(enemy: EnemyState, dt: number): void {
    const target = this.getAimPoint();
    this.moveEnemyToward(enemy, target.x, target.y, enemy.speed, dt);
  }

  private updateMinion(enemy: EnemyState, dt: number): void {
    const target = this.getAimPoint();
    this.moveEnemyToward(enemy, target.x, target.y, enemy.speed, dt);
  }

  private updateDarkPlayer(enemy: EnemyState, moveDt: number, attackDt: number): void {
    const dx = this.player.x - enemy.x;
    const dy = this.player.y - enemy.y;
    const gap = Math.hypot(dx, dy) || 1;
    if ((enemy.chargeTime ?? 0) > 0) {
      enemy.chargeTime = Math.max(0, (enemy.chargeTime ?? 0) - moveDt);
      const step = 340 * moveDt;
      enemy.x = clamp(
        enemy.x + (enemy.chargeDirX ?? 0) * step,
        ARENA.left + enemy.radius,
        ARENA.right - enemy.radius,
      );
      enemy.y = clamp(
        enemy.y + (enemy.chargeDirY ?? 0) * step,
        ARENA.top + enemy.radius,
        ARENA.bottom - enemy.radius,
      );
      return;
    }
    if (gap > 46) {
      this.moveEnemyToward(enemy, this.player.x, this.player.y, enemy.speed, moveDt);
    }
    enemy.attackTimer = (enemy.attackTimer ?? 1) - attackDt;
    if ((enemy.attackTimer ?? 1) <= 0 && gap < 190) {
      enemy.attackTimer = 1.6;
      enemy.chargeTime = 0.16;
      enemy.chargeDirX = dx / gap;
      enemy.chargeDirY = dy / gap;
    }
  }

  private isBossProtected(boss: EnemyState): boolean {
    if (boss.kind !== 'boss') return false;
    if (boss.hidden) return true;
    if (boss.bossType === 'abyss') {
      return this.enemies.some((enemy) => !enemy.dead && enemy.kind === 'minion');
    }
    if (boss.bossType === 'night') {
      return this.enemies.some((enemy) => !enemy.dead && enemy.kind === 'core');
    }
    if (boss.bossType === 'nameless') {
      return this.enemies.some((enemy) => !enemy.dead && enemy.kind === 'darkPlayer');
    }
    return false;
  }

  private updateBoss(boss: EnemyState, moveDt: number, attackDt: number): void {
    const bossType = boss.bossType ?? 'abyss';
    if (bossType === 'nameless' && boss.hidden) {
      const hasDark = this.enemies.some((enemy) => !enemy.dead && enemy.kind === 'darkPlayer');
      if (!hasDark) {
        boss.hidden = false;
        boss.protected = false;
        boss.attackTimer = 1;
        this.fx.push({
          kind: 'bossPhase',
          x: boss.x,
          y: boss.y,
          value: boss.phase ?? 1,
          color: 'reveal',
        });
      }
      return;
    }

    const wasProtected = boss.protected ?? false;
    boss.protected = this.isBossProtected(boss);
    if (bossType === 'night' && wasProtected && !boss.protected && !boss.enraged) {
      boss.enraged = true;
      this.fx.push({
        kind: 'bossPhase',
        x: boss.x,
        y: boss.y,
        value: boss.phase ?? 1,
        color: 'enraged',
      });
    }

    const phase = boss.phase ?? 1;
    const enraged = boss.enraged ? 1.25 : 1;
    const dx = this.player.x - boss.x;
    const dy = this.player.y - boss.y;
    const gap = Math.hypot(dx, dy) || 1;
    if (bossType === 'abyss') {
      this.updateBossAbyss(boss, phase, moveDt * enraged, attackDt * enraged, dx, dy, gap);
    } else if (bossType === 'void') {
      this.updateBossVoid(boss, phase, moveDt * enraged, attackDt * enraged, dx, dy, gap);
    } else if (bossType === 'chaos') {
      this.updateBossChaos(boss, phase, moveDt * enraged, attackDt * enraged, dx, dy, gap);
    } else if (bossType === 'night') {
      this.updateBossNight(boss, phase, attackDt * enraged);
    } else {
      this.updateBossNameless(boss, phase, moveDt * enraged, attackDt * enraged, dx, dy, gap);
    }
  }

  private updateBossAbyss(
    boss: EnemyState,
    phase: number,
    moveDt: number,
    attackDt: number,
    dx: number,
    dy: number,
    gap: number,
  ): void {
    const speed = phase === 1 ? 30 : phase === 2 ? 45 : 60;
    if (gap > 95) {
      this.moveEnemyToward(boss, this.player.x, this.player.y, speed, moveDt);
    }

    boss.summonTimer = (boss.summonTimer ?? 0) - attackDt;
    if ((boss.summonTimer ?? 0) <= 0) {
      boss.summonTimer = phase === 1 ? 3.4 : phase === 2 ? 2.8 : 2.3;
      const currentMinions = this.enemies.filter(
        (enemy) => !enemy.dead && enemy.kind === 'minion',
      ).length;
      const toSpawn = Math.min(2, 4 - currentMinions);
      for (let index = 0; index < toSpawn; index += 1) {
        const angle = (index / Math.max(1, toSpawn)) * Math.PI * 2 + this.rng.range(0, 1);
        this.spawnEnemy('minion', {
          x: clamp(boss.x + Math.cos(angle) * 55, ARENA.left + 24, ARENA.right - 24),
          y: clamp(boss.y + Math.sin(angle) * 55, ARENA.top + 24, ARENA.bottom - 24),
        });
      }
      if (toSpawn > 0) {
        this.fx.push({ kind: 'warp', x: boss.x, y: boss.y, radius: 70, color: boss.color });
      }
    }

    boss.attackTimer = (boss.attackTimer ?? 1) - attackDt;
    if ((boss.attackTimer ?? 1) > 0) return;
    boss.attackTimer = phase === 1 ? 2.2 : phase === 2 ? 1.65 : 1.25;
    if (phase === 1) {
      this.fireRing(boss, 8, 106, '#ff65b7');
    } else if (phase === 2) {
      this.fireRing(boss, 10, 116, '#ff8b72');
      this.fireAimed(boss, 3, 0.17, 144, '#ffd08c');
    } else {
      this.fireRing(boss, 12, 132, '#ffd36c');
      this.fireAimed(boss, 5, 0.13, 160, '#fff3bc');
    }
    void dx;
    void dy;
  }

  private updateBossVoid(
    boss: EnemyState,
    phase: number,
    moveDt: number,
    attackDt: number,
    dx: number,
    dy: number,
    gap: number,
  ): void {
    const speed = phase === 1 ? 25 : phase === 2 ? 40 : 55;
    if (gap > 120) {
      this.moveEnemyToward(boss, this.player.x, this.player.y, speed, moveDt);
    }
    if (gap > 95) {
      const pull = phase === 1 ? 24 : phase === 2 ? 36 : 48;
      this.player.x = clamp(
        this.player.x + (dx / gap) * pull * moveDt,
        ARENA.left + this.player.radius,
        ARENA.right - this.player.radius,
      );
      this.player.y = clamp(
        this.player.y + (dy / gap) * pull * moveDt,
        ARENA.top + this.player.radius,
        ARENA.bottom - this.player.radius,
      );
    }

    boss.scatterTimer = (boss.scatterTimer ?? 0) - attackDt;
    if ((boss.scatterTimer ?? 0) <= 0) {
      boss.scatterTimer = phase === 1 ? 8 : phase === 2 ? 7 : 6;
      const count = phase === 1 ? 2 : 3;
      for (let index = 0; index < count; index += 1) {
        const x = this.rng.range(ARENA.left + 100, ARENA.right - 100);
        const y = this.rng.range(ARENA.top + 90, ARENA.bottom - 90);
        if (distance(x, y, this.player.x, this.player.y) < 150) continue;
        this.hazards.push({
          id: this.nextId++,
          kind: 'blackhole',
          x,
          y,
          radius: BLACKHOLE_RADIUS,
          life: 6,
          maxLife: 6,
          damage: 0,
          pull: 150,
        });
      }
    }

    boss.attackTimer = (boss.attackTimer ?? 1) - attackDt;
    if ((boss.attackTimer ?? 1) > 0) return;
    boss.attackTimer = phase === 1 ? 1.8 : phase === 2 ? 1.4 : 1.0;
    const count = phase === 1 ? 1 : phase === 2 ? 2 : 3;
    const target = this.getAimPoint();
    const angle = Math.atan2(target.y - boss.y, target.x - boss.x);
    for (let index = 0; index < count; index += 1) {
      this.spawnBullet(
        boss.x,
        boss.y,
        angle + (index - (count - 1) / 2) * 0.18,
        phase === 1 ? 90 : phase === 2 ? 100 : 110,
        boss.damage,
        '#aa66ff',
        { homing: true, turnRate: 1.15 },
      );
    }
    if (phase === 3) {
      this.fireRing(boss, 6, 86, '#aa66ff');
    }
  }

  private updateBossChaos(
    boss: EnemyState,
    phase: number,
    moveDt: number,
    attackDt: number,
    _dx: number,
    _dy: number,
    gap: number,
  ): void {
    const speed = phase === 1 ? 28 : phase === 2 ? 40 : 50;
    if (gap > 110) {
      this.moveEnemyToward(boss, this.player.x, this.player.y, speed, moveDt);
    }

    boss.spinAngle = (boss.spinAngle ?? 0) + attackDt * 2.3;
    boss.spinTimer = (boss.spinTimer ?? 0) - attackDt;
    if ((boss.spinTimer ?? 0) <= 0) {
      boss.spinTimer = phase === 1 ? 0.46 : phase === 2 ? 0.36 : 0.28;
      const arms = phase === 1 ? 2 : phase === 2 ? 3 : 4;
      for (let index = 0; index < arms; index += 1) {
        const angle = (boss.spinAngle ?? 0) + (index / arms) * Math.PI * 2;
        this.spawnBullet(boss.x, boss.y, angle, 110, boss.damage, '#ff8844');
      }
    }

    boss.attackTimer = (boss.attackTimer ?? 1) - attackDt;
    if ((boss.attackTimer ?? 1) > 0) return;
    boss.attackTimer = phase === 1 ? 3 : phase === 2 ? 2.2 : 1.8;
    this.fireRing(boss, 6 + phase * 2, 92, '#ffaa44');
  }

  private updateBossNight(boss: EnemyState, phase: number, attackDt: number): void {
    boss.scatterTimer = (boss.scatterTimer ?? 0) - attackDt;
    if ((boss.scatterTimer ?? 0) > 0) return;
    boss.scatterTimer = phase === 1 ? 3 : phase === 2 ? 2.2 : 1.5;

    const angle = this.rng.range(0, Math.PI * 2);
    const nx = clamp(
      this.player.x + Math.cos(angle) * 108,
      ARENA.left + boss.radius,
      ARENA.right - boss.radius,
    );
    const ny = clamp(
      this.player.y + Math.sin(angle) * 92,
      ARENA.top + boss.radius,
      ARENA.bottom - boss.radius,
    );
    this.fx.push({ kind: 'warp', x: boss.x, y: boss.y, radius: 46, color: boss.color });
    boss.x = nx;
    boss.y = ny;
    this.fx.push({ kind: 'warp', x: boss.x, y: boss.y, radius: 46, color: boss.color });

    const count = phase === 1 ? 8 : phase === 2 ? 12 : 16;
    this.fireRing(boss, count, boss.enraged ? 132 : 118, '#75c8ff');
    const target = this.getAimPoint();
    this.spawnBullet(
      boss.x,
      boss.y,
      Math.atan2(target.y - boss.y, target.x - boss.x),
      180,
      boss.damage,
      '#ffffff',
    );
  }

  private updateBossNameless(
    boss: EnemyState,
    phase: number,
    moveDt: number,
    attackDt: number,
    _dx: number,
    _dy: number,
    gap: number,
  ): void {
    const speed = phase === 1 ? 30 : phase === 2 ? 45 : 60;
    if (gap > 100) {
      this.moveEnemyToward(boss, this.player.x, this.player.y, speed, moveDt);
    }
    boss.attackTimer = (boss.attackTimer ?? 1) - attackDt;
    if ((boss.attackTimer ?? 1) > 0) return;
    boss.attackTimer = phase === 1 ? 2 : phase === 2 ? 1.5 : 1.1;
    const target = this.getAimPoint();
    const baseAngle = Math.atan2(target.y - boss.y, target.x - boss.x);
    const count = phase === 1 ? 2 : phase === 2 ? 3 : 4;
    for (let index = 0; index < count; index += 1) {
      const angle = baseAngle + (index - (count - 1) / 2) * 0.16;
      this.spawnBullet(boss.x, boss.y, angle, 148, boss.damage, '#f0f0ff');
    }
  }

  private fireRing(boss: EnemyState, count: number, speed: number, color: string): void {
    const offset = this.time * 0.6;
    for (let index = 0; index < count; index += 1) {
      this.spawnBullet(
        boss.x,
        boss.y,
        offset + (index / count) * Math.PI * 2,
        speed,
        boss.damage,
        color,
      );
    }
  }

  private fireAimed(
    boss: EnemyState,
    count: number,
    spread: number,
    speed: number,
    color: string,
  ): void {
    const target = this.getAimPoint();
    const baseAngle = Math.atan2(target.y - boss.y, target.x - boss.x);
    for (let index = 0; index < count; index += 1) {
      const angle = baseAngle + (index - (count - 1) / 2) * spread;
      this.spawnBullet(boss.x, boss.y, angle, speed, boss.damage, color);
    }
  }

  private spawnBullet(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    color: string,
    options?: { homing?: boolean; turnRate?: number },
  ): void {
    this.bullets.push({
      id: this.nextId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 5,
      life: 5,
      damage,
      hostile: true,
      reflected: false,
      color,
      homing: options?.homing,
      turnRate: options?.turnRate,
    });
  }

  private updateBullets(dt: number): void {
    const player = this.player;
    const frostLevel = anomalyLevel(this.run, 'frost');

    for (let index = this.bullets.length - 1; index >= 0; index -= 1) {
      const bullet = this.bullets[index];
      if (bullet.homing) {
        const target = this.getAimPoint();
        const current = Math.atan2(bullet.vy, bullet.vx);
        const desired = Math.atan2(target.y - bullet.y, target.x - bullet.x);
        let diff = desired - current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const turn = (bullet.turnRate ?? 1.1) * dt;
        const next = current + clamp(diff, -turn, turn);
        const speed = Math.hypot(bullet.vx, bullet.vy);
        bullet.vx = Math.cos(next) * speed;
        bullet.vy = Math.sin(next) * speed;
      }

      let speedScale = 1;
      if (
        frostLevel >= 3 &&
        this.hazards.some(
          (hazard) =>
            hazard.kind === 'frost' &&
            distance(bullet.x, bullet.y, hazard.x, hazard.y) <= hazard.radius,
        )
      ) {
        speedScale = 0.45;
      }
      bullet.x += bullet.vx * dt * speedScale;
      bullet.y += bullet.vy * dt * speedScale;
      bullet.life -= dt;

      if (
        bullet.life <= 0 ||
        bullet.x < ARENA.left - 20 ||
        bullet.x > ARENA.right + 20 ||
        bullet.y < ARENA.top - 20 ||
        bullet.y > ARENA.bottom + 20
      ) {
        this.bullets.splice(index, 1);
        continue;
      }

      if (bullet.hostile) {
        const decoy = this.hazards.find(
          (hazard) =>
            hazard.kind === 'decoy' &&
            hazard.life > 0 &&
            (hazard.hits ?? 0) > 0 &&
            bullet.hitDecoyId !== hazard.id &&
            distance(bullet.x, bullet.y, hazard.x, hazard.y) <= hazard.radius + bullet.radius,
        );
        if (decoy) {
          bullet.hitDecoyId = decoy.id;
          const mirror = hasSynergy(this.run, 'mirror');
          const target = mirror ? this.findNearestEnemyTo(decoy.x, decoy.y) : null;
          if (mirror && target) {
            const speed = Math.hypot(bullet.vx, bullet.vy);
            const angle = Math.atan2(target.y - decoy.y, target.x - decoy.x);
            bullet.vx = Math.cos(angle) * speed;
            bullet.vy = Math.sin(angle) * speed;
            bullet.hostile = false;
            bullet.reflected = true;
            bullet.life = 3;
            bullet.damage = anomalyLevel(this.run, 'magnet') >= 3 ? 2 : 1;
            bullet.color = '#6fe8ff';
            bullet.hitDecoyId = undefined;
          } else {
            this.bullets.splice(index, 1);
          }
          decoy.hits = Math.max(0, (decoy.hits ?? 1) - 1);
          if ((decoy.hits ?? 0) <= 0) decoy.life = 0;
          continue;
        }

        if (
          player.invuln <= 0 &&
          distance(bullet.x, bullet.y, player.x, player.y) < bullet.radius + player.radius
        ) {
          this.bullets.splice(index, 1);
          this.hitPlayer(bullet.damage);
          if (this.outcome !== 'active') return;
        }
        continue;
      }

      let hit = false;
      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        if (distance(bullet.x, bullet.y, enemy.x, enemy.y) < bullet.radius + enemy.radius) {
          this.damageEnemy(enemy, bullet.damage, 'magnet');
          if (bullet.reflected && hasSynergy(this.run, 'magnet_burst')) {
            this.explodeAt(
              bullet.x,
              bullet.y,
              getBurstRadius(this.run),
              this.getDashDamage() * getBurstFactor(this.run),
            );
          }
          hit = true;
          break;
        }
      }
      if (hit) this.bullets.splice(index, 1);
    }
  }

  private findNearestEnemyTo(x: number, y: number): EnemyState | null {
    let target: EnemyState | null = null;
    let best = Number.POSITIVE_INFINITY;
    for (const enemy of this.enemies) {
      if (enemy.dead || enemy.hidden) continue;
      const gap = distance(x, y, enemy.x, enemy.y);
      if (gap < best) {
        best = gap;
        target = enemy;
      }
    }
    return target;
  }

  private getAllyDamage(): number {
    let damage =
      this.run.baseDamage *
      getGlobalMultiplier(this.run) *
      getAllyBonusMultiplier(this.run, this.getAllyCount());
    const guard = specialLevel(this.run, 'guard');
    if (guard > 0) {
      damage = Math.min(damage, GUARD_CAPS[guard]);
    }
    return Math.max(1, damage);
  }

  private spawnAllyShades(x: number, y: number, count: number, fast: boolean): void {
    for (let index = 0; index < count && this.allies.length < 6; index += 1) {
      const angle = this.rng.range(0, Math.PI * 2);
      this.allies.push({
        id: this.nextId++,
        x: clamp(x + Math.cos(angle) * 24, ARENA.left + 12, ARENA.right - 12),
        y: clamp(y + Math.sin(angle) * 24, ARENA.top + 12, ARENA.bottom - 12),
        radius: 6,
        life: 8,
        dashTimer: 0,
        dashTimerCooldown: this.rng.range(0.2, 0.8),
        dirX: Math.cos(angle),
        dirY: Math.sin(angle),
        fast,
      });
    }
  }

  private updateAllies(dt: number): void {
    for (let index = this.allies.length - 1; index >= 0; index -= 1) {
      const ally = this.allies[index];
      ally.life -= dt;
      if (ally.life <= 0) {
        this.allies.splice(index, 1);
        continue;
      }
      const target = this.findNearestEnemyTo(ally.x, ally.y);
      if (!target) continue;

      const dx = target.x - ally.x;
      const dy = target.y - ally.y;
      const gap = Math.hypot(dx, dy) || 1;
      ally.dashTimerCooldown -= dt;
      if ((ally.dashTimer ?? 0) > 0) {
        ally.dashTimer -= dt;
        const speed = ally.fast ? 600 : 360;
        ally.x = clamp(
          ally.x + ally.dirX * speed * dt,
          ARENA.left + ally.radius,
          ARENA.right - ally.radius,
        );
        ally.y = clamp(
          ally.y + ally.dirY * speed * dt,
          ARENA.top + ally.radius,
          ARENA.bottom - ally.radius,
        );
      } else {
        if (ally.dashTimerCooldown <= 0 && gap < 240) {
          ally.dashTimer = ally.fast ? 0.13 : 0.18;
          ally.dashTimerCooldown = ally.fast ? 0.8 : 1.2;
          ally.dirX = dx / gap;
          ally.dirY = dy / gap;
        } else {
          this.moveAllyToward(ally, target.x, target.y, ally.fast ? 90 : 62, dt);
        }
      }

      for (const enemy of this.enemies) {
        if (enemy.dead || enemy.hidden) continue;
        if (distance(ally.x, ally.y, enemy.x, enemy.y) < ally.radius + enemy.radius) {
          this.damageEnemy(enemy, this.getAllyDamage(), 'ally');
          this.allies.splice(index, 1);
          break;
        }
      }
    }
  }

  private moveAllyToward(ally: AllyState, x: number, y: number, speed: number, dt: number): void {
    const dx = x - ally.x;
    const dy = y - ally.y;
    const gap = Math.hypot(dx, dy) || 1;
    ally.x = clamp(
      ally.x + (dx / gap) * speed * dt,
      ARENA.left + ally.radius,
      ARENA.right - ally.radius,
    );
    ally.y = clamp(
      ally.y + (dy / gap) * speed * dt,
      ARENA.top + ally.radius,
      ARENA.bottom - ally.radius,
    );
  }

  private isInFrost(x: number, y: number, extraRadius = 0): boolean {
    return this.hazards.some(
      (hazard) =>
        hazard.kind === 'frost' &&
        hazard.life > 0 &&
        distance(x, y, hazard.x, hazard.y) <= hazard.radius + extraRadius,
    );
  }

  private updateHazards(dt: number): void {
    const frostBurst = hasSynergy(this.run, 'frost_burst');
    for (let index = this.hazards.length - 1; index >= 0; index -= 1) {
      const hazard = this.hazards[index];
      hazard.life -= dt;
      let remove = hazard.life <= 0;

      if (hazard.kind === 'frost') {
        this.applySlowInRadius(
          hazard.x,
          hazard.y,
          hazard.radius,
          hazard.slowFactor ?? 0.55,
          hazard.slowTime ?? 0.35,
        );
      } else if (hazard.kind === 'gravityWell') {
        for (const enemy of this.enemies) {
          if (enemy.dead || enemy.hidden) continue;
          if (enemy.kind === 'core') continue;
          if (distance(hazard.x, hazard.y, enemy.x, enemy.y) > hazard.radius + enemy.radius)
            continue;
          if (enemy.kind === 'boss') {
            this.applySlow(enemy, 0.65, 0.3);
            continue;
          }
          const dx = hazard.x - enemy.x;
          const dy = hazard.y - enemy.y;
          const gap = Math.hypot(dx, dy) || 1;
          const pull = (hazard.pull ?? 160) * 0.5 * dt;
          enemy.x = clamp(
            enemy.x + (dx / gap) * pull,
            ARENA.left + enemy.radius,
            ARENA.right - enemy.radius,
          );
          enemy.y = clamp(
            enemy.y + (dy / gap) * pull,
            ARENA.top + enemy.radius,
            ARENA.bottom - enemy.radius,
          );
        }
        if (remove) {
          if (hazard.clearBullets) this.clearHostileBullets(hazard.x, hazard.y, hazard.radius);
          if (hazard.burstOnEnd) {
            this.explodeAt(
              hazard.x,
              hazard.y,
              hazard.burstRadius ?? hazard.radius,
              hazard.burstDamage ?? 0,
            );
          }
        }
      } else if (hazard.kind === 'decoy') {
        if ((hazard.hits ?? 0) <= 0) hazard.life = 0;
        if (hazard.life <= 0) {
          if (anomalyLevel(this.run, 'decoy') >= 3) {
            this.clearHostileBullets(hazard.x, hazard.y, 120);
            for (const enemy of this.enemies) {
              if (enemy.dead || enemy.hidden) continue;
              const dx = enemy.x - hazard.x;
              const dy = enemy.y - hazard.y;
              const gap = Math.hypot(dx, dy) || 1;
              if (gap < 120) {
                const push = enemy.kind === 'boss' ? 8 : 32;
                enemy.x = clamp(
                  enemy.x + (dx / gap) * push,
                  ARENA.left + enemy.radius,
                  ARENA.right - enemy.radius,
                );
                enemy.y = clamp(
                  enemy.y + (dy / gap) * push,
                  ARENA.top + enemy.radius,
                  ARENA.bottom - enemy.radius,
                );
              }
            }
            this.fx.push({ kind: 'warp', x: hazard.x, y: hazard.y, radius: 120, color: '#f0a6ff' });
          }
          remove = true;
        }
      } else if (hazard.kind === 'blackhole') {
        if (distance(hazard.x, hazard.y, this.player.x, this.player.y) < hazard.radius * 1.35) {
          const dx = hazard.x - this.player.x;
          const dy = hazard.y - this.player.y;
          const gap = Math.hypot(dx, dy) || 1;
          const pull = (hazard.pull ?? 120) * 0.55 * dt;
          this.player.x = clamp(
            this.player.x + (dx / gap) * pull,
            ARENA.left + this.player.radius,
            ARENA.right - this.player.radius,
          );
          this.player.y = clamp(
            this.player.y + (dy / gap) * pull,
            ARENA.top + this.player.radius,
            ARENA.bottom - this.player.radius,
          );
        }
      } else if (hazard.kind === 'delayedBlast') {
        if (remove) {
          if (frostBurst) {
            for (const enemy of this.enemies) {
              if (enemy.dead || enemy.hidden) continue;
              if (
                distance(hazard.x, hazard.y, enemy.x, enemy.y) < hazard.radius + enemy.radius &&
                this.isInFrost(enemy.x, enemy.y, enemy.radius)
              ) {
                if (enemy.kind === 'boss') {
                  this.applySlow(enemy, 0.6, 1);
                } else {
                  enemy.freezeTimer = Math.max(enemy.freezeTimer ?? 0, 0.6);
                }
              }
            }
          }
          this.explodeAt(hazard.x, hazard.y, hazard.radius, hazard.damage, {
            slowFactor: hazard.slowFactor,
            slowTime: hazard.slowTime,
            clearBullets: hazard.clearBullets,
          });
        }
      } else if (hazard.kind === 'deathBomb') {
        if (remove) {
          if (
            distance(hazard.x, hazard.y, this.player.x, this.player.y) <
            hazard.radius + this.player.radius
          ) {
            this.hitPlayer(hazard.damage);
          }
          this.fx.push({ kind: 'explosion', x: hazard.x, y: hazard.y, radius: hazard.radius });
        }
      } else if (hazard.kind === 'bloodMist') {
        hazard.healTimer = (hazard.healTimer ?? 0.7) - dt;
        const inside =
          distance(hazard.x, hazard.y, this.player.x, this.player.y) <
          hazard.radius + this.player.radius;
        this.applySlowInRadius(
          hazard.x,
          hazard.y,
          hazard.radius,
          hazard.slowFactor ?? 0.65,
          hazard.slowTime ?? 0.4,
        );
        if (inside && (hazard.healTimer ?? 0) <= 0) {
          hazard.healTimer = 0.7;
          const healed = this.healFromBloodOrVampire(1);
          if (healed > 0) {
            this.fx.push({ kind: 'heal', x: this.player.x, y: this.player.y, color: '#cc3333' });
          }
        }
      }

      if (remove) {
        this.hazards.splice(index, 1);
      }
    }
  }

  private updateMines(dt: number): void {
    for (let index = this.mines.length - 1; index >= 0; index -= 1) {
      const mine = this.mines[index];
      mine.fuse -= dt;
      if (mine.fuse > 0) continue;
      const damage = this.getDashDamage() * mine.factor;
      this.mines.splice(index, 1);
      this.explodeAt(mine.x, mine.y, mine.radius, damage);
    }
  }

  private hitPlayer(damage: number): void {
    if (this.outcome !== 'active') return;
    const player = this.player;
    if (player.invuln > 0) return;

    if (player.shortShieldCharges > 0) {
      player.shortShieldCharges -= 1;
      player.invuln = 0.45;
      this.fx.push({ kind: 'shieldBreak', x: player.x, y: player.y });
      return;
    }

    if (player.shieldCharges > 0) {
      player.shieldCharges -= 1;
      player.invuln = 0.45;
      this.fx.push({ kind: 'shieldBreak', x: player.x, y: player.y });
      return;
    }

    if (anomalyLevel(this.run, 'glass') >= 3 && !this.glassShatterUsed && damage >= this.run.hp) {
      this.glassShatterUsed = true;
      this.run.hp = 1;
      player.invuln = 1.4;
      this.clearHostileBullets(player.x, player.y, 110);
      this.applySlowInRadius(player.x, player.y, 100, 0.6, 0.8);
      this.fx.push({ kind: 'warp', x: player.x, y: player.y, radius: 100, color: '#ffffff' });
      this.fx.push({ kind: 'shieldBreak', x: player.x, y: player.y });
      return;
    }

    this.run.hp = Math.max(0, this.run.hp - damage);
    player.invuln = INVULN_AFTER_HIT;
    this.fx.push({ kind: 'playerHit', x: player.x, y: player.y });
    if (this.run.hp <= 0) {
      this.outcome = 'dead';
      this.fx.push({ kind: 'gameover', x: player.x, y: player.y });
    }
  }

  private killEnemy(enemy: EnemyState, source: DamageSource): void {
    if (enemy.dead) return;
    enemy.dead = true;
    enemy.hp = 0;
    this.run.kills += 1;
    this.fx.push({ kind: 'enemyKilled', x: enemy.x, y: enemy.y, color: enemy.color });

    if (enemy.kind === 'splitter') {
      for (const offset of [-1, 1]) {
        this.spawnEnemy('minion', {
          x: clamp(enemy.x + offset * 18, ARENA.left + 18, ARENA.right - 18),
          y: clamp(enemy.y + offset * 10, ARENA.top + 18, ARENA.bottom - 18),
        });
      }
    }

    if (hasCurse(this.run, 'boom') && enemy.kind !== 'boss') {
      this.hazards.push({
        id: this.nextId++,
        kind: 'deathBomb',
        x: enemy.x,
        y: enemy.y,
        radius: 48,
        life: 1,
        maxLife: 1,
        damage: 1,
      });
    }

    if (enemy.kind === 'boss') {
      this.fx.push({ kind: 'bossPhase', x: enemy.x, y: enemy.y, value: 3, color: 'defeated' });
      this.bullets = [];
      this.hazards = [];
    }

    const chainLevel = anomalyLevel(this.run, 'chain');
    if (source === 'dash' && chainLevel > 0) {
      this.player.dashCharges = this.player.maxDashCharges;
      this.player.dashCooldown = 0;
      if (chainLevel >= 2) {
        healRun(this.run, 1);
      }
      if (chainLevel >= 3) {
        this.explodeAt(enemy.x, enemy.y, 56, this.getDashDamage());
      }
    }

    const bloodLevel = anomalyLevel(this.run, 'blood');
    if (source === 'dash' && bloodLevel >= 2) {
      this.healFromBloodOrVampire(1);
    }

    const vampireLevel = anomalyLevel(this.run, 'vampire');
    if (vampireLevel > 0) {
      const cap = vampireLevel === 1 ? 5 : 6;
      this.healFromBloodOrVampire(vampireLevel >= 3 ? 2 : 1, cap);
    }

    const parasiteLevel = anomalyLevel(this.run, 'parasite');
    if (parasiteLevel > 0) {
      const army = source === 'dash' && chainLevel > 0 && hasSynergy(this.run, 'shade_army');
      const count = army ? 3 : [0, 1, 2, 2][parasiteLevel];
      this.spawnAllyShades(enemy.x, enemy.y, count, parasiteLevel >= 3);
    }

    const tankLevel = specialLevel(this.run, 'tank');
    if (tankLevel > 0 && this.roomKills < 3) {
      this.roomKills += 1;
      const hpCap = TANK_MAX_HP[tankLevel];
      if (anomalyLevel(this.run, 'glass') <= 0 && this.run.maxHp < hpCap) {
        this.run.maxHp += 1;
      }
      this.run.hp = Math.min(this.run.maxHp, this.run.hp + 1);
    }
  }

  private healFromBloodOrVampire(amount: number, cap = this.run.maxHp): number {
    const effectiveCap = Math.min(this.run.maxHp, cap);
    const available = Math.max(0, effectiveCap - this.run.hp);
    const healed = healRun(this.run, amount, cap);
    if (hasSynergy(this.run, 'blood_cycle')) {
      let overflow = Math.max(0, amount - available);
      if (hasCurse(this.run, 'anemia')) overflow = Math.floor(overflow * 0.5);
      if (overflow > 0) this.addShortShield(Math.min(3, overflow), 6);
    }
    return healed;
  }

  private explodeAt(
    x: number,
    y: number,
    radius: number,
    damage: number,
    options?: { slowFactor?: number; slowTime?: number; clearBullets?: boolean },
  ): void {
    this.fx.push({ kind: 'explosion', x, y, radius });
    for (const enemy of [...this.enemies]) {
      if (enemy.dead) continue;
      if (distance(x, y, enemy.x, enemy.y) < radius + enemy.radius) {
        this.damageEnemy(enemy, damage, 'explosion');
      }
    }
    if (options?.slowFactor !== undefined && options.slowTime !== undefined) {
      this.applySlowInRadius(x, y, radius, options.slowFactor, options.slowTime);
    }
    if (options?.clearBullets) {
      this.clearHostileBullets(x, y, radius);
    }
  }

  private explode(x: number, y: number, radius: number, damage: number): void {
    this.explodeAt(x, y, radius, damage);
  }
}
