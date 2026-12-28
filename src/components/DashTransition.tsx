import { useEffect, useState, type CSSProperties } from 'react';

const RUNNER_ROWS = [
  '....hhhh....',
  '...hhhhhh...',
  '...hkhhkh...',
  '...hhhhhh...',
  '....hhhh....',
  '..cccccccc..',
  '.dccccccccd.',
  '.dccccccccd.',
  '..cccccccc..',
  '...aaaaaa...',
  '...cccccc...',
  '...cc..cc...',
  '...cc..cc...',
  '...bb..bb...',
  '..bbb..bbb..',
] as const;

const RUNNER_PALETTE: Record<string, string> = {
  h: '#fff0cf',
  k: '#071722',
  c: '#5ed9f4',
  d: '#b2f8ff',
  a: '#ffbd5c',
  b: '#286b91',
};

function RunnerMark() {
  return (
    <svg className="dash-runner" viewBox="0 0 12 15" aria-hidden shapeRendering="crispEdges">
      {RUNNER_ROWS.flatMap((row, y) =>
        [...row].map((cell, x) =>
          cell === '.' ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={RUNNER_PALETTE[cell]} />
          ),
        ),
      )}
    </svg>
  );
}

interface DashTransitionProps {
  nextRoom: number;
  isBoss: boolean;
  onComplete: () => void;
  duration?: number;
}

export function DashTransition({
  nextRoom,
  isBoss,
  onComplete,
  duration = 1050,
}: DashTransitionProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    let startedAt: number | null = null;
    const tick = (now: number) => {
      if (startedAt === null) startedAt = now;
      const next = Math.min(1, (now - startedAt) / duration);
      setProgress(next);
      if (next < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        onComplete();
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, onComplete]);

  const percent = Math.round(progress * 100);
  const title = isBoss ? 'Boss 房间' : `第 ${nextRoom} 间`;
  const subtitle = isBoss ? '深渊王座 · 王座正在醒来' : '深渊熔窟 · 异象正在回响';
  const style = {
    '--dash-progress': progress.toFixed(4),
  } as CSSProperties;

  return (
    <div className="transition-layer" role="status" aria-live="polite">
      <section className="transition-panel" style={style} aria-label="正在进入下一间房">
        <p className="transition-kicker">DESCENDING INTO THE ABYSS</p>
        <h2>{title}</h2>
        <p className="transition-subtitle">{subtitle}</p>

        <div
          className="dash-progress"
          role="progressbar"
          aria-label={`进入${title}的进度`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div className="dash-progress__fill" />
          <div className="dash-progress__runner">
            <RunnerMark />
          </div>
          <span className="dash-progress__spark dash-progress__spark--one" aria-hidden>
            ✦
          </span>
          <span className="dash-progress__spark dash-progress__spark--two" aria-hidden>
            ·
          </span>
        </div>

        <div className="transition-meta">
          <span>LOADING CHAMBER</span>
          <span className="transition-meta__percent">{percent}%</span>
        </div>
      </section>
    </div>
  );
}
