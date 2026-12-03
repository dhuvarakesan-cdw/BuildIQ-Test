import { expect, test } from '@playwright/test';
import { scenarioSeed } from '../../support/foundation-seed';

test('Static React application loads on the root route', { tag: ['@FEAT-000', '@FAC-001'] }, async ({ page }) => {
  const seed = scenarioSeed('FAC-001');
  const context = await test.step('Hello seed record REC-FEAT-000-STATIC-APP-LOAD', async () => {
    return seed.record<{ routeId: string }>('REC-FEAT-000-STATIC-APP-LOAD', 'scenario-context');
  });

  await test.step('When the user opens route ROUTE-001', async () => {
    const route = seed.record<{ path: string }>(context.routeId, 'route');
    const response = await page.goto(route.path);
    expect(response?.ok()).toBe(true);
  });

  await test.step('Then the static React application shell is displayed', async () => {
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Daily Tasks' })).toBeVisible();
    await expect(page.getByRole('main')).toBeVisible();
  });

  await test.step('And the shell presents the local personal task management experience', async () => {
    await expect(page.getByText('Local single-user task management')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Task list' })).toBeVisible();
    await expect(page.getByRole('main').getByRole('heading', { name: "Review today's work" })).toBeVisible();
  });
});
