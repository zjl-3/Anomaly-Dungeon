import { useEffect, useId, useRef } from 'react';

interface HelpDialogProps {
  onClose: () => void;
}

const HELP_SECTIONS = [
  {
    key: 'move',
    label: '操作',
    title: '只有两个动作',
    accent: 'cyan',
    lines: [
      '键盘：WASD / 方向键移动，空格或鼠标左键冲刺。',
      '触屏：左半屏滑动控制移动，右半屏或冲刺按钮出招。',
      '移动时侧身、停下时面朝屏幕；冲刺途中及结束后 1 秒无敌，撞到敌人就是攻击。',
    ],
  },
  {
    key: 'loop',
    label: '流程',
    title: '清关 → 开箱 → 三选一',
    accent: 'amber',
    lines: [
      '清空房间后，地图上会出现异象宝箱。',
      '开启后从三个异象中选一个：先点选，可取消，再按确定。',
      '每 5 间迎来 Boss；击败后出现特殊机制宝箱。',
    ],
  },
  {
    key: 'build',
    label: '构筑',
    title: '叠规则，不是叠数字',
    accent: 'violet',
    lines: [
      '异象会改写冲刺的方式：回声、折返、穿墙、交换与无界。',
      '特定组合会自动形成联动，让两套规则长出新招式。',
      '敌人强度与你并肩成长，构筑要赢在机制与走位。',
    ],
  },
  {
    key: 'boss',
    label: 'Boss',
    title: '五个王座，三重形态',
    accent: 'pink',
    lines: [
      '完整版五座王座各有独立地牢风貌；阶段 2 先开放「深渊之主」。',
      '每个 Boss 都会随血量切换阶段，外观与招式一起改变。',
      '每次通关都有特殊机制三选一，可升级或替换已有机制。',
    ],
  },
] as const;

export function HelpDialog({ onClose }: HelpDialogProps) {
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !panelRef.current) {
        return;
      }

      const focusable = [
        ...panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        ),
      ];
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [onClose]);

  return (
    <div className="help-layer">
      <button type="button" className="help-scrim" aria-label="关闭游戏说明" onClick={onClose} />
      <section
        ref={panelRef}
        className="help-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="help-panel__header">
          <div>
            <p className="help-panel__eyebrow">FIELD MANUAL / 01</p>
            <h2 id={titleId}>勇者手册</h2>
            <p>在进入地牢之前，先读懂这里的四条规则。</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="help-panel__close"
            onClick={onClose}
            aria-label="关闭游戏说明"
          >
            <span aria-hidden>×</span>
          </button>
        </header>

        <div className="help-grid">
          {HELP_SECTIONS.map((section, index) => (
            <article key={section.key} className={`help-card help-card--${section.accent}`}>
              <div className="help-card__topline">
                <span>
                  {String(index + 1).padStart(2, '0')} / {section.label}
                </span>
                <i aria-hidden />
              </div>
              <h3>{section.title}</h3>
              <ul>
                {section.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <footer className="help-panel__footer">
          <p>
            <span className="help-panel__spark" aria-hidden />
            阶段 2 试玩：深渊熔窟 · 8 种异象 · 3 种特殊机制
          </p>
          <button type="button" className="help-panel__confirm" onClick={onClose}>
            记住了
          </button>
        </footer>
      </section>
    </div>
  );
}
