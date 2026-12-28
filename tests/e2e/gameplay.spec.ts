import { expect, test, type Page } from '@playwright/test';

async function startRun(page: Page, seed = 101) {
  await page.goto(`./?seed=${seed}`);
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

test('清房 → 异象宝箱 → 三选一可取消 → 确定 → 进度条 → 下一间', async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await startRun(page, 101);

  const canvas = page.locator('.game-screen__stage canvas');
  await expect(canvas).toBeVisible();

  const initial = await page.evaluate(() => {
    const s = (
      window as Window & {
        __ANOMALY_DEBUG__: {
          session: {
            phase: string;
            run: { hp: number; room: number };
            battle: { room: number; enemies: Array<{ kind: string }> };
          };
        };
      }
    ).__ANOMALY_DEBUG__.session;
    return {
      phase: s.phase,
      hp: s.run.hp,
      room: s.battle.room,
      kinds: s.battle.enemies.map((enemy) => enemy.kind),
    };
  });
  expect(initial.phase).toBe('playing');
  expect(initial.room).toBe(1);
  expect(initial.hp).toBe(5);
  expect(initial.kinds.every((kind) => kind === 'patrol')).toBe(true);

  if (!isMobile) {
    const beforeX = await page.evaluate(
      () =>
        (
          window as Window & {
            __ANOMALY_DEBUG__: { session: { battle: { player: { x: number } } } };
          }
        ).__ANOMALY_DEBUG__.session.battle.player.x,
    );
    await page.keyboard.down('d');
    await page.waitForTimeout(250);
    await page.keyboard.up('d');
    const afterX = await page.evaluate(
      () =>
        (
          window as Window & {
            __ANOMALY_DEBUG__: { session: { battle: { player: { x: number } } } };
          }
        ).__ANOMALY_DEBUG__.session.battle.player.x,
    );
    expect(afterX).toBeGreaterThan(beforeX + 20);

    await page.evaluate(() => {
      const battle = window.__ANOMALY_DEBUG__!.session.battle!;
      const player = battle.player;
      const target = battle.enemies[0];
      target.x = player.x + 65;
      target.y = player.y;
      target.hp = 3;
      target.maxHp = 3;
    });
    await page.keyboard.down('Space');
    await page.waitForTimeout(90);
    await page.keyboard.up('Space');
    await page.waitForTimeout(260);
    const targetHp = await page.evaluate(
      () => window.__ANOMALY_DEBUG__!.session.battle!.enemies[0].hp,
    );
    expect(targetHp).toBeLessThan(3);
  }

  await page.evaluate(() => {
    (
      window as Window & { __ANOMALY_DEBUG__: { defeatAll: () => boolean } }
    ).__ANOMALY_DEBUG__.defeatAll();
  });
  await page.waitForFunction(
    () =>
      (
        window as Window & {
          __ANOMALY_DEBUG__?: { session: { phase: string } };
        }
      ).__ANOMALY_DEBUG__?.session.phase === 'chest',
    null,
    { timeout: 5000 },
  );

  await canvas.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const confirm = dialog.getByRole('button', { name: '确认异象' });
  await expect(confirm).toBeDisabled();

  const firstCard = dialog.locator('button.reward-card').first();
  await firstCard.click();
  await expect(firstCard).toHaveAttribute('aria-pressed', 'true');
  await expect(confirm).toBeEnabled();
  await firstCard.click();
  await expect(confirm).toBeDisabled();
  await firstCard.click();
  await page.evaluate(() => {
    const probe = { seen: false };
    (window as unknown as { __transitionProbe: typeof probe }).__transitionProbe = probe;
    const observer = new MutationObserver(() => {
      if (document.querySelector('.transition-layer [role="progressbar"]')) {
        probe.seen = true;
      }
    });
    observer.observe(document.body, { subtree: true, childList: true });
  });
  await confirm.click();

  await page.waitForFunction(
    () => {
      const s = (
        window as Window & {
          __ANOMALY_DEBUG__?: { session: { phase: string; run: { room: number } } };
        }
      ).__ANOMALY_DEBUG__?.session;
      return s?.phase === 'playing' && s.run.room === 2;
    },
    null,
    { timeout: 5000 },
  );
  const sawDashProgress = await page.evaluate(
    () => (window as unknown as { __transitionProbe: { seen: boolean } }).__transitionProbe.seen,
  );
  expect(sawDashProgress).toBe(true);

  const after = await page.evaluate(() => {
    const s = (
      window as Window & {
        __ANOMALY_DEBUG__: {
          session: {
            run: { room: number; cleared: number; anomalies: Record<string, number> };
            battle: { enemies: Array<{ maxHp: number; kind: string }> };
          };
        };
      }
    ).__ANOMALY_DEBUG__.session;
    return {
      room: s.run.room,
      cleared: s.run.cleared,
      anomalyIds: Object.keys(s.run.anomalies),
      hasShooter: s.battle.enemies.some((enemy) => enemy.kind === 'shooter'),
      firstPatrolHp: s.battle.enemies.find((enemy) => enemy.kind === 'patrol')?.maxHp,
    };
  });
  expect(after.room).toBe(2);
  expect(after.cleared).toBe(1);
  expect(after.anomalyIds.length).toBe(1);
  expect(after.hasShooter).toBe(true);
  expect(after.firstPatrolHp).toBeGreaterThan(3);
  expect(errors).toEqual([]);
});

test('首 Boss 三段锁血、三阶段外观切换与特殊机制宝箱', async ({ page }) => {
  test.setTimeout(60_000);
  await startRun(page, 202);

  await page.evaluate(() => {
    const s = (
      window as Window & {
        __ANOMALY_DEBUG__: {
          session: { phase: string; pendingRoom: number; enterNextRoom: () => boolean };
        };
      }
    ).__ANOMALY_DEBUG__.session;
    s.pendingRoom = 5;
    s.phase = 'transition';
    s.enterNextRoom();
  });
  await page.waitForFunction(
    () => {
      const s = (
        window as Window & {
          __ANOMALY_DEBUG__?: {
            session: { battle: { room: number; enemies: Array<{ kind: string }> } | null };
          };
        }
      ).__ANOMALY_DEBUG__?.session;
      return s?.battle?.room === 5 && s.battle.enemies.some((enemy) => enemy.kind === 'boss');
    },
    null,
    { timeout: 5000 },
  );
  await page.waitForTimeout(500);

  const phases = await page.evaluate(() => {
    const s = (
      window as unknown as {
        __ANOMALY_DEBUG__: {
          session: {
            battle: {
              enemies: Array<{
                kind: string;
                phase?: number;
                hp: number;
                dead: boolean;
                maxHp: number;
              }>;
              damageEnemy: (
                enemy: { kind: string; hp: number },
                damage: number,
                source: string,
              ) => void;
            };
          };
        };
      }
    ).__ANOMALY_DEBUG__.session;
    const battle = s.battle;
    const boss = battle.enemies.find((enemy) => enemy.kind === 'boss')!;
    const result: Array<{ phase: number; hp: number; dead: boolean; maxHp: number }> = [];
    for (let hit = 0; hit < 3; hit += 1) {
      battle.damageEnemy(boss, 99999, 'debug');
      result.push({ phase: boss.phase ?? 0, hp: boss.hp, dead: boss.dead, maxHp: boss.maxHp });
    }
    return result;
  });
  expect(phases.map((entry) => entry.phase)).toEqual([2, 3, 3]);
  expect(phases.map((entry) => entry.hp)).toEqual([16, 8, 0]);
  expect(phases.map((entry) => entry.dead)).toEqual([false, false, true]);
  expect(phases[0].maxHp).toBe(24);

  await page.waitForFunction(
    () =>
      (
        window as Window & {
          __ANOMALY_DEBUG__?: { session: { phase: string } };
        }
      ).__ANOMALY_DEBUG__?.session.phase === 'chest',
    null,
    { timeout: 5000 },
  );
  const chestKind = await page.evaluate(
    () =>
      (
        window as Window & {
          __ANOMALY_DEBUG__: { session: { battle: { chest: { kind: string } } } };
        }
      ).__ANOMALY_DEBUG__.session.battle.chest.kind,
  );
  expect(chestKind).toBe('special');

  await page.locator('.game-screen__stage canvas').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: '特殊机制宝箱' })).toBeVisible();
  await expect(dialog.getByText('蓄能', { exact: true })).toBeVisible();
  await expect(dialog.getByText('守护', { exact: true })).toBeVisible();
  await expect(dialog.getByText('肉盾', { exact: true })).toBeVisible();

  await dialog.getByTestId('reward-choice-guard').click();
  await dialog.getByRole('button', { name: '收下并继续' }).click();
  await expect
    .poll(async () =>
      page.evaluate(
        () =>
          (
            window as Window & {
              __ANOMALY_DEBUG__: {
                session: { phase: string; run: { special: { id: string; level: number } | null } };
              };
            }
          ).__ANOMALY_DEBUG__.session.run.special,
      ),
    )
    .toEqual({ id: 'guard', level: 1 });
});

test.describe('移动端', () => {
  test.skip(({ isMobile }) => !isMobile, '触屏输入只在移动项目运行');

  test('右半屏点击可触发冲刺', async ({ page }) => {
    test.setTimeout(60_000);
    await startRun(page, 404);
    const box = await page.locator('.game-screen__stage canvas').boundingBox();
    if (!box) throw new Error('找不到游戏画布');

    const before = await page.evaluate(
      () =>
        (
          window as Window & {
            __ANOMALY_DEBUG__: { session: { battle: { player: { dashCharges: number } } } };
          }
        ).__ANOMALY_DEBUG__.session.battle.player.dashCharges,
    );
    expect(before).toBe(1);

    await page.touchscreen.tap(box.x + box.width * 0.76, box.y + box.height * 0.5);
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              (
                window as Window & {
                  __ANOMALY_DEBUG__: {
                    session: { battle: { player: { dashCharges: number } } };
                  };
                }
              ).__ANOMALY_DEBUG__.session.battle.player.dashCharges,
          ),
        { timeout: 1500 },
      )
      .toBe(0);
  });
});
