import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RewardDialog } from '../src/components/RewardDialog';
import type { AnomalyChoiceView, SpecialChoiceView } from '../src/game/core/adventure';

const anomalyChoices: AnomalyChoiceView[] = [
  {
    id: 'echo',
    name: '回声',
    glyph: '回',
    color: '#60e6ff',
    description: '冲刺结束后再冲一次',
    flavor: '余势未尽。',
    intent: 'new',
    levelBefore: 0,
    levelAfter: 1,
    synergyHint: null,
    danger: false,
  },
  {
    id: 'burst',
    name: '爆冲',
    glyph: '爆',
    color: '#ff9b59',
    description: '终点产生爆炸',
    flavor: '爆炸开始。',
    intent: 'new',
    levelBefore: 0,
    levelAfter: 1,
    synergyHint: null,
    danger: false,
  },
  {
    id: 'double',
    name: '双冲',
    glyph: '冲',
    color: '#72f1c8',
    description: '冲刺充能 +1',
    flavor: '多一次机会。',
    intent: 'upgrade',
    levelBefore: 1,
    levelAfter: 2,
    synergyHint: null,
    danger: false,
  },
];

const specialChoices: SpecialChoiceView[] = [
  {
    id: 'charge',
    name: '蓄能',
    glyph: '蓄',
    color: '#ffd166',
    description: '每损失 1 点生命伤害 +18%',
    flavor: '失去的每一滴血，都磨亮了刃。',
    intent: 'upgrade',
    levelBefore: 1,
    levelAfter: 2,
    replacedName: null,
  },
  {
    id: 'guard',
    name: '守护',
    glyph: '守',
    color: '#6edbf7',
    description: '单次伤害上限 8',
    flavor: '以盾止伤。',
    intent: 'replace',
    levelBefore: 0,
    levelAfter: 1,
    replacedName: '蓄能',
  },
  {
    id: 'tank',
    name: '肉盾',
    glyph: '盾',
    color: '#b8e68f',
    description: '击杀提高生命上限',
    flavor: '伤口会结痂。',
    intent: 'replace',
    levelBefore: 0,
    levelAfter: 1,
    replacedName: '蓄能',
  },
];

describe('异象宝箱 · 三选一交互', () => {
  it('未选中时确认禁用；选中可取消，改选后确认对应异象', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <RewardDialog
        kind="anomaly"
        choices={anomalyChoices}
        specialName={null}
        specialLevel={0}
        onConfirm={onConfirm}
      />,
    );

    const confirm = screen.getByRole('button', { name: '确认异象' });
    const echo = screen.getByTestId('reward-choice-echo');
    const burst = screen.getByTestId('reward-choice-burst');

    expect(confirm).toBeDisabled();
    await user.click(echo);
    expect(echo).toHaveAttribute('aria-pressed', 'true');
    expect(confirm).toBeEnabled();

    await user.click(echo);
    expect(echo).toHaveAttribute('aria-pressed', 'false');
    expect(confirm).toBeDisabled();

    await user.click(echo);
    await user.click(burst);
    expect(echo).toHaveAttribute('aria-pressed', 'false');
    expect(burst).toHaveAttribute('aria-pressed', 'true');
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith('burst');

    await user.click(screen.getByRole('button', { name: '取消选择' }));
    expect(burst).toHaveAttribute('aria-pressed', 'false');
    expect(confirm).toBeDisabled();
  });
});

describe('特殊机制宝箱 · 升级或替换', () => {
  it('升级和替换使用不同确认文案，并展示将替换的机制', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <RewardDialog
        kind="special"
        choices={specialChoices}
        specialName="蓄能"
        specialLevel={1}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText('当前机制')).toBeInTheDocument();
    expect(screen.getByText('蓄能 Lv1')).toBeInTheDocument();
    expect(screen.getByTestId('reward-choice-guard')).toHaveTextContent('将替换「蓄能」');

    await user.click(screen.getByTestId('reward-choice-charge'));
    expect(screen.getByRole('button', { name: '升级并继续' })).toBeEnabled();

    await user.click(screen.getByTestId('reward-choice-guard'));
    expect(screen.getByRole('button', { name: '替换并继续' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: '替换并继续' }));
    expect(onConfirm).toHaveBeenCalledWith('guard');
  });
});
