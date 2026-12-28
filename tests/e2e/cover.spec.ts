import { expect, test } from '@playwright/test';

test('封面、说明弹窗与阶段提示在浏览器中可用', async ({ page }) => {
  await page.goto('./');

  await expect(page).toHaveTitle(/异象地牢/);
  await expect(page.getByRole('heading', { name: '异象地牢' })).toBeVisible();
  await expect(page.getByRole('button', { name: '打开游戏说明' })).toBeVisible();

  await page.getByRole('button', { name: '打开游戏说明' }).click();

  const dialog = page.getByRole('dialog', { name: '勇者手册' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('清关 → 开箱 → 三选一')).toBeVisible();
  await expect(dialog.getByText(/可升级或替换已有机制/)).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: /进入地牢/ }).click();
  await expect(page.getByRole('status')).toContainText('战斗入口将在阶段 2 接入');

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(hasHorizontalOverflow).toBe(false);
});
