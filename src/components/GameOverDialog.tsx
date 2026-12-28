import type { RunStats } from '../game/core/adventure';

interface GameOverDialogProps {
  stats: RunStats;
  onRetry: () => void;
  onExit: () => void;
}

export function GameOverDialog({ stats, onRetry, onExit }: GameOverDialogProps) {
  return (
    <div className="gameover-layer">
      <section
        className="gameover-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gameover-title"
      >
        <p className="gameover-kicker">RUN TERMINATED</p>
        <h2 id="gameover-title">冒险终止</h2>
        <p className="gameover-copy">深渊记住了你的回响。</p>

        <dl className="gameover-stats">
          <div>
            <dt>抵达房间</dt>
            <dd>{stats.room}</dd>
          </div>
          <div>
            <dt>通过房间</dt>
            <dd>{stats.cleared}</dd>
          </div>
          <div>
            <dt>击杀</dt>
            <dd>{stats.kills}</dd>
          </div>
          <div>
            <dt>异象种类</dt>
            <dd>{stats.anomalyCount}</dd>
          </div>
          <div>
            <dt>诅咒</dt>
            <dd>{stats.curseCount}</dd>
          </div>
          <div>
            <dt>特殊机制</dt>
            <dd>{stats.specialName ?? '无'}</dd>
          </div>
        </dl>

        <div className="gameover-actions">
          <button type="button" className="gameover-retry" onClick={onRetry}>
            再次挑战
          </button>
          <button type="button" className="gameover-exit" onClick={onExit}>
            回到封面
          </button>
        </div>
      </section>
    </div>
  );
}
