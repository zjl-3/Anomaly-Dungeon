import { useState } from 'react';
import { CoverBackdrop } from './CoverBackdrop';
import { TitleArtwork } from './TitleArtwork';

interface CoverScreenProps {
  onOpenHelp: () => void;
}

export function CoverScreen({ onOpenHelp }: CoverScreenProps) {
  const [entranceNotice, setEntranceNotice] = useState(false);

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

      <main className="title-actions">
        <button
          type="button"
          className="primary-button"
          onClick={() => setEntranceNotice(true)}
          aria-describedby="entrance-note"
        >
          <span>开始游戏</span>
          <i aria-hidden>▸</i>
        </button>

        <p
          id="entrance-note"
          className={`entrance-toast${entranceNotice ? ' is-visible' : ''}`}
          role="status"
        >
          {entranceNotice ? '地牢入口将在阶段 2 开启' : ''}
        </p>
      </main>

      <span className="title-screen__build" aria-hidden>
        V0.1.0
      </span>
    </div>
  );
}
