import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Adventure } from '../game/core/adventure';
import type { AnomalyId, SpecialId } from '../game/core/content';
import { gameAudio } from '../game/audio';
import { DashTransition } from './DashTransition';
import { GameOverDialog } from './GameOverDialog';
import { RewardDialog } from './RewardDialog';

interface GameScreenProps {
  onExit: () => void;
  onRetry: () => void;
}

interface DebugBridge {
  session: Adventure;
  defeatAll: () => boolean;
}

function readInitialSeed(): number | undefined {
  const raw = new URLSearchParams(window.location.search).get('seed');
  if (raw === null) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value >>> 0 : undefined;
}

export function GameScreen({ onExit, onRetry }: GameScreenProps) {
  const [session] = useState(() => new Adventure(readInitialSeed()));
  const ui = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  const stageRef = useRef<HTMLDivElement>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [muted, setMuted] = useState(gameAudio.isMuted);

  useEffect(() => {
    gameAudio.start();
    return () => gameAudio.stop();
  }, []);

  useEffect(() => {
    let disposed = false;
    let game: { destroy(removeCanvas?: boolean): void } | null = null;

    void import('../game/createDungeonGame')
      .then(({ createDungeonGame }) => {
        if (disposed || !stageRef.current) return;
        game = createDungeonGame(stageRef.current, session);
      })
      .catch((error: unknown) => {
        console.error('地牢画面加载失败', error);
        if (!disposed) setLoadError('地牢画面没有成功载入，请刷新页面重试。');
      });

    return () => {
      disposed = true;
      game?.destroy(true);
    };
  }, [session]);

  useEffect(() => {
    const debugWindow = window as Window & { __ANOMALY_DEBUG__?: DebugBridge };
    const debug: DebugBridge = {
      session,
      defeatAll: () => {
        const battle = session.battle;
        if (!battle) return false;
        for (const enemy of [...battle.enemies]) {
          let guard = 0;
          while (!enemy.dead && guard < 6) {
            battle.damageEnemy(enemy, 1_000_000, 'debug');
            guard += 1;
          }
        }
        return true;
      },
    };
    debugWindow.__ANOMALY_DEBUG__ = debug;
    return () => {
      if (debugWindow.__ANOMALY_DEBUG__ === debug) {
        delete debugWindow.__ANOMALY_DEBUG__;
      }
    };
  }, [session]);

  const finishTransition = useCallback(() => {
    session.enterNextRoom();
  }, [session]);

  const confirmAnomaly = useCallback(
    (id: string) => {
      if (session.chooseAnomaly(id as AnomalyId)) {
        gameAudio.trigger('reward');
      }
    },
    [session],
  );

  const confirmSpecial = useCallback(
    (id: string) => {
      if (session.chooseSpecial(id as SpecialId)) {
        gameAudio.trigger('reward');
      }
    },
    [session],
  );

  const offerKey = ui.choices.map((choice) => choice.id).join('-');

  return (
    <div className="game-screen" data-testid="game-screen">
      <div ref={stageRef} className="game-screen__stage" aria-label="异象地牢战斗画面" />

      <button
        type="button"
        className="sound-toggle"
        aria-label={muted ? '开启声音' : '关闭声音'}
        aria-pressed={muted}
        onClick={() => {
          const next = !muted;
          gameAudio.setMuted(next);
          setMuted(next);
          if (!next) gameAudio.trigger('ui');
        }}
      >
        <span aria-hidden>{muted ? '×' : '♪'}</span>
      </button>

      <div className="rotate-hint" aria-hidden="true">
        <span className="rotate-hint__phone" />
        <strong>请将手机横过来</strong>
        <p>横屏会自动铺满战斗画面</p>
      </div>

      {ui.curses.includes('vignette') ? (
        <div className="game-screen__vignette" aria-hidden />
      ) : null}

      {ui.phase === 'transition' ? (
        <DashTransition
          key={`transition-${ui.room}`}
          nextRoom={ui.room}
          isBoss={ui.isBoss}
          onComplete={finishTransition}
        />
      ) : null}

      {ui.phase === 'anomalyReward' ? (
        <RewardDialog
          key={`anomaly-${ui.room}-${offerKey}`}
          kind="anomaly"
          choices={ui.choices}
          specialName={ui.specialName}
          specialLevel={ui.specialLevel}
          onConfirm={confirmAnomaly}
        />
      ) : null}

      {ui.phase === 'specialReward' ? (
        <RewardDialog
          key={`special-${ui.room}-${offerKey}`}
          kind="special"
          choices={ui.choices}
          specialName={ui.specialName}
          specialLevel={ui.specialLevel}
          onConfirm={confirmSpecial}
        />
      ) : null}

      {ui.phase === 'gameover' && ui.stats ? (
        <GameOverDialog stats={ui.stats} onRetry={onRetry} onExit={onExit} />
      ) : null}

      {loadError ? (
        <div className="game-error" role="alert">
          <p>{loadError}</p>
          <button type="button" onClick={onExit}>
            返回封面
          </button>
        </div>
      ) : null}
    </div>
  );
}
