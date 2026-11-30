import { expect, test } from '@playwright/test';

import {
  fillTaskForm,
  loadTaskManagementSeed,
  seedScenarioTasks,
} from '../../support/taskManagementSeed';

test('Reject empty titles while creating', { tag: ['@FEAT-001', '@FAC-002'] }, async ({ page }) => {
  const { createExamples } = loadTaskManagementSeed();
  const savedTasks = page.getByRole('list', { name: 'Saved tasks' }).getByRole('listitem');

  await seedScenarioTasks(page, 'FAC-002');
  const startingTaskCount = await savedTasks.count();

  await test.step('When a visitor submits a new task without a title', async () => {
    await fillTaskForm(page, createExamples.emptyTitleTask);
    await page.getByRole('button', { name: 'Save task' }).click();
  });

  await test.step('Then no new task is added', async () => {
    await expect(savedTasks).toHaveCount(startingTaskCount);
  });

  await test.step('And a visible title validation message is shown', async () => {
    await expect(page.getByRole('alert')).toHaveText('Title is required.');
  });
});
