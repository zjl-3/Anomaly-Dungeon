export const ANOMALY_IDS = [
  'echo',
  'burst',
  'double',
  'long',
  'mine',
  'return',
  'magnet',
  'chain',
] as const;

export type AnomalyId = (typeof ANOMALY_IDS)[number];

export interface AnomalyDefinition {
  name: string;
  glyph: string;
  color: string;
  flavor: string;
  maxLevel: number;
  levels: readonly [string, string, string];
}

export const ANOMALIES: Record<AnomalyId, AnomalyDefinition> = {
  echo: {
    name: '回声',
    glyph: '回',
    color: '#60e6ff',
    flavor: '余势未尽，再冲一次。',
    maxLevel: 3,
    levels: ['冲刺结束后，0.25 秒再向前冲刺 1 次', '回声次数增加到 2 次', '回声次数增加到 3 次'],
  },
  burst: {
    name: '爆冲',
    glyph: '爆',
    color: '#ff9b59',
    flavor: '终点，才是一场爆炸的开始。',
    maxLevel: 3,
    levels: ['冲刺终点产生一次小范围爆炸', '爆炸范围扩大', '爆炸伤害翻倍'],
  },
  double: {
    name: '双冲',
    glyph: '冲',
    color: '#72f1c8',
    flavor: '多留一次机会给自己。',
    maxLevel: 3,
    levels: ['冲刺充能 +1', '冲刺充能再 +1', '冲刺充能再 +1'],
  },
  long: {
    name: '长冲',
    glyph: '长',
    color: '#ffd166',
    flavor: '离危险更远，也离敌人更远。',
    maxLevel: 3,
    levels: ['冲刺距离 +55%，冷却 +25%', '冲刺距离 +85%，冷却 +35%', '冲刺距离 +115%，冷却 +45%'],
  },
  mine: {
    name: '地雷',
    glyph: '雷',
    color: '#ff79bd',
    flavor: '把来时的路，变成陷阱。',
    maxLevel: 3,
    levels: ['冲刺起点留下 1.8 秒后爆炸的地雷', '地雷爆炸范围扩大', '地雷爆炸伤害翻倍'],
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
  },
  magnet: {
    name: '磁力',
    glyph: '磁',
    color: '#ff7ac8',
    flavor: '敌人的火光，也可以为你所用。',
    maxLevel: 3,
    levels: ['冲刺时反转附近的敌方子弹', '反转范围 +35%', '反转后的子弹伤害翻倍'],
  },
  chain: {
    name: '链冲',
    glyph: '链',
    color: '#f9e56d',
    flavor: '只要还在冲刺，就没有停下的理由。',
    maxLevel: 3,
    levels: ['冲刺直接击杀时，回满充能', '冲刺击杀额外回复 1 点生命', '冲刺击杀再引发一次爆炸'],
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

export const SPECIAL_IDS = ['charge', 'guard', 'tank'] as const;

export type SpecialId = (typeof SPECIAL_IDS)[number];

export interface SpecialDefinition {
  name: string;
  glyph: string;
  color: string;
  flavor: string;
  maxLevel: number;
  levels: readonly [string, string, string];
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
};

export type SynergyId = 'time_loop' | 'magnet_burst' | 'mega_dash';

export interface SynergyDefinition {
  id: SynergyId;
  name: string;
  requires: readonly AnomalyId[];
  description: string;
}

export const SYNERGY_IDS: readonly SynergyId[] = ['time_loop', 'magnet_burst', 'mega_dash'];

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
  mega_dash: {
    id: 'mega_dash',
    name: '超长双冲',
    requires: ['double', 'long'],
    description: '冲刺距离额外 +50%。',
  },
};
