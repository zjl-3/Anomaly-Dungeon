import { useState } from 'react';
import { DashPreview } from './DashPreview';

interface CoverScreenProps {
  onOpenHelp: () => void;
}

const KEYWORDS = ['冲刺即攻击', '异象即规则', '多阶段 Boss'];

export function CoverScreen({ onOpenHelp }: CoverScreenProps) {
  const [entranceNotice, setEntranceNotice] = useState(false);

  return (
    <>
      <header className="topbar">
        <div className="brand" aria-label="异象地牢 Anomaly Dungeon">
          <span className="brand__sigil" aria-hidden>
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="brand__name">ANOMALY DUNGEON</span>
          <span className="brand__build">BUILD 0.1</span>
        </div>

        <button
          type="button"
          className="help-trigger"
          onClick={onOpenHelp}
          aria-label="打开游戏说明"
          title="游戏说明"
        >
          <span aria-hidden>?</span>
        </button>
      </header>

      <main className="cover-layout">
        <section className="hero-copy" aria-labelledby="cover-title">
          <p className="eyebrow">
            <span>PIXEL ROGUELITE</span>
            <i aria-hidden>◆</i>
            <span>FOUNDATION BUILD</span>
          </p>

          <h1 id="cover-title" className="title" aria-label="异象地牢">
            <span>异象</span>
            <span>地牢</span>
          </h1>
          <p className="title-roman" aria-hidden>
            ANOMALY DUNGEON
          </p>

          <p className="tagline">
            冲刺，是唯一的攻击。
            <br />
            <strong>异象，是每一局的规则。</strong>
          </p>

          <p className="lead">
            在一间又一间异象侵蚀的地牢里，选择你的规则，拼出连锁，穿过 Boss 的三重形态。
          </p>

          <ul className="keyword-row" aria-label="玩法关键词">
            {KEYWORDS.map((keyword) => (
              <li key={keyword}>{keyword}</li>
            ))}
          </ul>

          <div className="actions">
            <button
              type="button"
              className="primary-button"
              onClick={() => setEntranceNotice(true)}
              aria-describedby="entrance-note"
            >
              <span>进入地牢</span>
              <small>STAGE 02</small>
            </button>
            <button type="button" className="text-button" onClick={onOpenHelp}>
              <span>先看玩法</span>
              <i aria-hidden>↗</i>
            </button>
          </div>

          <p
            id="entrance-note"
            className={`entrance-note${entranceNotice ? ' is-visible' : ''}`}
            role="status"
          >
            {entranceNotice
              ? '战斗入口将在阶段 2 接入。阶段 1 已送达：工程基线、封面与玩法说明。'
              : '当前为阶段 1 工程基线，战斗入口将在阶段 2 接入。'}
          </p>
        </section>

        <DashPreview />
      </main>

      <footer className="footer">
        <span>FOUNDATION BUILD / V0.1.0</span>
        <span className="footer__motto">DASH · ADAPT · SURVIVE</span>
        <span>WEBGL · PIXEL ART</span>
      </footer>
    </>
  );
}
