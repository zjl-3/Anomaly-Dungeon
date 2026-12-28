import type { ThemeId } from './core/content';

export type SoundEffect =
  | 'dash'
  | 'hit'
  | 'explode'
  | 'enemyKilled'
  | 'playerHit'
  | 'shieldBreak'
  | 'bossPhase'
  | 'chest'
  | 'reward'
  | 'break'
  | 'heal'
  | 'gameover'
  | 'select'
  | 'ui'
  | 'warp';

const MUSIC_MOTIF: Record<ThemeId, readonly number[]> = {
  abyss: [220.0, 0, 261.63, 0, 329.63, 0, 261.63, 0, 220.0, 0, 246.94, 0, 261.63, 0, 0, 0],
  starfall: [523.25, 0, 659.25, 0, 783.99, 0, 659.25, 0, 440.0, 0, 523.25, 0, 659.25, 0, 0, 0],
  forge: [146.83, 0, 146.83, 0, 220.0, 0, 174.61, 0, 146.83, 146.83, 0, 261.63, 0, 196.0, 0, 0],
  moon: [392.0, 0, 0, 466.16, 0, 523.25, 0, 0, 392.0, 0, 0, 440.0, 0, 523.25, 0, 0],
  blank: [261.63, 0, 0, 0, 392.0, 0, 0, 0, 349.23, 0, 0, 0, 293.66, 0, 0, 0],
};

const MUSIC_BASS: Record<ThemeId, number> = {
  abyss: 110.0,
  starfall: 130.81,
  forge: 73.42,
  moon: 98.0,
  blank: 130.81,
};

const MUSIC_TONE: Record<ThemeId, OscillatorType> = {
  abyss: 'triangle',
  starfall: 'sine',
  forge: 'square',
  moon: 'triangle',
  blank: 'sine',
};

const BOSS_TEMPO: readonly number[] = [245, 225, 205];

/**
 * 全部音乐与音效由 WebAudio 实时合成，不依赖外部音频文件；
 * 浏览器在首次用户操作前不会创建或播放声音。
 */
class GameAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private step = 0;
  private active = false;
  private muted = false;
  private theme: ThemeId = 'abyss';
  private boss = false;
  private intensity = 1;
  private unsupported = false;
  private lastSoundAt = new Map<SoundEffect, number>();

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('pointerdown', this.unlock, { capture: true, passive: true });
    window.addEventListener('keydown', this.unlock, { capture: true });
  }

  get isMuted(): boolean {
    return this.muted;
  }

  get isSupported(): boolean {
    return !this.unsupported;
  }

  /** 必须在用户点击或按键的手势栈内调用。 */
  unlock = (): void => {
    if (this.unsupported) return;
    const context = this.ensureContext();
    if (!context) return;
    if (context.state === 'suspended') {
      void context.resume().catch((error: unknown) => {
        console.warn('异象地牢：音频恢复失败', error);
      });
    }
    if (this.active && !this.muted) this.startMusic();
  };

  start(): void {
    this.active = true;
    if (this.muted) return;
    if (!this.context) return;
    this.unlock();
  }

  stop(): void {
    this.active = false;
    this.stopMusic();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.context) {
      const now = this.context.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(muted ? 0 : 0.8, now, 0.02);
    }
    if (muted) {
      this.stopMusic();
    } else if (this.active) {
      this.startMusic();
    }
  }

  /** 地牢主题与 Boss 阶段改变时切换配器、低音与节奏。 */
  setScene(theme: ThemeId, boss: boolean, phase = 1): void {
    const nextIntensity = Math.max(1, Math.min(3, phase));
    const themeChanged = this.theme !== theme;
    if (!themeChanged && this.boss === boss && this.intensity === nextIntensity) return;
    this.theme = theme;
    this.boss = boss;
    this.intensity = nextIntensity;
    if (themeChanged) this.step = 0;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.active && !this.muted) this.startMusic();
  }

  trigger(name: SoundEffect): void {
    if (this.muted || this.unsupported) return;
    const context = this.ensureContext();
    if (!context || context.state !== 'running') return;
    const nowMs = typeof performance === 'undefined' ? Date.now() : performance.now();
    if (nowMs - (this.lastSoundAt.get(name) ?? 0) < 45) return;
    this.lastSoundAt.set(name, nowMs);
    const delay = 0;
    switch (name) {
      case 'dash':
        this.playTone(310, 0.14, 'sawtooth', 0.06, 720, delay);
        break;
      case 'hit':
        this.playTone(230, 0.065, 'square', 0.06, 130, delay);
        break;
      case 'explode':
        this.playTone(150, 0.22, 'sawtooth', 0.055, 55, delay);
        this.playTone(420, 0.11, 'triangle', 0.025, 180, delay);
        break;
      case 'enemyKilled':
        this.playTone(330, 0.14, 'triangle', 0.05, 165, delay);
        break;
      case 'playerHit':
        this.playTone(130, 0.26, 'sawtooth', 0.08, 55, delay);
        break;
      case 'shieldBreak':
        this.playTone(860, 0.12, 'sine', 0.05, 1320, delay);
        this.playTone(1320, 0.1, 'sine', 0.03, 880, delay + 0.07);
        break;
      case 'bossPhase':
        this.playTone(92, 0.55, 'sawtooth', 0.075, 42, delay);
        this.playTone(294, 0.36, 'triangle', 0.035, 587, delay);
        break;
      case 'chest':
        this.chime([523.25, 659.25, 783.99, 1046.5], 0.045, delay);
        break;
      case 'reward':
        this.chime([392, 523.25, 659.25], 0.04, delay);
        break;
      case 'break':
        this.playTone(210, 0.1, 'square', 0.055, 90, delay);
        break;
      case 'heal':
        this.playTone(620, 0.16, 'sine', 0.04, 920, delay);
        break;
      case 'gameover':
        this.playTone(220, 0.8, 'sawtooth', 0.075, 65, delay);
        this.playTone(110, 0.95, 'triangle', 0.04, 40, delay);
        break;
      case 'select':
        this.playTone(660, 0.045, 'triangle', 0.035, 660, delay);
        break;
      case 'ui':
        this.playTone(520, 0.04, 'square', 0.03, 520, delay);
        break;
      case 'warp':
        this.playTone(240, 0.18, 'sine', 0.03, 900, delay);
        break;
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.context) return this.context;
    if (typeof window === 'undefined') return null;
    const legacyWindow = window as Window & { webkitAudioContext?: typeof AudioContext };
    const Ctor = window.AudioContext ?? legacyWindow.webkitAudioContext;
    if (!Ctor) {
      this.unsupported = true;
      return null;
    }
    try {
      const context = new Ctor();
      const master = context.createGain();
      const musicGain = context.createGain();
      const sfxGain = context.createGain();
      master.gain.value = 0.8;
      musicGain.gain.value = 0.7;
      sfxGain.gain.value = 0.95;
      musicGain.connect(master);
      sfxGain.connect(master);
      master.connect(context.destination);
      this.context = context;
      this.master = master;
      this.musicGain = musicGain;
      this.sfxGain = sfxGain;
      return context;
    } catch (error: unknown) {
      this.unsupported = true;
      console.warn('异象地牢：音频初始化失败，游戏将继续静音运行', error);
      return null;
    }
  }

  private startMusic(): void {
    if (this.musicTimer !== null || !this.active || this.muted) return;
    const interval = this.boss ? (BOSS_TEMPO[this.intensity - 1] ?? 225) : 250;
    this.musicTimer = window.setInterval(() => this.tickMusic(), interval);
  }

  private stopMusic(): void {
    if (this.musicTimer === null) return;
    window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  private tickMusic(): void {
    const context = this.context;
    if (!context || context.state !== 'running' || this.muted) return;
    const motif = MUSIC_MOTIF[this.theme];
    const note = motif[this.step % motif.length] ?? 0;
    if (note > 0) {
      this.playTone(note, 0.24, MUSIC_TONE[this.theme], 0.03, undefined, 0, this.musicGain);
    }
    if (this.step % 8 === 0) {
      this.playTone(MUSIC_BASS[this.theme], 0.5, 'sine', 0.035, undefined, 0, this.musicGain);
    }
    if (this.boss) {
      if (this.step % 4 === 0) {
        this.playTone(90, 0.14, 'sine', 0.045, 44, 0, this.musicGain);
      }
      if (this.intensity >= 2 && this.step % 2 === 0) {
        this.playTone(185, 0.04, 'square', 0.012, undefined, 0, this.musicGain);
      }
    }
    this.step += 1;
  }

  private chime(notes: readonly number[], volume: number, delay = 0): void {
    notes.forEach((note, index) => {
      this.playTone(note, 0.2, 'triangle', volume, note, delay + index * 0.075);
    });
  }

  private playTone(
    frequency: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    endFrequency?: number,
    delay = 0,
    destination?: GainNode | null,
  ): void {
    const context = this.context;
    const target = destination ?? this.sfxGain ?? this.musicGain;
    if (!context || !target) return;
    const startAt = context.currentTime + delay;
    const endAt = startAt + duration;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(20, frequency), startAt);
    if (endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), endAt);
    }
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, endAt);
    oscillator.connect(gain);
    gain.connect(target);
    oscillator.start(startAt);
    oscillator.stop(endAt + 0.03);
  }
}

export const gameAudio = new GameAudio();
