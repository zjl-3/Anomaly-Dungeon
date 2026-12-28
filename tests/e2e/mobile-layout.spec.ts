import { expect, test, type Page } from '@playwright/test';

async function enterDungeon(page: Page) {
  await page.goto('./?seed=501');
  await page.getByRole('button', { name: /开始游戏/ }).click();
  await page.waitForFunction(
    () =>
      (
        window as Window & {
          __ANOMALY_DEBUG__?: { session: { phase: string } };
        }
      ).__ANOMALY_DEBUG__?.session.phase === 'playing',
    null,
    { timeout: 15_000 },
  );
}

test.describe('手机横屏布局', () => {
  test.use({ viewport: { width: 915, height: 412 } });

  test('战斗画布按长边比例铺满，旋转提示隐藏且声音按钮可用', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await enterDungeon(page);

    const canvas = page.locator('.game-screen__stage canvas');
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    expect(Math.abs((box?.width ?? 0) - 915)).toBeLessThan(2);
    expect(Math.abs((box?.height ?? 0) - 412)).toBeLessThan(2);
    const size = await canvas.evaluate((element) => {
      const canvasElement = element as HTMLCanvasElement;
      return { width: canvasElement.width, height: canvasElement.height };
    });
    expect(size.height).toBe(540);
    expect(size.width).toBeGreaterThan(960);

    await expect(page.locator('.rotate-hint')).toBeHidden();
    const soundToggle = page.getByRole('button', { name: '关闭声音' });
    await expect(soundToggle).toBeVisible();
    await soundToggle.click();
    await expect(page.getByRole('button', { name: '开启声音' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
    expect(errors).toEqual([]);
  });
});

test.describe('手机竖屏布局', () => {
  test.use({ viewport: { width: 412, height: 915 } });

  test('竖屏只显示横屏旋转提示', async ({ page }) => {
    await enterDungeon(page);
    const hint = page.locator('.rotate-hint');
    await expect(hint).toBeVisible();
    await expect(hint).toContainText('请将手机横过来');
    await expect(page.locator('.sound-toggle')).toHaveCount(1);
  });
});
