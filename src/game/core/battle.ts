import { SYNERGIES, SYNERGY_IDS, type AnomalyId, type SpecialId, type SynergyId } from './content';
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
    kills: 0,
  };
}

export function anomalyLevel(run: RunState, id: AnomalyId): number {
  return run.anomalies[id] ?? 0;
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

export function getActiveSynergies(run: RunState): SynergyId[] {
  return SYNERGY_IDS.filter((id) => hasSynergy(run, id));
}

function tankDamageMultiplier(run: RunState): number {
  if (!hasSpecial(run, 'tank')) return 1;
  return Math.max(0.45, 1 - 0.05 * Math.max(0, run.maxHp - 5));
}

function hitDamageForMissing(run: RunState, missingHp: number): number {
  let damage = run.baseDamage;
  const charge = specialLevel(run, 'charge');
  if (charge > 0) {
    damage *= 1 + Math.max(0, missingHp) * CHARGE_RATES[charge];
  }
  damage *= tankDamageMultiplier(run);
  const guard = specialLevel(run, 'guard');
  if (guard > 0) {
    damage = Math.min(damage, GUARD_CAPS[guard]);
  }
  return Math.max(1, damage);
}

export function getPlayerHitDamage(run: RunState): number {
  return hitDamageForMissing(run, Math.max(0, run.maxHp - run.hp));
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
  return DASH_COOLDOWN * LONG_COOLDOWN[anomalyLevel(run, 'long')];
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
  const echo = anomalyLevel(run, 'echo');
  const returnLevel = anomalyLevel(run, 'return');
  const timeLoop = hasSynergy(run, 'time_loop');
  const hits = 1 + echo + (returnLevel > 0 ? 1 + (timeLoop && echo > 0 ? echo : 0) : 0);
  const expectedMissing = Math.floor(Math.max(0, run.maxHp - 1) / 2);
  const hit = hitDamageForMissing(run, expectedMissing);
  const burstFactor = getBurstFactor(run);
  const mineFactor = getMineFactor(run);

  return Math.max(1, hit * (hits * (1 + burstFactor) + mineFactor));
}

export function bossThresholds(maxHp: number): { next: number; final: number } {
  return {
    next: Math.ceil(maxHp * 0.66),
    final: Math.ceil(maxHp * 0.33),
  };
}

export type EnemyKind = 'patrol' | 'shooter' | 'boss';
export type DashKind = 'manual' | 'echo' | 'return';
export type DamageSource = 'dash' | 'explosion' | 'magnet' | 'reflect' | 'debug';
export type BattleOutcome = 'active' | 'chest' | 'dead';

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
  dashCharges: number;
  maxDashCharges: number;
  dashCooldown: number;
  invuln: number;
  shieldCharges: number;
  queue: QueuedDash[];
  queueTimer: number;
  reflectCooldown: number;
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

export type FxKind =
  | 'dash'
  | 'hit'
  | 'enemyKilled'
  | 'playerHit'
  | 'explosion'
  | 'bossPhase'
  | 'chest'
  | 'shieldBreak'
  | 'gameover';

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
  boss: '#ee59a4',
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
  chest: ChestState | null = null;
  outcome: BattleOutcome = 'active';
  clearTimer = CLEAR_DELAY;
  fx: FxEvent[] = [];
  roomKills = 0;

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
      dashCharges: maxDashCharges,
      maxDashCharges,
      dashCooldown: 0,
      invuln: 0.6,
      shieldCharges: 0,
      queue: [],
      queueTimer: 0,
      reflectCooldown: 0,
    };

    this.spawnEnemies();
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
    if (player.dashTimer > 0 || player.dashCharges <= 0) return false;

    let direction = normalize(dx ?? 0, dy ?? 0);
    if (dx === undefined || dy === undefined || Math.hypot(dx, dy) < 0.01) {
      direction = normalize(player.moveX, player.moveY);
      if (Math.hypot(player.moveX, player.moveY) < 0.01) {
        direction = normalize(player.facingX, player.facingY);
      }
    }

    player.queue = [];
    player.queueTimer = 0;
    player.dashCharges -= 1;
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

    this.beginDash(direction.x, direction.y, 'manual');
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

    if (this.outcome === 'active') {
      this.updateEnemies(dt);
      if (this.isDead()) return;
      this.updateBullets(dt);
      if (this.isDead()) return;
      this.updateMines(dt);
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

    if (enemy.kind === 'boss' && enemy.phase && enemy.phase < 3) {
      const thresholds = bossThresholds(enemy.maxHp);
      const target =
        enemy.phase === 1 ? thresholds.next : enemy.phase === 2 ? thresholds.final : null;
      if (target !== null && enemy.hp > target && enemy.hp - damage <= target) {
        enemy.hp = target;
        enemy.phase = (enemy.phase + 1) as 2 | 3;
        enemy.attackTimer = Math.max(enemy.attackTimer ?? 1, 1.05);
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

    // 前期只放 2 个敌人，给第一次构筑留出学习空间；第三间开始逐步加压。
    const count = Math.min(1 + Math.ceil(this.room / 2), 5);
    for (let index = 0; index < count; index += 1) {
      let kind: EnemyKind = 'patrol';
      if (this.room >= 2 && index > 0 && this.rng.next() < 0.38) {
        kind = 'shooter';
      }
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

  private spawnEnemy(kind: Exclude<EnemyKind, 'boss'>): void {
    const radius = kind === 'patrol' ? 15 : 14;
    const point = this.spawnPoint(radius);
    const baseHp = kind === 'patrol' ? 3 : 2;
    const maximumHp = Math.max(1, Math.round(baseHp * this.power));

    if (kind === 'patrol') {
      const direction = normalize(this.rng.range(-1, 1), this.rng.range(-1, 1));
      this.enemies.push({
        id: this.nextId++,
        kind,
        name: '穴居史莱姆',
        x: point.x,
        y: point.y,
        radius,
        hp: maximumHp,
        maxHp: maximumHp,
        damage: 1,
        speed: 56,
        color: ENEMY_COLORS.patrol,
        dead: false,
        dirX: direction.x,
        dirY: direction.y,
      });
      return;
    }

    this.enemies.push({
      id: this.nextId++,
      kind,
      name: '余烬术士',
      x: point.x,
      y: point.y,
      radius,
      hp: maximumHp,
      maxHp: maximumHp,
      damage: 1,
      speed: 46,
      color: ENEMY_COLORS.shooter,
      dead: false,
      dirX: 0,
      dirY: 0,
      shootTimer: this.rng.range(0.8, 1.8),
    });
  }

  private spawnBoss(): void {
    const maximumHp = Math.max(6, Math.round(24 * this.power));
    this.enemies.push({
      id: this.nextId++,
      kind: 'boss',
      name: '深渊之主',
      x: ARENA.centerX + 90,
      y: ARENA.centerY,
      radius: 36,
      hp: maximumHp,
      maxHp: maximumHp,
      damage: 1,
      speed: 44,
      color: ENEMY_COLORS.boss,
      dead: false,
      dirX: -1,
      dirY: 0,
      phase: 1,
      attackTimer: 1.1,
    });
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
    player.invuln = Math.max(
      player.invuln,
      kind === 'manual' ? DASH_TIME + DASH_GRACE_TIME : DERIVED_IFRAME,
    );
    this.fx.push({ kind: 'dash', x: player.x, y: player.y, color: kind });
  }

  private updatePlayer(dt: number): void {
    const player = this.player;
    player.invuln = Math.max(0, player.invuln - dt);
    player.reflectCooldown = Math.max(0, player.reflectCooldown - dt);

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
      const stepTime = Math.min(dt, player.dashTimer);
      player.dashTimer = Math.max(0, player.dashTimer - dt);
      const stepDistance = player.dashSpeed * stepTime;
      const substeps = 4;
      let blocked = false;

      for (let step = 0; step < substeps && stepTime > 0; step += 1) {
        const previousX = player.x;
        const previousY = player.y;
        player.x += (player.dashDirX * stepDistance) / substeps;
        player.y += (player.dashDirY * stepDistance) / substeps;
        player.x = clamp(player.x, ARENA.left + player.radius, ARENA.right - player.radius);
        player.y = clamp(player.y, ARENA.top + player.radius, ARENA.bottom - player.radius);

        if (
          Math.abs(player.x - previousX) <
            Math.abs((player.dashDirX * stepDistance) / substeps) - 0.001 ||
          Math.abs(player.y - previousY) <
            Math.abs((player.dashDirY * stepDistance) / substeps) - 0.001
        ) {
          blocked = true;
          player.dashTimer = 0;
        }

        this.checkDashHits();
        if (blocked || this.outcome === 'dead') break;
      }

      this.reflectBullets();
      if (player.dashTimer <= 0 || blocked) {
        this.finishDash();
      }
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

  private movePlayerWithInput(dt: number): void {
    const player = this.player;
    let { moveX, moveY } = player;
    const length = Math.hypot(moveX, moveY);
    if (length < 0.01) return;
    moveX /= Math.max(1, length);
    moveY /= Math.max(1, length);
    player.x = clamp(
      player.x + moveX * PLAYER_SPEED * dt,
      ARENA.left + player.radius,
      ARENA.right - player.radius,
    );
    player.y = clamp(
      player.y + moveY * PLAYER_SPEED * dt,
      ARENA.top + player.radius,
      ARENA.bottom - player.radius,
    );
    player.facingX = moveX;
    player.facingY = moveY;
  }

  private checkDashHits(): void {
    const player = this.player;
    const damage = getPlayerHitDamage(this.run);
    for (const enemy of this.enemies) {
      if (enemy.dead || player.dashHitIds.includes(enemy.id)) continue;
      if (distance(player.x, player.y, enemy.x, enemy.y) < player.radius + enemy.radius + 2) {
        player.dashHitIds.push(enemy.id);
        this.damageEnemy(enemy, damage, 'dash');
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

    if (anomalyLevel(this.run, 'burst') > 0) {
      this.explode(
        player.x,
        player.y,
        getBurstRadius(this.run),
        getPlayerHitDamage(this.run) * getBurstFactor(this.run),
      );
    }

    if (finishedKind === 'manual') {
      const dx = player.dashStartX - player.x;
      const dy = player.dashStartY - player.y;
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
        const returnDirX = dx / displacement;
        const returnDirY = dy / displacement;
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

  private updateEnemies(dt: number): void {
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      if (enemy.kind === 'patrol') {
        this.updatePatrol(enemy, dt);
      } else if (enemy.kind === 'shooter') {
        this.updateShooter(enemy, dt);
      } else {
        this.updateBoss(enemy, dt);
      }

      if (this.outcome !== 'active') return;
      if (enemy.dead) continue;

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
      }
    }
  }

  private updatePatrol(enemy: EnemyState, dt: number): void {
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

  private updateShooter(enemy: EnemyState, dt: number): void {
    const dx = this.player.x - enemy.x;
    const dy = this.player.y - enemy.y;
    const gap = Math.hypot(dx, dy) || 1;
    if (gap < 145) {
      enemy.x -= (dx / gap) * enemy.speed * dt;
      enemy.y -= (dy / gap) * enemy.speed * dt;
    } else if (gap > 235) {
      enemy.x += (dx / gap) * enemy.speed * dt;
      enemy.y += (dy / gap) * enemy.speed * dt;
    }
    enemy.x = clamp(enemy.x, ARENA.left + enemy.radius, ARENA.right - enemy.radius);
    enemy.y = clamp(enemy.y, ARENA.top + enemy.radius, ARENA.bottom - enemy.radius);

    enemy.shootTimer = (enemy.shootTimer ?? 1) - dt;
    if ((enemy.shootTimer ?? 1) <= 0) {
      enemy.shootTimer = 2.4;
      this.spawnBullet(enemy.x, enemy.y, Math.atan2(dy, dx), 170, 1, '#ffb46b');
    }
  }

  private updateBoss(boss: EnemyState, dt: number): void {
    const phase = boss.phase ?? 1;
    const dx = this.player.x - boss.x;
    const dy = this.player.y - boss.y;
    const gap = Math.hypot(dx, dy) || 1;
    const speed = phase === 1 ? 44 : phase === 2 ? 58 : 72;
    if (gap > 130) {
      boss.x += (dx / gap) * speed * dt;
      boss.y += (dy / gap) * speed * dt;
    }
    boss.x = clamp(boss.x, ARENA.left + boss.radius, ARENA.right - boss.radius);
    boss.y = clamp(boss.y, ARENA.top + boss.radius, ARENA.bottom - boss.radius);

    boss.attackTimer = (boss.attackTimer ?? 1) - dt;
    if ((boss.attackTimer ?? 1) > 0) return;

    const interval = phase === 1 ? 2.2 : phase === 2 ? 1.65 : 1.25;
    boss.attackTimer = interval;

    if (phase === 1) {
      this.fireRing(boss, 8, 106, '#ff65b7');
    } else if (phase === 2) {
      this.fireRing(boss, 10, 116, '#ff8b72');
      this.fireAimed(boss, 3, 0.17, 144, '#ffd08c');
    } else {
      this.fireRing(boss, 12, 132, '#ffd36c');
      this.fireAimed(boss, 5, 0.13, 160, '#fff3bc');
    }
  }

  private fireRing(boss: EnemyState, count: number, speed: number, color: string): void {
    const offset = this.time * 0.6;
    for (let index = 0; index < count; index += 1) {
      this.spawnBullet(boss.x, boss.y, offset + (index / count) * Math.PI * 2, speed, 1, color);
    }
  }

  private fireAimed(
    boss: EnemyState,
    count: number,
    spread: number,
    speed: number,
    color: string,
  ): void {
    const baseAngle = Math.atan2(this.player.y - boss.y, this.player.x - boss.x);
    for (let index = 0; index < count; index += 1) {
      const angle = baseAngle + (index - (count - 1) / 2) * spread;
      this.spawnBullet(boss.x, boss.y, angle, speed, 1, color);
    }
  }

  private spawnBullet(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    color: string,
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
    });
  }

  private updateBullets(dt: number): void {
    const player = this.player;

    for (let index = this.bullets.length - 1; index >= 0; index -= 1) {
      const bullet = this.bullets[index];
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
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
            this.explode(
              bullet.x,
              bullet.y,
              getBurstRadius(this.run),
              getPlayerHitDamage(this.run) * getBurstFactor(this.run),
            );
          }
          hit = true;
          break;
        }
      }
      if (hit) this.bullets.splice(index, 1);
    }
  }

  private updateMines(dt: number): void {
    for (let index = this.mines.length - 1; index >= 0; index -= 1) {
      const mine = this.mines[index];
      mine.fuse -= dt;
      if (mine.fuse > 0) continue;
      this.mines.splice(index, 1);
      this.explode(mine.x, mine.y, mine.radius, getPlayerHitDamage(this.run) * mine.factor);
    }
  }

  private hitPlayer(damage: number): void {
    if (this.outcome !== 'active') return;
    const player = this.player;
    if (player.invuln > 0) return;

    if (player.shieldCharges > 0) {
      player.shieldCharges -= 1;
      player.invuln = 0.45;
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

    if (enemy.kind === 'boss') {
      this.fx.push({ kind: 'bossPhase', x: enemy.x, y: enemy.y, value: 3, color: 'defeated' });
      this.bullets = [];
    }

    const chainLevel = anomalyLevel(this.run, 'chain');
    if (source === 'dash' && chainLevel > 0) {
      this.player.dashCharges = this.player.maxDashCharges;
      this.player.dashCooldown = 0;
      if (chainLevel >= 2) {
        this.run.hp = Math.min(this.run.maxHp, this.run.hp + 1);
      }
      if (chainLevel >= 3) {
        this.explode(enemy.x, enemy.y, 56, getPlayerHitDamage(this.run));
      }
    }

    const tankLevel = specialLevel(this.run, 'tank');
    if (tankLevel > 0 && this.roomKills < 3) {
      this.roomKills += 1;
      const hpCap = TANK_MAX_HP[tankLevel];
      if (this.run.maxHp < hpCap) {
        this.run.maxHp += 1;
      }
      this.run.hp = Math.min(this.run.maxHp, this.run.hp + 1);
    }
  }

  private explode(x: number, y: number, radius: number, damage: number): void {
    this.fx.push({ kind: 'explosion', x, y, radius });
    for (const enemy of [...this.enemies]) {
      if (enemy.dead) continue;
      if (distance(x, y, enemy.x, enemy.y) < radius + enemy.radius) {
        this.damageEnemy(enemy, damage, 'explosion');
      }
    }
  }
}
