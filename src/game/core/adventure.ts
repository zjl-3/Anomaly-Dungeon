import {
  ANOMALIES,
  ANOMALY_IDS,
  SPECIAL_IDS,
  SPECIALS,
  STARTER_ANOMALY_IDS,
  SYNERGIES,
  type AnomalyId,
  type SpecialId,
} from './content';
import {
  Battle,
  anomalyLevel,
  estimatePower,
  getActiveSynergies,
  type RunState,
  createRun,
} from './battle';
import { Rng, randomSeed } from './rng';

export type AdventurePhase =
  'transition' | 'playing' | 'chest' | 'anomalyReward' | 'specialReward' | 'gameover';

export interface AnomalyChoiceView {
  id: AnomalyId;
  name: string;
  glyph: string;
  color: string;
  description: string;
  flavor: string;
  intent: 'new' | 'upgrade';
  levelBefore: number;
  levelAfter: number;
  synergyHint: string | null;
}

export interface SpecialChoiceView {
  id: SpecialId;
  name: string;
  glyph: string;
  color: string;
  description: string;
  flavor: string;
  intent: 'new' | 'upgrade' | 'replace';
  levelBefore: number;
  levelAfter: number;
  replacedName: string | null;
}

export type ChoiceView = AnomalyChoiceView | SpecialChoiceView;

export interface RunStats {
  room: number;
  cleared: number;
  kills: number;
  anomalyCount: number;
  specialName: string | null;
}

export interface AdventureSnapshot {
  phase: AdventurePhase;
  room: number;
  isBoss: boolean;
  choices: ChoiceView[];
  specialName: string | null;
  specialLevel: number;
  stats: RunStats | null;
}

export class Adventure {
  readonly seed: number;
  readonly run: RunState;
  phase: AdventurePhase = 'transition';
  pendingRoom: number;
  battle: Battle | null = null;
  rewardChoices: AnomalyId[] = [];
  specialChoices: SpecialId[] = [];

  private readonly rng: Rng;
  private readonly listeners = new Set<() => void>();
  private snapshot: AdventureSnapshot;

  constructor(seed: number = randomSeed(), startingRoom = 1) {
    this.seed = seed;
    this.run = createRun();
    this.pendingRoom = startingRoom;
    this.rng = new Rng(seed);
    this.snapshot = this.buildSnapshot();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): AdventureSnapshot => this.snapshot;

  enterNextRoom(): boolean {
    if (this.phase !== 'transition') return false;
    const room = this.pendingRoom;
    this.battle = new Battle(this.run, room, this.rng, estimatePower(this.run));
    this.phase = 'playing';
    this.emit();
    return true;
  }

  update(dt: number): void {
    if (!this.battle) return;
    if (this.phase !== 'playing' && this.phase !== 'chest') return;

    this.battle.update(dt);

    if (this.battle.outcome === 'dead') {
      this.phase = 'gameover';
      this.emit();
      return;
    }
    if (this.battle.outcome === 'chest' && this.phase === 'playing') {
      this.phase = 'chest';
      this.emit();
    }
  }

  setMoveInput(x: number, y: number): void {
    if (this.phase === 'playing' || this.phase === 'chest') {
      this.battle?.setMoveInput(x, y);
    }
  }

  tryDash(dx?: number, dy?: number): boolean {
    if (this.phase !== 'playing' || !this.battle) return false;
    return this.battle.tryDash(dx, dy);
  }

  tryDashToward(targetX: number, targetY: number): boolean {
    if (this.phase !== 'playing' || !this.battle) return false;
    return this.battle.tryDashToward(targetX, targetY);
  }

  openChest(): boolean {
    if (this.phase !== 'chest' || !this.battle?.chest) return false;

    const chest = this.battle.chest;
    this.battle.chest = null;

    if (chest.kind === 'special') {
      this.specialChoices = this.rollSpecialChoices();
      if (this.specialChoices.length === 0) {
        this.finishReward();
        return true;
      }
      this.phase = 'specialReward';
    } else {
      this.rewardChoices = this.rollAnomalyChoices();
      if (this.rewardChoices.length === 0) {
        this.run.hp = Math.min(this.run.maxHp, this.run.hp + 1);
        this.finishReward();
        return true;
      }
      this.phase = 'anomalyReward';
    }

    this.emit();
    return true;
  }

  chooseAnomaly(id: AnomalyId): boolean {
    if (this.phase !== 'anomalyReward' || !this.rewardChoices.includes(id)) return false;
    const current = anomalyLevel(this.run, id);
    const maxLevel = ANOMALIES[id].maxLevel;
    if (current >= maxLevel) return false;

    this.run.anomalies[id] = current + 1;
    this.finishReward();
    return true;
  }

  chooseSpecial(id: SpecialId): boolean {
    if (this.phase !== 'specialReward' || !this.specialChoices.includes(id)) return false;

    if (this.run.special?.id === id) {
      if (this.run.special.level >= SPECIALS[id].maxLevel) return false;
      this.run.special.level += 1;
    } else {
      this.run.special = { id, level: 1 };
    }

    this.finishReward();
    return true;
  }

  private finishReward(): void {
    this.rewardChoices = [];
    this.specialChoices = [];
    this.run.cleared += 1;
    if (this.run.cleared % 2 === 0) {
      this.run.baseDamage += 1;
    }
    this.pendingRoom = this.run.room + 1;
    this.battle = null;
    this.phase = 'transition';
    this.emit();
  }

  private rollAnomalyChoices(): AnomalyId[] {
    const eligible = ANOMALY_IDS.filter(
      (id) => anomalyLevel(this.run, id) < ANOMALIES[id].maxLevel,
    );
    const shuffled = this.rng.shuffle(eligible);

    if (this.run.room === 1) {
      const starters = shuffled.filter((id) => STARTER_ANOMALY_IDS.includes(id));
      const rest = shuffled.filter((id) => !STARTER_ANOMALY_IDS.includes(id));
      return [...starters, ...rest].slice(0, 3);
    }
    return shuffled.slice(0, 3);
  }

  private rollSpecialChoices(): SpecialId[] {
    const current = this.run.special;
    const choices: SpecialId[] = [];
    if (current && current.level < SPECIALS[current.id].maxLevel) {
      choices.push(current.id);
    }

    const others = this.rng.shuffle(SPECIAL_IDS.filter((id) => id !== current?.id));
    for (const id of others) {
      if (choices.length >= 3) break;
      choices.push(id);
    }
    return choices;
  }

  private buildSnapshot(): AdventureSnapshot {
    const room = this.phase === 'transition' ? this.pendingRoom : this.run.room;
    const isBoss = room > 0 && room % 5 === 0;
    let choices: ChoiceView[] = [];

    if (this.phase === 'anomalyReward') {
      choices = this.rewardChoices.map((id) => this.makeAnomalyChoice(id));
    } else if (this.phase === 'specialReward') {
      choices = this.specialChoices.map((id) => this.makeSpecialChoice(id));
    }

    const stats: RunStats | null =
      this.phase === 'gameover'
        ? {
            room: this.run.room,
            cleared: this.run.cleared,
            kills: this.run.kills,
            anomalyCount: Object.values(this.run.anomalies).filter((level) => level && level > 0)
              .length,
            specialName: this.run.special ? SPECIALS[this.run.special.id].name : null,
          }
        : null;

    return {
      phase: this.phase,
      room,
      isBoss,
      choices,
      specialName: this.run.special ? SPECIALS[this.run.special.id].name : null,
      specialLevel: this.run.special?.level ?? 0,
      stats,
    };
  }

  private makeAnomalyChoice(id: AnomalyId): AnomalyChoiceView {
    const definition = ANOMALIES[id];
    const levelBefore = anomalyLevel(this.run, id);
    const levelAfter = Math.min(definition.maxLevel, levelBefore + 1);
    const preview: RunState = {
      ...this.run,
      anomalies: { ...this.run.anomalies, [id]: levelAfter },
    };
    const before = new Set(getActiveSynergies(this.run));
    const unlocked = getActiveSynergies(preview).filter((synergyId) => !before.has(synergyId));

    return {
      id,
      name: definition.name,
      glyph: definition.glyph,
      color: definition.color,
      description: definition.levels[levelAfter - 1],
      flavor: definition.flavor,
      intent: levelBefore > 0 ? 'upgrade' : 'new',
      levelBefore,
      levelAfter,
      synergyHint:
        unlocked.length > 0
          ? `新联动：${unlocked.map((synergyId) => SYNERGIES[synergyId].name).join('、')}`
          : null,
    };
  }

  private makeSpecialChoice(id: SpecialId): SpecialChoiceView {
    const definition = SPECIALS[id];
    const current = this.run.special;
    const isSame = current?.id === id;
    const levelBefore = isSame ? current.level : 0;
    const levelAfter = isSame ? Math.min(definition.maxLevel, levelBefore + 1) : 1;

    return {
      id,
      name: definition.name,
      glyph: definition.glyph,
      color: definition.color,
      description: definition.levels[levelAfter - 1],
      flavor: definition.flavor,
      intent: isSame ? 'upgrade' : current ? 'replace' : 'new',
      levelBefore,
      levelAfter,
      replacedName: current && !isSame ? SPECIALS[current.id].name : null,
    };
  }

  private emit(): void {
    this.snapshot = this.buildSnapshot();
    for (const listener of this.listeners) {
      listener();
    }
  }
}
