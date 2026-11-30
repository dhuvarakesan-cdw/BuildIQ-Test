import { expect, test } from '@playwright/test';

import {
  fillTaskForm,
  loadTaskManagementSeed,
  seedScenarioTasks,
  taskCard,
} from '../../support/taskManagementSeed';

test('Reject empty titles while creating', { tag: ['@FEAT-001', '@FAC-002'] }, async ({ page }) => {
  const { createExamples } = loadTaskManagementSeed();
  const savedTasks = page.getByRole('list', { name: 'Saved tasks' }).getByRole('listitem');

  const startingTasks = await test.step('Given an employee is filling out the form for a new task', async () => {
    const tasks = await seedScenarioTasks(page, 'FAC-002');
    await fillTaskForm(page, createExamples.emptyTitleTask);
    return tasks;
  });

  await test.step('When the employee tries to save it without a title', async () => {
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('');
    await page.getByRole('button', { name: 'Save task', exact: true }).click();
  });

  await test.step('Then no new task is added', async () => {
    await expect(savedTasks).toHaveCount(startingTasks.length);
    for (const task of startingTasks) {
      await expect(taskCard(page, task.title)).toBeVisible();
    }
  });

  await test.step('And a visible title validation message is shown', async () => {
    await expect(page.getByRole('alert').filter({ hasText: 'Title is required.' })).toBeVisible();
  });
});
