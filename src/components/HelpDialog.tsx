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
      '手机建议横屏游玩，画面会按屏幕比例自动铺满；右上角可开关声音。',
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
      '开启后通常从三个异象中选一个：先点选，可取消，再按确定。',
      '「贪婪」诅咒下改为二选一；连续拿不到输出牌时，下一次必出输出牌。',
      '每 5 间迎来 Boss；击败后出现特殊机制宝箱，可升级或替换当前机制。',
    ],
  },
  {
    key: 'build',
    label: '构筑',
    title: '叠规则，不是叠数字',
    accent: 'violet',
    lines: [
      '22 种异象分为 17 张普通牌与 5 张危险牌，最多三张同名叠到 Lv3。',
      '11 条联动会在特定组合出现时自动改写冲刺、爆炸与生存规则。',
      '10 种诅咒会改变代价或限制；全局机制会主动带来诅咒，也带来更高倍率。',
    ],
  },
  {
    key: 'boss',
    label: 'Boss',
    title: '五个王座，三重形态',
    accent: 'pink',
    lines: [
      '五座王座：深渊熔窟、星蚀空域、锻炉回廊、沉月寒庭与空白王座。',
      '五名 Boss 各有独立领域机制、三阶段像素外观与弹幕，不能一击跳过阶段。',
      '五类特殊机制：蓄能、守护、肉盾、友军、全局；每次通关可升级或替换。',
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
            阶段 3 完整内容：5 主题 · 22 异象 · 11 联动 · 10 诅咒 · 5 Boss
          </p>
          <button type="button" className="help-panel__confirm" onClick={onClose}>
            记住了
          </button>
        </footer>
      </section>
    </div>
  );
}
