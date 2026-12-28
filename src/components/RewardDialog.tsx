import { useEffect, useState, type CSSProperties } from 'react';
import type { AnomalyChoiceView, ChoiceView, SpecialChoiceView } from '../game/core/adventure';
import { gameAudio } from '../game/audio';

interface RewardDialogProps {
  kind: 'anomaly' | 'special';
  choices: ChoiceView[];
  specialName: string | null;
  specialLevel: number;
  onConfirm: (id: string) => void;
}

export function RewardDialog({
  kind,
  choices,
  specialName,
  specialLevel,
  onConfirm,
}: RewardDialogProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = choices.find((choice) => choice.id === selectedId) ?? null;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        gameAudio.trigger('ui');
        setSelectedId(null);
        return;
      }
      if (event.key >= '1' && event.key <= String(Math.min(3, choices.length))) {
        const choice = choices[Number(event.key) - 1];
        if (choice) {
          gameAudio.trigger('select');
          setSelectedId((current) => (current === choice.id ? null : choice.id));
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [choices]);

  function toggleChoice(id: string) {
    gameAudio.trigger('select');
    setSelectedId((current) => (current === id ? null : id));
  }

  let confirmText = '确认异象';
  if (kind === 'special') {
    if (selected?.intent === 'upgrade') confirmText = '升级并继续';
    else if (selected?.intent === 'replace') confirmText = '替换并继续';
    else confirmText = '收下并继续';
  }

  const isAnomaly = kind === 'anomaly';
  const title = isAnomaly ? '异象宝箱' : '特殊机制宝箱';
  const kicker = isAnomaly ? 'ANOMALY CHEST' : 'SPECIAL CACHE';
  const choiceLabel = choices.length === 2 ? '二选一' : '三选一';
  const subtitle = isAnomaly
    ? `${choices.length} 件异象择一，选中后仍可取消。`
    : `${choices.length} 件特殊机制择一，可以升级，也可以换掉当前机制。`;

  return (
    <div className="reward-layer">
      <section
        className={`reward-panel${isAnomaly ? ' reward-panel--anomaly' : ' reward-panel--special'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reward-dialog-title"
        data-testid="reward-dialog"
      >
        <header className="reward-header">
          <div>
            <p className="reward-kicker">
              {kicker} / {choiceLabel}
            </p>
            <h2 id="reward-dialog-title">{title}</h2>
            <p className="reward-subtitle">{subtitle}</p>
          </div>
          <div className="reward-seal" aria-hidden>
            {isAnomaly ? '异' : '机'}
          </div>
        </header>

        {!isAnomaly ? (
          <div className="special-current">
            <span>当前机制</span>
            <strong>{specialName ? `${specialName} Lv${specialLevel}` : '尚未持有'}</strong>
            <span>{specialName ? '选择其他机制会替换它' : '第一次选择会直接装备'}</span>
          </div>
        ) : null}

        <div
          className={`reward-grid${choices.length === 2 ? ' reward-grid--two' : ''}`}
          role="group"
          aria-label={`选择一件${isAnomaly ? '异象' : '特殊机制'}`}
        >
          {choices.map((choice, index) => {
            const anomalyChoice = choice as AnomalyChoiceView;
            const specialChoice = choice as SpecialChoiceView;
            const selectedNow = selectedId === choice.id;
            const levelText =
              choice.levelBefore > 0
                ? `Lv${choice.levelBefore} → Lv${choice.levelAfter}`
                : `Lv${choice.levelAfter}`;
            let intentLabel = '新异象';
            if (!isAnomaly) {
              intentLabel =
                choice.intent === 'upgrade'
                  ? '升级'
                  : choice.intent === 'replace'
                    ? '替换'
                    : '新机制';
            } else if (choice.intent === 'upgrade') {
              intentLabel = '升级';
            }

            return (
              <button
                key={choice.id}
                type="button"
                className={`reward-card${selectedNow ? ' is-selected' : ''}`}
                style={{ '--accent': choice.color } as CSSProperties}
                aria-pressed={selectedNow}
                onClick={() => toggleChoice(choice.id)}
                data-testid={`reward-choice-${choice.id}`}
              >
                <span className="reward-card__index" aria-hidden>
                  0{index + 1}
                </span>
                {isAnomaly && anomalyChoice.danger ? (
                  <span className="reward-card__danger">危险牌</span>
                ) : null}
                <span className="reward-card__check" aria-hidden>
                  ✓
                </span>
                <span className="reward-card__icon" aria-hidden>
                  {choice.glyph}
                </span>
                <span className="reward-card__intent">
                  {intentLabel}
                  <b>{levelText}</b>
                </span>
                <strong className="reward-card__name">{choice.name}</strong>
                <span className="reward-card__flavor">{choice.flavor}</span>
                <span className="reward-card__description">{choice.description}</span>
                {!isAnomaly && specialChoice.replacedName ? (
                  <span className="reward-card__replace">
                    将替换「{specialChoice.replacedName}」
                  </span>
                ) : null}
                {isAnomaly && anomalyChoice.synergyHint ? (
                  <span className="reward-card__synergy">✦ {anomalyChoice.synergyHint}</span>
                ) : null}
              </button>
            );
          })}
        </div>

        <footer className="reward-footer">
          <p className="reward-selection" aria-live="polite">
            {selected ? `已选择「${selected.name}」` : '选中一张牌，确认后生效'}
          </p>
          <div className="reward-footer__actions">
            {selected ? (
              <button type="button" className="reward-clear" onClick={() => setSelectedId(null)}>
                取消选择
              </button>
            ) : null}
            <button
              type="button"
              className="reward-confirm"
              disabled={!selected}
              onClick={() => selected && onConfirm(selected.id)}
            >
              {confirmText}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
