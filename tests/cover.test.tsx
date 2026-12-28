import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App';

vi.mock('../src/game/createCoverGame', () => ({
  createCoverGame: vi.fn(),
}));
vi.mock('../src/game/createDungeonGame', () => ({
  createDungeonGame: vi.fn(() => ({ destroy: vi.fn() })),
}));

describe('阶段 1 封面', () => {
  it('只保留标题、进入按钮和游戏说明图标', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: '异象地牢' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '打开游戏说明' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /开始游戏/ })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: /先看玩法/ })).not.toBeInTheDocument();
    expect(screen.queryByText('PIXEL ROGUELITE')).not.toBeInTheDocument();
  });

  it('说明弹窗包含最新宝箱口径，并可用 Escape 关闭', async () => {
    const user = userEvent.setup();
    render(<App />);

    const trigger = screen.getByRole('button', { name: '打开游戏说明' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: '勇者手册' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByText('清关 → 开箱 → 三选一')).toBeInTheDocument();
    expect(within(dialog).getByText(/开启后通常从三个异象中选一个/)).toBeInTheDocument();
    expect(within(dialog).getByText(/特殊机制宝箱，可升级或替换当前机制/)).toBeInTheDocument();
    expect(within(dialog).getByText(/五类特殊机制/)).toBeInTheDocument();
    expect(within(dialog).getByText(/取消，再按确定/)).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('可通过确认按钮关闭说明，且不会误触发其他按钮', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '打开游戏说明' }));
    const dialog = screen.getByRole('dialog', { name: '勇者手册' });
    await user.click(within(dialog).getByRole('button', { name: '记住了' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '打开游戏说明' })).toHaveFocus();
  });

  it('点击开始游戏后进入带冲刺进度条的过渡画面', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /开始游戏/ }));

    expect(await screen.findByTestId('game-screen')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('第 1 间');
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });
});
