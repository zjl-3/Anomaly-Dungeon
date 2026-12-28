import { CoverBackdrop } from './CoverBackdrop';
import { TitleArtwork } from './TitleArtwork';

interface CoverScreenProps {
  onOpenHelp: () => void;
  onStart: () => void;
}

export function CoverScreen({ onOpenHelp, onStart }: CoverScreenProps) {
  return (
    <div className="title-screen">
      <TitleArtwork />
      <CoverBackdrop />
      <div className="title-screen__vignette" aria-hidden />

      <header className="title-lockup">
        <div className="title-sigil" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </div>

        <h1 id="cover-title" className="title" aria-label="异象地牢">
          <span>异象</span>
          <span>地牢</span>
        </h1>
        <p className="title-en" aria-hidden>
          ANOMALY DUNGEON
        </p>

        <p className="title-tagline">
          冲刺即攻击
          <i aria-hidden>·</i>
          异象即规则
        </p>
      </header>

      <button
        type="button"
        className="help-trigger"
        onClick={onOpenHelp}
        aria-label="打开游戏说明"
        title="游戏说明"
      >
        <span aria-hidden>?</span>
      </button>

      <div className="title-actions">
        <button type="button" className="primary-button" onClick={onStart}>
          <span>开始游戏</span>
          <i aria-hidden>▸</i>
        </button>
      </div>

      <span className="title-screen__build" aria-hidden>
        V0.2.0
      </span>
    </div>
  );
}
