export const ANOMALY_IDS = [
  'echo',
  'swap',
  'magnet',
  'parasite',
  'double',
  'long',
  'burst',
  'bounce',
  'chain',
  'mine',
  'return',
  'phase',
  'slow',
  'vampire',
  'delay',
  'blood',
  'glass',
  'fragile',
  'boundary',
  'gravity',
  'frost',
  'decoy',
] as const;

export type AnomalyId = (typeof ANOMALY_IDS)[number];

export interface AnomalyDefinition {
  name: string;
  glyph: string;
  color: string;
  flavor: string;
  maxLevel: number;
  levels: readonly [string, string, string];
  /** 前期奖励保底用的输出牌标记。 */
  output: boolean;
  /** 完整版 22 种异象中的 5 种高波动 / 高风险异象。 */
  danger: boolean;
}

export const ANOMALIES: Record<AnomalyId, AnomalyDefinition> = {
  echo: {
    name: '回声',
    glyph: '回',
    color: '#60e6ff',
    flavor: '余势未尽，再冲一次。',
    maxLevel: 3,
    levels: ['冲刺结束后，0.25 秒再向前冲刺 1 次', '回声次数增加到 2 次', '回声次数增加到 3 次'],
    output: true,
    danger: false,
  },
  swap: {
    name: '交换',
    glyph: '换',
    color: '#cc66ff',
    flavor: '站到敌人的位置上，再让它的攻击落空。',
    maxLevel: 3,
    levels: ['冲刺命中敌人时与它交换位置', '交换后 0.5 秒无敌', '交换时在敌人落点引发爆炸'],
    output: false,
    danger: true,
  },
  magnet: {
    name: '磁力',
    glyph: '磁',
    color: '#ff7ac8',
    flavor: '敌人的火光，也可以为你所用。',
    maxLevel: 3,
    levels: ['冲刺时反转附近的敌方子弹', '反转范围 +35%', '反转后的子弹伤害翻倍'],
    output: false,
    danger: false,
  },
  parasite: {
    name: '寄生',
    glyph: '寄',
    color: '#66ffcc',
    flavor: '被击碎的影子，也会重新长出爪牙。',
    maxLevel: 3,
    levels: [
      '击杀敌人时生成 1 个友方残影',
      '击杀敌人时生成 2 个友方残影',
      '友方残影的冲刺速度翻倍',
    ],
    output: true,
    danger: false,
  },
  double: {
    name: '双冲',
    glyph: '冲',
    color: '#72f1c8',
    flavor: '多留一次机会给自己。',
    maxLevel: 3,
    levels: ['冲刺充能 +1', '冲刺充能再 +1', '冲刺充能再 +1'],
    output: true,
    danger: false,
  },
  long: {
    name: '长冲',
    glyph: '长',
    color: '#ffd166',
    flavor: '离危险更远，也离敌人更远。',
    maxLevel: 3,
    levels: ['冲刺距离 +55%，冷却 +25%', '冲刺距离 +85%，冷却 +35%', '冲刺距离 +115%，冷却 +45%'],
    output: false,
    danger: false,
  },
  burst: {
    name: '爆冲',
    glyph: '爆',
    color: '#ff9b59',
    flavor: '终点，才是一场爆炸的开始。',
    maxLevel: 3,
    levels: ['冲刺终点产生一次小范围爆炸', '爆炸范围扩大', '爆炸伤害翻倍'],
    output: true,
    danger: false,
  },
  bounce: {
    name: '反弹',
    glyph: '弹',
    color: '#88ccff',
    flavor: '撞上墙，不代表路到了尽头。',
    maxLevel: 3,
    levels: ['冲刺撞到边界后反弹 1 次', '反弹次数增加到 2 次', '反弹次数增加到 3 次'],
    output: true,
    danger: false,
  },
  chain: {
    name: '链冲',
    glyph: '链',
    color: '#f9e56d',
    flavor: '只要还在冲刺，就没有停下的理由。',
    maxLevel: 3,
    levels: ['冲刺直接击杀时，回满充能', '冲刺击杀额外回复 1 点生命', '冲刺击杀再引发一次爆炸'],
    output: true,
    danger: false,
  },
  mine: {
    name: '地雷',
    glyph: '雷',
    color: '#ff79bd',
    flavor: '把来时的路，变成陷阱。',
    maxLevel: 3,
    levels: ['冲刺起点留下 1.8 秒后爆炸的地雷', '地雷爆炸范围扩大', '地雷爆炸伤害翻倍'],
    output: true,
    danger: false,
  },
  return: {
    name: '折返',
    glyph: '返',
    color: '#8de88c',
    flavor: '你的路，会从身后追上来。',
    maxLevel: 3,
    levels: [
      '冲刺与回声结束后，沿反方向折返一次',
      '折返等待缩短到 0.32 秒',
      '折返等待缩短到 0.25 秒',
    ],
    output: true,
    danger: false,
  },
  phase: {
    name: '穿墙',
    glyph: '穿',
    color: '#aa88ff',
    flavor: '墙是给没有尽头的人准备的。',
    maxLevel: 3,
    levels: ['冲刺可穿过可破坏晶壁', '穿过晶壁时，冲刺冷却缩短 30%', '穿越晶壁时引发一次爆炸'],
    output: false,
    danger: false,
  },
  slow: {
    name: '慢速',
    glyph: '缓',
    color: '#88ddff',
    flavor: '冲刺的一瞬，世界蹑手蹑脚。',
    maxLevel: 3,
    levels: [
      '冲刺期间敌人与敌弹速度降至 30%',
      '冲刺期间敌人与敌弹速度降至 20%',
      '冲刺期间敌人与敌弹速度降至 10%',
    ],
    output: false,
    danger: false,
  },
  vampire: {
    name: '吸血',
    glyph: '吸',
    color: '#ff5588',
    flavor: '活下来的方式，问倒下的敌人。',
    maxLevel: 3,
    levels: [
      '击杀回复 1 点生命（上限 5）',
      '击杀回复 1 点生命（上限 6）',
      '击杀回复 2 点生命（上限 6）',
    ],
    output: false,
    danger: false,
  },
  delay: {
    name: '延迟',
    glyph: '延',
    color: '#88ff88',
    flavor: '终点不是结束，只是引线点燃之处。',
    maxLevel: 3,
    levels: [
      '冲刺终点留下 0.65 秒后引爆的延迟震爆',
      '震爆范围扩大，并减速范围内敌人',
      '震爆还会清除范围内的敌方子弹',
    ],
    output: true,
    danger: false,
  },
  blood: {
    name: '血祭',
    glyph: '祭',
    color: '#cc3333',
    flavor: '没有路的时候，就用代价开路。',
    maxLevel: 3,
    levels: [
      '充能不足时，消耗 1 点生命强制冲刺',
      '冲刺击杀回复 1 点生命',
      '强制冲刺留下回血并减速敌人的血雾',
    ],
    output: false,
    danger: true,
  },
  glass: {
    name: '玻璃',
    glyph: '璃',
    color: '#ffeeee',
    flavor: '一碰就碎，所以更要快得让人碰不到。',
    maxLevel: 3,
    levels: [
      '生命上限锁定为 1；主动冲刺无敌延长 0.2 秒',
      '主动冲刺无敌再延长 0.3 秒；冲刺冷却缩短 20%',
      '每间房一次碎裂保命；冲刺冷却合计缩短 35%',
    ],
    output: false,
    danger: true,
  },
  fragile: {
    name: '易碎',
    glyph: '碎',
    color: '#ffaa44',
    flavor: '拦路的墙，只是还没碎。',
    maxLevel: 3,
    levels: [
      '冲刺可撞碎可破坏晶壁',
      '撞碎晶壁获得 1 层临时护盾，并返还部分冲刺冷却',
      '撞碎晶壁时释放推开敌人并清除敌弹的碎片冲击',
    ],
    output: false,
    danger: true,
  },
  boundary: {
    name: '无界',
    glyph: '界',
    color: '#9e7bff',
    flavor: '边框不是墙，只是还没越过的线。',
    maxLevel: 3,
    levels: [
      '冲刺可穿过左右边界，从对侧继续剩余路程',
      '上下边界也可穿越',
      '穿越出口时清除敌弹并减速敌人',
    ],
    output: false,
    danger: true,
  },
  gravity: {
    name: '引力锚',
    glyph: '引',
    color: '#7a8cff',
    flavor: '终点不欢迎你，却会让敌人靠近。',
    maxLevel: 3,
    levels: [
      '冲刺终点生成引力井，吸引普通敌人并减速 Boss',
      '引力井范围扩大，持续时间延长',
      '引力井结束时清除范围内的敌弹',
    ],
    output: false,
    danger: false,
  },
  frost: {
    name: '霜痕',
    glyph: '霜',
    color: '#b8f4ff',
    flavor: '来时的路，结了一层不肯化的霜。',
    maxLevel: 3,
    levels: [
      '冲刺路径留下霜痕，减速经过的敌人',
      '霜痕范围与持续时间增加',
      '霜痕还会减速穿过的敌弹',
    ],
    output: false,
    danger: false,
  },
  decoy: {
    name: '残像诱饵',
    glyph: '饵',
    color: '#f0a6ff',
    flavor: '站在原地，替另一个人承受所有瞄准。',
    maxLevel: 3,
    levels: [
      '冲刺终点留下残像诱饵，吸引普通敌人与新发射的瞄准弹',
      '诱饵持续时间更长，能承受更多打击',
      '诱饵消失时释放推开敌人并清除敌弹的脉冲',
    ],
    output: false,
    danger: false,
  },
};

export const STARTER_ANOMALY_IDS: readonly AnomalyId[] = [
  'echo',
  'burst',
  'double',
  'long',
  'mine',
  'return',
];

export const SPECIAL_IDS = ['charge', 'guard', 'tank', 'ally', 'global'] as const;

export type SpecialId = (typeof SPECIAL_IDS)[number];

export interface SpecialDefinition {
  name: string;
  glyph: string;
  color: string;
  flavor: string;
  maxLevel: number;
  levels: readonly string[];
}

export const SPECIALS: Record<SpecialId, SpecialDefinition> = {
  charge: {
    name: '蓄能',
    glyph: '蓄',
    color: '#ffd166',
    flavor: '失去的每一滴血，都磨亮了刃。',
    maxLevel: 3,
    levels: [
      '每损失 1 点生命，冲刺与爆炸伤害 +12%',
      '每损失 1 点生命，冲刺与爆炸伤害 +18%',
      '每损失 1 点生命，冲刺与爆炸伤害 +25%',
    ],
  },
  guard: {
    name: '守护',
    glyph: '守',
    color: '#6edbf7',
    flavor: '以盾止伤，也以盾为限。',
    maxLevel: 3,
    levels: [
      '主动冲刺获得 1 层护盾（最多 3 层）；对敌单次伤害上限 8',
      '对敌单次伤害上限提升到 11',
      '对敌单次伤害上限提升到 14',
    ],
  },
  tank: {
    name: '肉盾',
    glyph: '盾',
    color: '#b8e68f',
    flavor: '伤口会结痂，盔甲会记住。',
    maxLevel: 3,
    levels: [
      '击杀可提高生命上限；上限越高冲刺伤害越低；接触反伤',
      '生命上限最高可达 18，反伤提高',
      '生命上限最高可达 20，反伤提高',
    ],
  },
  ally: {
    name: '友军',
    glyph: '军',
    color: '#66ffcc',
    flavor: '影子不算孤单。',
    maxLevel: 3,
    levels: [
      '残影与地雷计入友军（上限 5）；1/2/3/4/5 个友军依次使冲刺与爆炸伤害 +60%/120%/200%/300%/600%',
      '友军加成额外 +15%',
      '友军加成额外 +30%',
    ],
  },
  global: {
    name: '全局',
    glyph: '全',
    color: '#ff5588',
    flavor: '把整座地牢的规则，一起押上赌桌。',
    maxLevel: 4,
    levels: [
      '冲刺、爆炸与友军伤害 ×2；立即获得 4 个随机诅咒',
      '伤害 ×2.5；追加 3 个随机诅咒',
      '伤害 ×3；追加 2 个随机诅咒',
      '伤害 ×3.5；追加 1 个随机诅咒',
    ],
  },
};

export const SYNERGY_IDS = [
  'time_loop',
  'magnet_burst',
  'fragile_bounce',
  'blood_cycle',
  'phase_smash',
  'shade_army',
  'mega_dash',
  'slow_burst',
  'gravity_burst',
  'frost_burst',
  'mirror',
] as const;

export type SynergyId = (typeof SYNERGY_IDS)[number];

export interface SynergyDefinition {
  id: SynergyId;
  name: string;
  requires: readonly AnomalyId[];
  description: string;
}

export const SYNERGIES: Record<SynergyId, SynergyDefinition> = {
  time_loop: {
    id: 'time_loop',
    name: '时间回环',
    requires: ['echo', 'return'],
    description: '折返结束后，回声会沿着返程方向继续触发。',
  },
  magnet_burst: {
    id: 'magnet_burst',
    name: '磁爆',
    requires: ['magnet', 'burst'],
    description: '磁力反转的子弹命中敌人时，引发一次爆冲爆炸。',
  },
  fragile_bounce: {
    id: 'fragile_bounce',
    name: '碎墙弹',
    requires: ['fragile', 'bounce'],
    description: '撞碎可破坏墙不消耗剩余反弹次数，仍然触发碎墙效果。',
  },
  blood_cycle: {
    id: 'blood_cycle',
    name: '血色循环',
    requires: ['blood', 'vampire'],
    description: '血祭与吸血产生的溢出治疗逐点转为短盾（最多 3 层、6 秒）；血雾持续 +0.5 秒。',
  },
  phase_smash: {
    id: 'phase_smash',
    name: '穿墙破坏',
    requires: ['phase', 'fragile'],
    description: '穿墙冲刺经过可破坏墙即碎并触发易碎效果；外框无效。',
  },
  shade_army: {
    id: 'shade_army',
    name: '残影大军',
    requires: ['chain', 'parasite'],
    description: '冲刺直接击杀并触发链冲时生成 3 个友方残影；自动击杀不回充能、不触发本联动。',
  },
  mega_dash: {
    id: 'mega_dash',
    name: '超长双冲',
    requires: ['double', 'long'],
    description: '长冲的距离加成结算后再额外 +50% 冲刺距离，不加伤害与无敌。',
  },
  slow_burst: {
    id: 'slow_burst',
    name: '缓爆',
    requires: ['delay', 'burst'],
    description: '爆冲与延迟震爆合并成一次爆炸，范围额外 +50%，继承减速与清弹，只结算一次。',
  },
  gravity_burst: {
    id: 'gravity_burst',
    name: '引力爆破',
    requires: ['gravity', 'burst'],
    description: '爆冲在引力井结束时于井心结算，范围 +25%，先牵引敌人再结算。',
  },
  frost_burst: {
    id: 'frost_burst',
    name: '霜爆',
    requires: ['frost', 'delay'],
    description: '延迟震爆命中霜痕中的敌人时，普通敌人冻结 0.6 秒，Boss 减速 40% 持续 1 秒。',
  },
  mirror: {
    id: 'mirror',
    name: '磁镜',
    requires: ['decoy', 'magnet'],
    description: '敌弹命中诱饵后反转射向最近敌人；每颗子弹只反射一次，诱饵承受次数耗尽就停止。',
  },
};

export const CURSE_IDS = [
  'frail',
  'mania',
  'armor',
  'vignette',
  'lag',
  'anemia',
  'greed',
  'boom',
  'echoCurse',
  'bossRage',
] as const;

export type CurseId = (typeof CURSE_IDS)[number];

export interface CurseDefinition {
  name: string;
  glyph: string;
  color: string;
  description: string;
}

export const CURSES: Record<CurseId, CurseDefinition> = {
  frail: { name: '脆弱', glyph: '弱', color: '#ff6a7a', description: '最大生命 -1' },
  mania: {
    name: '狂躁',
    glyph: '躁',
    color: '#ff8855',
    description: '敌人移速 +20%，攻击频率 +15%',
  },
  armor: { name: '铁壁', glyph: '壁', color: '#b0b8c8', description: '敌人生命 +25%' },
  vignette: { name: '短视', glyph: '暗', color: '#7b6fa8', description: '视野四周变暗' },
  lag: { name: '迟滞', glyph: '滞', color: '#99a0c0', description: '冲刺冷却 +25%' },
  anemia: { name: '贫血', glyph: '贫', color: '#ff99aa', description: '回血、吸血效果减半' },
  greed: {
    name: '贪婪',
    glyph: '贪',
    color: '#ffd166',
    description: '异象宝箱从三选一变为二选一',
  },
  boom: { name: '自爆', glyph: '爆', color: '#ff7a44', description: '敌人死亡留下 1 秒后的爆炸区' },
  echoCurse: {
    name: '诅咒回声',
    glyph: '咒',
    color: '#c08cff',
    description: '每进新房间，随机一种异象临时降 1 级',
  },
  bossRage: {
    name: 'Boss 狂热',
    glyph: '狂',
    color: '#ff5a7a',
    description: 'Boss 生命 +20%',
  },
};

export const THEME_IDS = ['abyss', 'starfall', 'forge', 'moon', 'blank'] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export interface ThemePalette {
  wallA: string;
  wallB: string;
  wallEdge: string;
  floorA: string;
  floorB: string;
  accent: string;
  glow: string;
}

export interface ThemeDefinition {
  name: string;
  caption: string;
  normal: ThemePalette;
  boss: ThemePalette;
}

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  abyss: {
    name: '深渊熔窟',
    caption: '洋红 · 余烬 · 破碎祭坛',
    normal: {
      wallA: '#261a38',
      wallB: '#1c132b',
      wallEdge: '#3d2e56',
      floorA: '#1a1325',
      floorB: '#171020',
      accent: '#6d44b8',
      glow: '#ff9e4d',
    },
    boss: {
      wallA: '#3a1928',
      wallB: '#29111e',
      wallEdge: '#5d2d38',
      floorA: '#25141e',
      floorB: '#1d101a',
      accent: '#d95f52',
      glow: '#ff9e4d',
    },
  },
  starfall: {
    name: '星蚀空域',
    caption: '深蓝 · 紫色星环 · 重力裂隙',
    normal: {
      wallA: '#182342',
      wallB: '#111a32',
      wallEdge: '#34467a',
      floorA: '#0e1832',
      floorB: '#0b1328',
      accent: '#5b72e8',
      glow: '#8e87ff',
    },
    boss: {
      wallA: '#252060',
      wallB: '#181446',
      wallEdge: '#5552a8',
      floorA: '#131437',
      floorB: '#0f0f2d',
      accent: '#9d7dff',
      glow: '#7ecbff',
    },
  },
  forge: {
    name: '锻炉回廊',
    caption: '橙红 · 熔炉 · 旋转机括',
    normal: {
      wallA: '#3a211c',
      wallB: '#2a1512',
      wallEdge: '#68402e',
      floorA: '#281712',
      floorB: '#20110e',
      accent: '#c66335',
      glow: '#ffb04d',
    },
    boss: {
      wallA: '#4a1e18',
      wallB: '#30110d',
      wallEdge: '#8b4527',
      floorA: '#311711',
      floorB: '#260f0b',
      accent: '#ff7c37',
      glow: '#ffd06a',
    },
  },
  moon: {
    name: '沉月寒庭',
    caption: '月蓝 · 冷光 · 霜纹',
    normal: {
      wallA: '#17283b',
      wallB: '#101c2d',
      wallEdge: '#314f6e',
      floorA: '#101e2d',
      floorB: '#0c1724',
      accent: '#4e8ec9',
      glow: '#c4edff',
    },
    boss: {
      wallA: '#1d3b5c',
      wallB: '#122740',
      wallEdge: '#447aa7',
      floorA: '#142e49',
      floorB: '#0f2238',
      accent: '#75c8ff',
      glow: '#e3f7ff',
    },
  },
  blank: {
    name: '空白王座',
    caption: '黑白灰 · 无色彩的高对比',
    normal: {
      wallA: '#2d2d38',
      wallB: '#202028',
      wallEdge: '#5d5d72',
      floorA: '#17171e',
      floorB: '#121218',
      accent: '#9b9bb0',
      glow: '#efeff8',
    },
    boss: {
      wallA: '#464653',
      wallB: '#2c2c35',
      wallEdge: '#8d8da5',
      floorA: '#22222b',
      floorB: '#17171e',
      accent: '#e3e3f2',
      glow: '#ffffff',
    },
  },
};

export const BOSS_IDS = ['abyss', 'void', 'chaos', 'night', 'nameless'] as const;

export type BossId = (typeof BOSS_IDS)[number];

export interface BossDefinition {
  name: string;
  theme: ThemeId;
  color: string;
  glyph: string;
  baseHp: number;
  phaseNames: readonly [string, string, string];
  mechanic: string;
}

export const BOSSES: Record<BossId, BossDefinition> = {
  abyss: {
    name: '深渊之主',
    theme: 'abyss',
    color: '#ff5dbb',
    glyph: '渊',
    baseHp: 24,
    phaseNames: ['余烬军团', '深渊裂潮', '王座崩解'],
    mechanic: '召唤军团；军团存活时 Boss 无敌，清场后破防',
  },
  void: {
    name: '虚空吞噬者',
    theme: 'starfall',
    color: '#aa77ff',
    glyph: '虚',
    baseHp: 30,
    phaseNames: ['星环牵引', '黑洞回廊', '奇点追猎'],
    mechanic: '引力拉扯、黑洞与追踪弹；非全屏黑洞留安全区',
  },
  chaos: {
    name: '混沌核心',
    theme: 'forge',
    color: '#ff8844',
    glyph: '混',
    baseHp: 36,
    phaseNames: ['熔芯护壳', '旋转机括', '过载熔炉'],
    mechanic: '护盾与旋转弹臂；免疫磁力反伤，保留冲刺/爆炸路径',
  },
  night: {
    name: '永夜君王',
    theme: 'moon',
    color: '#75c8ff',
    glyph: '夜',
    baseHp: 42,
    phaseNames: ['永夜领域', '霜月核心', '月蚀狂怒'],
    mechanic: '永夜领域与核心；清完核心破领域并触发 Boss 狂暴',
  },
  nameless: {
    name: '无名者',
    theme: 'blank',
    color: '#f0f0ff',
    glyph: '无',
    baseHp: 48,
    phaseNames: ['暗影替身', '空白镜面', '无名王座'],
    mechanic: '先出现 70% 复刻的黑暗版主角，击败本体后才现身',
  },
};

export function getThemeForRoom(room: number): ThemeId {
  const index = Math.floor(Math.max(0, room - 1) / 5) % THEME_IDS.length;
  return THEME_IDS[index];
}

export function getBossForRoom(room: number): BossId {
  const index = Math.floor(Math.max(0, room - 1) / 5) % BOSS_IDS.length;
  return BOSS_IDS[index];
}
