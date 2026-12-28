import type { CSSProperties } from 'react';
import { PixelHero } from './PixelHero';

const TRAIL_COLORS = [
  '#4b2f8f',
  '#6f4ec4',
  '#8b61e8',
  '#b278ff',
  '#df77e6',
  '#ff6eae',
  '#ff8a76',
  '#ffbd63',
  '#f6ee9a',
  '#7af2cb',
  '#60e4f5',
  '#7cd7ff',
];

const FLOATING_RUNES = ['◇', '✧', '◆', '·'];

export function DashPreview() {
  return (
    <aside className="dash-card" aria-label="冲刺中的像素勇者与异象拖尾预览">
      <div className="dash-card__bar">
        <span>DUNGEON FEED / 01</span>
        <span className="dash-card__ready">
          <i aria-hidden />
          DASH READY
        </span>
      </div>

      <div className="dash-window">
        <div className="dash-window__haze" aria-hidden />
        <div className="dash-window__arch" aria-hidden />
        <div className="dash-window__ring" aria-hidden />
        <div className="dash-window__floor" aria-hidden />

        <div className="dash-window__runes" aria-hidden>
          {FLOATING_RUNES.map((rune, index) => (
            <span key={rune} style={{ '--rune-index': index } as CSSProperties}>
              {rune}
            </span>
          ))}
        </div>

        <div className="dash-window__trail" aria-hidden>
          {TRAIL_COLORS.map((color, index) => {
            const height =
              10 + Math.round(Math.sin((index / (TRAIL_COLORS.length - 1)) * Math.PI) * 42);
            return (
              <i
                key={color}
                style={
                  {
                    backgroundColor: color,
                    height: `${height}px`,
                    '--trail-index': index,
                  } as CSSProperties
                }
              />
            );
          })}
        </div>

        <div className="dash-window__hero">
          <PixelHero />
        </div>

        <span className="dash-window__tag dash-window__tag--one">SHIFT</span>
        <span className="dash-window__tag dash-window__tag--two">→→→</span>
      </div>

      <div className="dash-card__caption">
        <span className="dash-card__index">01</span>
        <p>
          <strong>冲刺即攻击</strong>
          <span>每一次闪身，都是一次出招。</span>
        </p>
        <span className="dash-card__arrows" aria-hidden>
          »»
        </span>
      </div>
    </aside>
  );
}
