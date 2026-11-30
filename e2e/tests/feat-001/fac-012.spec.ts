import { expect, test } from '@playwright/test';

import { chooseFilter, seedScenarioTasks, taskCard } from '../../support/taskManagementSeed';

test('New tasks appear under All and the filter for their initial status', {
  tag: ['@FEAT-001', '@FAC-012'],
}, async ({ page }) => {
  const tasks = await test.step('Create tasks with both initial statuses through the form', async () => (
    seedScenarioTasks(page, 'FAC-012')
  ));
  expect(tasks.some((task) => !task.completed)).toBe(true);
  expect(tasks.some((task) => task.completed)).toBe(true);

  for (const filter of ['All', 'Active', 'Completed'] as const) {
    await test.step(`Verify membership in the ${filter} filter`, async () => {
      await chooseFilter(page, filter);

      for (const task of tasks) {
        const card = taskCard(page, task.title);
        const status = task.completed ? 'Completed' : 'Active';

        if (filter === 'All' || filter === status) {
          await expect(card).toBeVisible();
        } else {
          await expect(card).toHaveCount(0);
        }
      }
    });
  }
});
