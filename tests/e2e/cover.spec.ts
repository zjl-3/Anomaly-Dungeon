import { expect, test } from '@playwright/test';

test('封面、说明弹窗与阶段提示在浏览器中可用', async ({ page }) => {
  await page.goto('./');

  await expect(page).toHaveTitle(/异象地牢/);
  await expect(page.getByRole('heading', { name: '异象地牢' })).toBeVisible();
  await expect(page.getByRole('button', { name: '打开游戏说明' })).toBeVisible();
  await expect(page.getByRole('button', { name: /开始游戏/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /先看玩法/ })).toHaveCount(0);
  await expect(page.locator('main button')).toHaveCount(1);

  await page.getByRole('button', { name: '打开游戏说明' }).click();

  const dialog = page.getByRole('dialog', { name: '勇者手册' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('清关 → 开箱 → 三选一')).toBeVisible();
  await expect(dialog.getByText(/可升级或替换已有机制/)).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: /开始游戏/ }).click();
  await expect(page.getByRole('status')).toContainText('地牢入口将在阶段 2 开启');

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(hasHorizontalOverflow).toBe(false);
});

test('短横屏下标题和入口仍然完整可见', async ({ page }) => {
  await page.setViewportSize({ width: 915, height: 412 });
  await page.goto('./');

  await expect(page.getByRole('heading', { name: '异象地牢' })).toBeInViewport();
  await expect(page.getByRole('button', { name: /开始游戏/ })).toBeInViewport();
  await expect(page.getByRole('button', { name: '打开游戏说明' })).toBeInViewport();

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(hasHorizontalOverflow).toBe(false);
});
