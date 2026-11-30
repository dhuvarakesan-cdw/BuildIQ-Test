import { expect, test } from '@playwright/test';

import { seedScenarioTasks, taskCard } from '../../support/taskManagementSeed';

test('Saved active and completed task cards are read-only', {
  tag: ['@FEAT-001', '@FAC-011'],
}, async ({ page }) => {
  const tasks = await seedScenarioTasks(page, 'FAC-011');
  expect(tasks.some((task) => !task.completed)).toBe(true);
  expect(tasks.some((task) => task.completed)).toBe(true);

  for (const task of tasks) {
    await test.step(`Check that the saved card for ${task.title} has no actions`, async () => {
      const card = taskCard(page, task.title);
      await expect(card).toBeVisible();
      await expect(card.getByRole('button', { includeHidden: true })).toHaveCount(0);
      await expect(card.getByRole('link', { includeHidden: true })).toHaveCount(0);
      await expect(card.getByRole('checkbox', { includeHidden: true })).toHaveCount(0);
      await expect(card.getByRole('switch', { includeHidden: true })).toHaveCount(0);
      await expect(card.locator('input, select, textarea, [contenteditable]')).toHaveCount(0);
    });
  }
});
