import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App';

vi.mock('../src/game/createCoverGame', () => ({
  createCoverGame: vi.fn(),
}));

describe('阶段 1 封面', () => {
  it('呈现正式封面、玩法入口和游戏说明图标', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: '异象地牢' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '打开游戏说明' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /进入地牢/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /先看玩法/ })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('阶段 1 工程基线');
  });

  it('说明弹窗包含最新宝箱口径，并可用 Escape 关闭', async () => {
    const user = userEvent.setup();
    render(<App />);

    const trigger = screen.getByRole('button', { name: '打开游戏说明' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: '勇者手册' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByText('清关 → 开箱 → 三选一')).toBeInTheDocument();
    expect(within(dialog).getByText(/开启后从三个异象中选一个/)).toBeInTheDocument();
    expect(within(dialog).getByText(/击败后出现特殊机制宝箱/)).toBeInTheDocument();
    expect(within(dialog).getByText(/可升级或替换已有机制/)).toBeInTheDocument();
    expect(within(dialog).getByText(/取消，再按确定/)).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('可通过确认按钮关闭说明，且不会误触发其他按钮', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /先看玩法/ }));
    const dialog = screen.getByRole('dialog', { name: '勇者手册' });
    await user.click(within(dialog).getByRole('button', { name: '记住了' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('当前为阶段 1 工程基线');
  });

  it('阶段 1 的入口按钮明确提示战斗将在阶段 2 接入', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /进入地牢/ }));

    expect(screen.getByRole('status')).toHaveTextContent('阶段 1 已送达');
    expect(screen.getByRole('status')).toHaveTextContent('阶段 2 接入');
  });
});
