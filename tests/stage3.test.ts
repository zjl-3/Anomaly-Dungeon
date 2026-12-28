import { describe, expect, it } from 'vitest';
import { Adventure } from '../src/game/core/adventure';
import type { Battle } from '../src/game/core/battle';
import {
  ARENA,
  addCurse,
  anomalyLevel,
  createRun,
  getAllyBonusMultiplier,
  healRun,
} from '../src/game/core/battle';
import {
  ANOMALIES,
  ANOMALY_IDS,
  BOSSES,
  BOSS_IDS,
  CURSE_IDS,
  SPECIALS,
  SPECIAL_IDS,
  SYNERGY_IDS,
  THEMES,
  THEME_IDS,
  getBossForRoom,
  getThemeForRoom,
} from '../src/game/core/content';

function advance(adventure: Adventure, seconds: number, step = 1 / 60) {
  let remaining = seconds;
  while (remaining > 1e-9) {
    const dt = Math.min(step, remaining);
    adventure.update(dt);
    remaining -= dt;
  }
}

function defeatAll(battle: Battle) {
  for (let round = 0; round < 6; round += 1) {
    for (const enemy of [...battle.enemies]) {
      let guard = 0;
      while (!enemy.dead && guard < 8) {
        battle.damageEnemy(enemy, 1_000_000, 'debug');
        guard += 1;
      }
    }
  }
}

function moveEnemiesFar(battle: Battle, keepOne = false) {
  battle.breakables = [];
  battle.enemies.forEach((enemy, index) => {
    if (keepOne && index === 0) return;
    enemy.x = ARENA.right - 30 - index * 24;
    enemy.y = ARENA.bottom - 22;
    enemy.hp = 999;
    enemy.maxHp = 999;
    enemy.speed = 0;
  });
}

describe('阶段 3 内容目录', () => {
  it('包含 22 异象、11 联动、5 特殊、10 诅咒、5 Boss 与 5 主题', () => {
    expect(ANOMALY_IDS).toHaveLength(22);
    expect(Object.values(ANOMALIES).every((anomaly) => anomaly.maxLevel === 3)).toBe(true);
    expect(Object.values(ANOMALIES).filter((anomaly) => anomaly.danger)).toHaveLength(5);
    expect(SYNERGY_IDS).toHaveLength(11);
    expect(SPECIAL_IDS).toHaveLength(5);
    expect(SPECIALS.global.maxLevel).toBe(4);
    expect(CURSE_IDS).toHaveLength(10);
    expect(BOSS_IDS).toHaveLength(5);
    expect(THEME_IDS).toHaveLength(5);

    const bossThemes = BOSS_IDS.map((id) => BOSSES[id].theme);
    expect(new Set(bossThemes)).toEqual(new Set(THEME_IDS));
    expect(getThemeForRoom(1)).toBe('abyss');
    expect(getThemeForRoom(6)).toBe('starfall');
    expect(getThemeForRoom(25)).toBe('blank');
    expect(getThemeForRoom(26)).toBe('abyss');
    expect(getBossForRoom(5)).toBe('abyss');
    expect(getBossForRoom(10)).toBe('void');
    expect(getBossForRoom(25)).toBe('nameless');
    expect(getBossForRoom(30)).toBe('abyss');
    expect(THEMES.starfall.name).toBe('星蚀空域');
  });
});

describe('阶段 3 诅咒与奖励流程', () => {
  it('贪婪把异象宝箱从三选一缩成二选一，连续未拿输出牌会触发保底', () => {
    const greedy = new Adventure(301, 1);
    greedy.run.curses = ['greed'];
    greedy.enterNextRoom();
    defeatAll(greedy.battle!);
    advance(greedy, 0.55);
    expect(greedy.phase).toBe('chest');
    greedy.openChest();
    expect(greedy.phase).toBe('anomalyReward');
    expect(greedy.rewardChoices).toHaveLength(2);
    expect(new Set(greedy.rewardChoices).size).toBe(2);

    const guaranteed = new Adventure(302, 6);
    guaranteed.run.dryPicks = 2;
    guaranteed.enterNextRoom();
    defeatAll(guaranteed.battle!);
    advance(guaranteed, 0.55);
    guaranteed.openChest();
    expect(guaranteed.rewardChoices).toHaveLength(3);
    expect(guaranteed.rewardChoices.some((id) => ANOMALIES[id].output)).toBe(true);
  });

  it('选择全局特殊机制会带上四个随机诅咒，并把特殊升到 Lv1', () => {
    const adventure = new Adventure(303, 5);
    adventure.enterNextRoom();
    defeatAll(adventure.battle!);
    advance(adventure, 0.55);
    adventure.openChest();
    expect(adventure.phase).toBe('specialReward');
    adventure.specialChoices = ['global', 'guard', 'tank'];
    expect(adventure.chooseSpecial('global')).toBe(true);
    expect(adventure.run.special).toEqual({ id: 'global', level: 1 });
    expect(adventure.run.curses).toHaveLength(4);
    expect(new Set(adventure.run.curses).size).toBe(4);
  });

  it('脆弱立即降低生命上限，贫血按累计半次折算治疗', () => {
    const run = createRun();
    expect(addCurse(run, 'frail')).toBe(true);
    expect(run.maxHp).toBe(4);
    expect(run.hp).toBe(4);

    const anemic = createRun();
    anemic.curses = ['anemia'];
    anemic.hp = 1;
    expect(healRun(anemic, 1)).toBe(0);
    expect(healRun(anemic, 1)).toBe(1);
    expect(anemic.hp).toBe(2);
  });

  it('诅咒回声只让当前房间随机一种异象临时降一级，清房后恢复', () => {
    const adventure = new Adventure(304, 2);
    adventure.run.anomalies.echo = 2;
    adventure.run.curses = ['echoCurse'];
    adventure.enterNextRoom();
    expect(anomalyLevel(adventure.run, 'echo')).toBe(1);
    defeatAll(adventure.battle!);
    advance(adventure, 0.55);
    expect(adventure.phase).toBe('chest');
    expect(anomalyLevel(adventure.run, 'echo')).toBe(2);
  });

  it('玻璃把生命上限锁为 1；护甲与 Boss 狂热增加对应敌人血量', () => {
    const glassAdventure = new Adventure(305, 1);
    glassAdventure.enterNextRoom();
    defeatAll(glassAdventure.battle!);
    advance(glassAdventure, 0.55);
    glassAdventure.openChest();
    glassAdventure.rewardChoices = ['glass', 'echo', 'burst'];
    expect(glassAdventure.chooseAnomaly('glass')).toBe(true);
    expect(glassAdventure.run.maxHp).toBe(1);
    expect(glassAdventure.run.hp).toBe(1);

    const armored = new Adventure(306, 1);
    armored.run.curses = ['armor'];
    armored.enterNextRoom();
    expect(armored.battle!.enemies.every((enemy) => enemy.maxHp === 4)).toBe(true);

    const angry = new Adventure(307, 5);
    angry.run.curses = ['bossRage'];
    angry.enterNextRoom();
    const boss = angry.battle!.enemies.find((enemy) => enemy.kind === 'boss')!;
    expect(boss.maxHp).toBe(29);
  });
});

describe('阶段 3 异象机制', () => {
  it('无界：横向穿界从对侧继续剩余路程；Lv1 不会穿透上下边界', () => {
    const adventure = new Adventure(311, 1);
    adventure.run.anomalies.boundary = 1;
    adventure.enterNextRoom();
    const battle = adventure.battle!;
    moveEnemiesFar(battle);
    const player = battle.player;
    player.x = ARENA.right - player.radius - 20;
    player.y = ARENA.centerY;
    const span = ARENA.right - ARENA.left - player.radius * 2;
    const expectedX = player.x + 180 - span;
    battle.tryDash(1, 0);
    advance(adventure, 0.2);
    expect(player.x).toBeCloseTo(expectedX, 0);

    const vertical = new Adventure(312, 1);
    vertical.run.anomalies.boundary = 1;
    vertical.enterNextRoom();
    const battleV = vertical.battle!;
    moveEnemiesFar(battleV);
    battleV.player.y = ARENA.bottom - battleV.player.radius - 20;
    battleV.tryDash(0, 1);
    advance(vertical, 0.2);
    expect(battleV.player.y).toBeLessThanOrEqual(ARENA.bottom - battleV.player.radius);
    expect(battleV.player.y).toBeGreaterThan(ARENA.centerY);
  });

  it('穿墙会穿过晶壁，易碎会撞碎晶壁并继续冲刺', () => {
    const phase = new Adventure(313, 1);
    phase.run.anomalies.phase = 1;
    phase.enterNextRoom();
    const phaseBattle = phase.battle!;
    phaseBattle.breakables = [];
    moveEnemiesFar(phaseBattle);
    const startX = phaseBattle.player.x;
    phaseBattle.breakables.push({
      id: 999,
      x: startX + 70,
      y: phaseBattle.player.y,
      radius: 16,
    });
    phaseBattle.tryDash(1, 0);
    advance(phase, 0.2);
    expect(phaseBattle.player.x).toBeGreaterThan(startX + 150);
    expect(phaseBattle.breakables).toHaveLength(1);

    const fragile = new Adventure(314, 1);
    fragile.run.anomalies.fragile = 1;
    fragile.enterNextRoom();
    const fragileBattle = fragile.battle!;
    fragileBattle.breakables = [];
    moveEnemiesFar(fragileBattle);
    const startFX = fragileBattle.player.x;
    fragileBattle.breakables.push({
      id: 1000,
      x: startFX + 70,
      y: fragileBattle.player.y,
      radius: 16,
    });
    fragileBattle.tryDash(1, 0);
    advance(fragile, 0.2);
    expect(fragileBattle.breakables).toHaveLength(0);
    expect(fragileBattle.player.x).toBeGreaterThan(startFX + 150);
  });

  it('反弹会在边界反弹并继续剩余冲刺距离', () => {
    const adventure = new Adventure(315, 1);
    adventure.run.anomalies.bounce = 1;
    adventure.enterNextRoom();
    const battle = adventure.battle!;
    moveEnemiesFar(battle);
    const player = battle.player;
    const maxX = ARENA.right - player.radius;
    player.x = maxX - 25;
    player.y = ARENA.centerY;
    battle.tryDash(1, 0);
    advance(adventure, 0.2);
    expect(player.x).toBeLessThan(maxX - 100);
    expect(player.x).toBeGreaterThan(maxX - 180);
    expect(player.dashBounceCount).toBe(1);
  });

  it('延迟在终点留下延迟震爆；引力和爆冲会在引力井结束时结算', () => {
    const delay = new Adventure(316, 1);
    delay.run.anomalies.delay = 1;
    delay.enterNextRoom();
    const delayBattle = delay.battle!;
    moveEnemiesFar(delayBattle, true);
    const target = delayBattle.enemies[0];
    target.x = delayBattle.player.x + 180;
    target.y = delayBattle.player.y + 40;
    target.hp = 999;
    target.maxHp = 999;
    target.speed = 0;
    delayBattle.tryDash(1, 0);
    advance(delay, 0.2);
    expect(target.hp).toBe(999);
    advance(delay, 0.8);
    expect(target.hp).toBeLessThan(999);

    const gravity = new Adventure(317, 1);
    gravity.run.anomalies.gravity = 1;
    gravity.run.anomalies.burst = 1;
    gravity.enterNextRoom();
    const gravityBattle = gravity.battle!;
    moveEnemiesFar(gravityBattle);
    gravityBattle.tryDash(1, 0);
    advance(gravity, 0.2);
    expect(
      gravityBattle.hazards.some((hazard) => hazard.kind === 'gravityWell' && hazard.burstOnEnd),
    ).toBe(true);
  });

  it('交换命中换位；寄生与链冲联动生成三个友军残影', () => {
    const swap = new Adventure(318, 1);
    swap.run.anomalies.swap = 1;
    swap.enterNextRoom();
    const swapBattle = swap.battle!;
    moveEnemiesFar(swapBattle, true);
    const swapTarget = swapBattle.enemies[0];
    swapTarget.x = swapBattle.player.x + 70;
    swapTarget.y = swapBattle.player.y;
    swapTarget.hp = 999;
    swapTarget.maxHp = 999;
    swapTarget.speed = 0;
    swapBattle.tryDash(1, 0);
    advance(swap, 0.12);
    expect(swapBattle.player.x).toBeGreaterThan(swapTarget.x - 60);

    const army = new Adventure(319, 1);
    army.run.anomalies.chain = 1;
    army.run.anomalies.parasite = 1;
    army.enterNextRoom();
    const armyBattle = army.battle!;
    moveEnemiesFar(armyBattle, true);
    const victim = armyBattle.enemies[0];
    victim.x = armyBattle.player.x + 55;
    victim.y = armyBattle.player.y;
    victim.hp = 1;
    victim.maxHp = 1;
    victim.speed = 0;
    armyBattle.tryDash(1, 0);
    advance(army, 0.2);
    expect(victim.dead).toBe(true);
    expect(armyBattle.allies).toHaveLength(3);
  });

  it('血祭可在无充能时消耗生命强制冲刺，血祭与吸血溢出治疗转为短盾', () => {
    const blood = new Adventure(320, 1);
    blood.run.anomalies.blood = 1;
    blood.enterNextRoom();
    const bloodBattle = blood.battle!;
    bloodBattle.breakables = [];
    moveEnemiesFar(bloodBattle);
    bloodBattle.player.dashCharges = 0;
    bloodBattle.player.dashCooldown = 0;
    expect(bloodBattle.tryDash(1, 0)).toBe(true);
    expect(blood.run.hp).toBe(4);

    const cycle = new Adventure(321, 1);
    cycle.run.anomalies.blood = 1;
    cycle.run.anomalies.vampire = 1;
    cycle.enterNextRoom();
    const cycleBattle = cycle.battle!;
    cycleBattle.damageEnemy(cycleBattle.enemies[0], 999, 'debug');
    expect(cycleBattle.player.shortShieldCharges).toBeGreaterThan(0);
  });

  it('血祭、吸血与友军加成按设计值计算', () => {
    const run = createRun();
    run.special = { id: 'ally', level: 1 };
    expect(getAllyBonusMultiplier(run, 0)).toBe(1);
    expect(getAllyBonusMultiplier(run, 1)).toBeCloseTo(1.6, 5);
    expect(getAllyBonusMultiplier(run, 5)).toBeCloseTo(7, 5);
    run.special = { id: 'ally', level: 3 };
    expect(getAllyBonusMultiplier(run, 2)).toBeCloseTo(1 + 1.2 * 1.3, 5);
  });
});

describe('阶段 3 Boss 机制', () => {
  it('虚空吞噬者的黑洞与混沌核心的护盾会按阶段工作', () => {
    const chaos = new Adventure(331, 15);
    chaos.enterNextRoom();
    const chaosBattle = chaos.battle!;
    const chaosBoss = chaosBattle.enemies.find((enemy) => enemy.kind === 'boss')!;
    expect(chaosBoss.bossType).toBe('chaos');
    expect(chaosBoss.shieldHp).toBe(6);
    const maxHp = chaosBoss.maxHp;
    chaosBattle.damageEnemy(chaosBoss, 999, 'debug');
    expect(chaosBoss.shieldHp).toBe(0);
    expect(chaosBoss.hp).toBe(maxHp);
    chaosBattle.damageEnemy(chaosBoss, 999, 'debug');
    expect(chaosBoss.phase).toBe(2);
    expect(chaosBoss.hp).toBe(Math.ceil(maxHp * 0.66));
    expect(chaosBoss.shieldHp).toBeGreaterThan(0);

    const voidBoss = new Adventure(332, 10);
    voidBoss.enterNextRoom();
    const voidBattle = voidBoss.battle!;
    advance(voidBoss, 3.1);
    expect(voidBattle.hazards.some((hazard) => hazard.kind === 'blackhole')).toBe(true);
    expect(voidBattle.bullets.some((bullet) => bullet.homing)).toBe(true);
  });

  it('永夜核心未清时 Boss 无敌，清完核心后破领域并狂暴', () => {
    const adventure = new Adventure(333, 20);
    adventure.enterNextRoom();
    const battle = adventure.battle!;
    const boss = battle.enemies.find((enemy) => enemy.kind === 'boss')!;
    expect(boss.protected).toBe(true);
    const hp = boss.hp;
    battle.damageEnemy(boss, 999, 'debug');
    expect(boss.hp).toBe(hp);
    for (const core of battle.enemies.filter((enemy) => enemy.kind === 'core')) {
      battle.damageEnemy(core, 999, 'debug');
    }
    advance(adventure, 0.1);
    expect(boss.protected).toBe(false);
    expect(boss.enraged).toBe(true);
    battle.damageEnemy(boss, 999, 'debug');
    expect(boss.hp).toBeLessThan(hp);
  });

  it('无名者先由 70% 暗影勇者登场，击败暗影后才现身', () => {
    const adventure = new Adventure(334, 25);
    adventure.enterNextRoom();
    const battle = adventure.battle!;
    const boss = battle.enemies.find((enemy) => enemy.kind === 'boss')!;
    const dark = battle.enemies.find((enemy) => enemy.kind === 'darkPlayer')!;
    expect(boss.hidden).toBe(true);
    expect(dark.hp).toBe(Math.max(3, Math.round(8 * battle.power * 0.7)));
    battle.damageEnemy(boss, 999, 'debug');
    expect(boss.hp).toBe(boss.maxHp);
    battle.damageEnemy(dark, 999, 'debug');
    advance(adventure, 0.1);
    expect(boss.hidden).toBe(false);
    expect(boss.protected).toBe(false);
    battle.damageEnemy(boss, 999, 'debug');
    expect(boss.hp).toBeLessThan(boss.maxHp);
  });
});
