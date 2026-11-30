import { expect, test } from '@playwright/test';

import {
  chooseFilter,
  createTaskFromForm,
  loadTaskManagementSeed,
  seedScenarioTasks,
  taskCard,
} from '../../support/taskManagementSeed';

test('Use task creation, the saved list, and filters on desktop and mobile', {
  tag: ['@FEAT-001', '@FAC-010'],
}, async ({ page }) => {
  const { viewports, createExamples } = loadTaskManagementSeed();
  await seedScenarioTasks(page, 'FAC-010');

  for (const { name, width, height } of viewports) {
    await test.step(`Create, view, and filter a task at the ${name} viewport`, async () => {
      await page.setViewportSize({ width, height });
      await expect(page.getByRole('heading', { name: 'Add a task' })).toBeVisible();

      const task = { ...createExamples.noDueDateTask, title: `${name} viewport task` };
      await createTaskFromForm(page, task);
      await expect(page.getByRole('list', { name: 'Saved tasks' })).toBeVisible();
      await expect(page.getByRole('group', { name: 'Filter saved tasks' })).toBeVisible();

      await chooseFilter(page, 'Active');
      await expect(taskCard(page, task.title)).toBeVisible();
      await chooseFilter(page, 'Completed');
      await expect(taskCard(page, task.title)).toHaveCount(0);
      await chooseFilter(page, 'All');
      await expect(taskCard(page, task.title)).toBeVisible();

      const hasHorizontalOverflow = await page.evaluate(() => {
        const scrollingElement = document.scrollingElement ?? document.documentElement;

        return scrollingElement.scrollWidth > scrollingElement.clientWidth;
      });

      expect(hasHorizontalOverflow).toBe(false);
    });
  }
});
