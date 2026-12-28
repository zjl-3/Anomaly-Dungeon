import { describe, expect, it } from 'vitest';
import { Adventure } from '../src/game/core/adventure';
import {
  ARENA,
  Battle,
  createRun,
  DASH_DISTANCE,
  DASH_GRACE_TIME,
  estimatePower,
  getDashDistance,
  getPlayerHitDamage,
} from '../src/game/core/battle';

function advance(adventure: Adventure, seconds: number, step = 1 / 60) {
  let remaining = seconds;
  while (remaining > 1e-9) {
    const dt = Math.min(step, remaining);
    adventure.update(dt);
    remaining -= dt;
  }
}

function defeatAll(battle: Battle) {
  for (const enemy of [...battle.enemies]) {
    let guard = 0;
    while (!enemy.dead && guard < 5) {
      battle.damageEnemy(enemy, 1_000_000, 'debug');
      guard += 1;
    }
  }
}

function moveEnemiesToFarCorner(battle: Battle) {
  // 破障晶壁会挡住测试中的直线冲刺；机制测试只关心冲刺与折返本身。
  battle.breakables = [];
  battle.enemies.forEach((enemy, index) => {
    enemy.x = ARENA.right - 28 - index * 26;
    enemy.y = ARENA.bottom - 24;
    enemy.hp = 999;
    enemy.maxHp = 999;
  });
}

describe('Adventure 核心循环', () => {
  it('从过渡进入第一间房，生成 2 只巡逻怪和初始数值', () => {
    const adventure = new Adventure(123, 1);

    expect(adventure.phase).toBe('transition');
    expect(adventure.pendingRoom).toBe(1);

    adventure.enterNextRoom();

    expect(adventure.phase).toBe('playing');
    expect(adventure.run.room).toBe(1);
    expect(adventure.battle).not.toBeNull();
    expect(adventure.battle?.enemies).toHaveLength(2);
    expect(adventure.battle?.enemies.every((enemy) => enemy.kind === 'patrol')).toBe(true);
    expect(adventure.run.hp).toBe(5);
    expect(adventure.run.baseDamage).toBe(1);
    expect(adventure.battle?.power).toBe(1);
    expect(estimatePower(adventure.run)).toBe(1);
  });

  it('冲刺移动、消耗充能、命中敌人，并在冷却后恢复充能', () => {
    const adventure = new Adventure(31, 1);
    adventure.enterNextRoom();
    const battle = adventure.battle!;
    const player = battle.player;
    const target = battle.enemies[0];
    const others = battle.enemies.slice(1);

    target.x = player.x + 60;
    target.y = player.y;
    target.hp = 3;
    target.maxHp = 3;
    for (const enemy of others) {
      enemy.x = ARENA.right - 30;
      enemy.y = ARENA.bottom - 30;
    }

    expect(battle.tryDash(1, 0)).toBe(true);
    expect(player.dashCharges).toBe(0);

    advance(adventure, 0.2);

    expect(player.x).toBeCloseTo(ARENA.left + 96 + DASH_DISTANCE, 0);
    expect(target.hp).toBeLessThan(3);

    advance(adventure, 0.6);
    expect(player.dashCharges).toBe(1);
  });

  it('回声在冲刺后再次向前冲刺', () => {
    const adventure = new Adventure(8, 1);
    adventure.run.anomalies.echo = 1;
    adventure.enterNextRoom();
    const battle = adventure.battle!;
    const player = battle.player;
    const startX = player.x;

    moveEnemiesToFarCorner(battle);
    battle.tryDash(1, 0);
    advance(adventure, 0.6);

    expect(player.x).toBeGreaterThan(startX + getDashDistance(adventure.run) * 1.8);
  });

  it('折返按实际冲刺向量返回，等待期间的移动会平移落点', () => {
    const adventure = new Adventure(9, 1);
    adventure.run.anomalies.return = 1;
    adventure.enterNextRoom();
    const battle = adventure.battle!;
    const player = battle.player;
    const startX = player.x;
    const startY = player.y;
    moveEnemiesToFarCorner(battle);

    battle.tryDash(1, 0);
    advance(adventure, 0.15);
    expect(player.x).toBeGreaterThan(startX + 100);

    battle.setMoveInput(0, 1);
    advance(adventure, 0.33);
    battle.setMoveInput(0, 0);
    const shiftedY = player.y;

    expect(shiftedY).toBeGreaterThan(startY + 30);

    advance(adventure, 0.25);

    expect(player.x).toBeCloseTo(startX, 1);
    expect(player.y).toBeCloseTo(shiftedY, 0);
  });

  it('100% 成长同步：回声会让战力与下一间房敌人血量翻倍', () => {
    const adventure = new Adventure(77, 1);
    adventure.enterNextRoom();
    moveEnemiesToFarCorner(adventure.battle!);
    defeatAll(adventure.battle!);
    advance(adventure, 0.55);
    expect(adventure.phase).toBe('chest');
    adventure.openChest();

    const echoChoice = adventure.rewardChoices.find((id) => id === 'echo');
    if (!echoChoice) {
      // 构造一个固定种子的回声选项，避免依赖随机抽牌。
      adventure.rewardChoices = ['echo', 'burst', 'double'];
    }
    adventure.chooseAnomaly('echo');
    expect(adventure.run.anomalies.echo).toBe(1);

    adventure.enterNextRoom();
    const battle = adventure.battle!;

    expect(estimatePower(adventure.run)).toBe(2);
    expect(battle.power).toBe(2);
    expect(battle.enemies.some((enemy) => enemy.maxHp === 6)).toBe(true);
  });
});

describe('宝箱与三选一', () => {
  it('清房后出现异象宝箱，开箱给 3 个不重复选项，确认后进入下一间', () => {
    const adventure = new Adventure(42, 1);
    adventure.enterNextRoom();
    defeatAll(adventure.battle!);

    advance(adventure, 0.5);
    expect(adventure.phase).toBe('chest');
    expect(adventure.battle?.chest).toMatchObject({ kind: 'anomaly' });

    expect(adventure.openChest()).toBe(true);
    expect(adventure.phase).toBe('anomalyReward');
    expect(adventure.rewardChoices).toHaveLength(3);
    expect(new Set(adventure.rewardChoices).size).toBe(3);
    const snapshot = adventure.getSnapshot();
    expect(snapshot.choices).toHaveLength(3);
    expect(snapshot.choices[0].description.length).toBeGreaterThan(0);

    const picked = adventure.rewardChoices[0];
    expect(adventure.chooseAnomaly(picked)).toBe(true);
    expect(adventure.run.anomalies[picked]).toBe(1);
    expect(adventure.phase).toBe('transition');
    expect(adventure.pendingRoom).toBe(2);
    expect(adventure.run.cleared).toBe(1);
  });

  it('每清两间房提升基础冲刺伤害，也进入战力计算', () => {
    const adventure = new Adventure(51, 1);

    for (let room = 1; room <= 2; room += 1) {
      adventure.enterNextRoom();
      defeatAll(adventure.battle!);
      advance(adventure, 0.5);
      adventure.openChest();
      adventure.chooseAnomaly(adventure.rewardChoices[0]);
    }

    expect(adventure.run.cleared).toBe(2);
    expect(adventure.run.baseDamage).toBe(2);
    expect(estimatePower(adventure.run)).toBeGreaterThanOrEqual(2);
  });
});

describe('Boss 与特殊机制宝箱', () => {
  it('首 Boss 有三阶段锁血，击败后掉落特殊机制宝箱', () => {
    const adventure = new Adventure(100, 5);
    adventure.enterNextRoom();
    const battle = adventure.battle!;
    const boss = battle.enemies.find((enemy) => enemy.kind === 'boss')!;

    expect(boss.kind).toBe('boss');
    expect(battle.enemies).toHaveLength(1);
    expect(boss.phase).toBe(1);
    expect(boss.maxHp).toBe(24);

    battle.damageEnemy(boss, 1000, 'dash');
    expect(boss.phase).toBe(2);
    expect(boss.hp).toBe(16);
    expect(boss.dead).toBe(false);

    battle.damageEnemy(boss, 1000, 'dash');
    expect(boss.phase).toBe(3);
    expect(boss.hp).toBe(8);
    expect(boss.dead).toBe(false);

    battle.damageEnemy(boss, 1000, 'dash');
    expect(boss.dead).toBe(true);

    advance(adventure, 0.55);
    expect(adventure.phase).toBe('chest');
    expect(adventure.battle?.chest?.kind).toBe('special');

    adventure.openChest();
    expect(adventure.phase).toBe('specialReward');
    expect(adventure.specialChoices).toHaveLength(3);
    expect(adventure.getSnapshot().choices).toHaveLength(3);
  });

  it('再次通关 Boss 可升级已有特殊机制', () => {
    const adventure = new Adventure(101, 5);
    adventure.run.special = { id: 'charge', level: 1 };
    adventure.enterNextRoom();
    defeatAll(adventure.battle!);
    advance(adventure, 0.55);
    adventure.openChest();

    const upgrade = adventure.getSnapshot().choices.find((choice) => choice.id === 'charge');
    expect(upgrade?.intent).toBe('upgrade');
    expect(adventure.chooseSpecial('charge')).toBe(true);
    expect(adventure.run.special).toEqual({ id: 'charge', level: 2 });
    expect(adventure.phase).toBe('transition');
  });

  it('选择新的特殊机制会替换当前机制', () => {
    const adventure = new Adventure(102, 5);
    adventure.run.special = { id: 'charge', level: 1 };
    adventure.enterNextRoom();
    defeatAll(adventure.battle!);
    advance(adventure, 0.55);
    adventure.openChest();

    const replacement = adventure.getSnapshot().choices.find((choice) => choice.id !== 'charge');
    expect(replacement?.intent).toBe('replace');

    expect(adventure.chooseSpecial('guard')).toBe(true);
    expect(adventure.run.special).toEqual({ id: 'guard', level: 1 });
    expect(adventure.run.cleared).toBe(1);
  });
});

describe('创建初始 Run', () => {
  it('开始时没有异象、没有特殊机制、没有诅咒占位', () => {
    const run = createRun();
    expect(run.room).toBe(0);
    expect(run.cleared).toBe(0);
    expect(run.baseDamage).toBe(1);
    expect(run.hp).toBe(5);
    expect(run.maxHp).toBe(5);
    expect(run.anomalies).toEqual({});
    expect(run.special).toBeNull();
  });

  it('可用战斗内场比初版更大，给弹幕留出走位空间', () => {
    expect(ARENA.right - ARENA.left).toBeGreaterThan(720);
    expect(ARENA.bottom - ARENA.top).toBeGreaterThan(320);
  });
});

describe('特殊机制与联动', () => {
  it('守护在主动冲刺时叠盾，且限制单次对敌伤害', () => {
    const run = createRun();
    run.baseDamage = 20;
    run.special = { id: 'guard', level: 1 };
    expect(getPlayerHitDamage(run)).toBe(8);

    const adventure = new Adventure(11, 1);
    adventure.run.special = { id: 'guard', level: 1 };
    adventure.enterNextRoom();
    const battle = adventure.battle!;
    moveEnemiesToFarCorner(battle);
    battle.tryDash(1, 0);
    expect(battle.player.shieldCharges).toBe(1);
    battle.player.invuln = 0;
    (battle as unknown as { hitPlayer: (damage: number) => void }).hitPlayer(1);
    expect(battle.player.shieldCharges).toBe(0);
  });

  it('蓄能按已损失生命提高伤害；肉盾击杀提高血上限', () => {
    const run = createRun();
    run.baseDamage = 2;
    run.hp = 2;
    run.special = { id: 'charge', level: 1 };
    expect(getPlayerHitDamage(run)).toBeCloseTo(2.72, 5);

    const adventure = new Adventure(12, 1);
    adventure.run.special = { id: 'tank', level: 1 };
    adventure.enterNextRoom();
    const battle = adventure.battle!;
    battle.damageEnemy(battle.enemies[0], 999, 'debug');
    expect(adventure.run.maxHp).toBe(6);
    expect(adventure.run.hp).toBe(6);
  });

  it('时间回环让折返后继续触发回声；超长双冲增加距离', () => {
    const run = createRun();
    run.anomalies.echo = 1;
    run.anomalies.return = 1;
    run.anomalies.double = 1;
    run.anomalies.long = 1;
    expect(getDashDistance(run)).toBeCloseTo(DASH_DISTANCE * 1.55 * 1.5, 5);

    const adventure = new Adventure(13, 1);
    Object.assign(adventure.run.anomalies, { echo: 1, return: 1 });
    adventure.enterNextRoom();
    const battle = adventure.battle!;
    moveEnemiesToFarCorner(battle);
    battle.tryDash(1, 0);
    advance(adventure, 1.7);
    // 主冲刺 + 回声 + 折返 + 折返后的回声 = 4 段冲刺。
    expect(battle.drainFx().filter((event) => event.kind === 'dash')).toHaveLength(4);
  });

  it('链冲在冲刺击杀时回满充能', () => {
    const adventure = new Adventure(14, 1);
    adventure.run.anomalies.chain = 1;
    adventure.enterNextRoom();
    const battle = adventure.battle!;
    const player = battle.player;
    const target = battle.enemies[0];
    const other = battle.enemies[1];
    target.x = player.x + 55;
    target.y = player.y;
    target.hp = 1;
    target.maxHp = 1;
    other.x = ARENA.right - 30;
    other.y = ARENA.bottom - 30;
    other.hp = 99;
    other.maxHp = 99;

    battle.tryDash(1, 0);
    expect(player.dashCharges).toBe(0);
    advance(adventure, 0.2);
    expect(target.dead).toBe(true);
    expect(player.dashCharges).toBe(1);
  });

  it('主动冲刺结束后保留约一秒的保护时间', () => {
    const adventure = new Adventure(15, 1);
    adventure.enterNextRoom();
    const battle = adventure.battle!;
    moveEnemiesToFarCorner(battle);
    const hitPlayer = (battle as unknown as { hitPlayer: (damage: number) => void }).hitPlayer.bind(
      battle,
    );
    const startingHp = adventure.run.hp;

    battle.tryDash(1, 0);
    advance(adventure, 0.2);
    hitPlayer(1);
    expect(adventure.run.hp).toBe(startingHp);

    advance(adventure, DASH_GRACE_TIME);
    hitPlayer(1);
    expect(adventure.run.hp).toBe(startingHp - 1);
  });
});
