import { expect, test } from '@playwright/test';

import { chooseFilter, openTaskList, scenarioTasks, submitTaskForm, taskCard } from '../../support/taskManagementSeed';

test('Find new tasks under All and their initial status filters', { tag: ['@FEAT-001', '@FAC-012'] }, async ({ page }) => {
  const [activeTask, completedTask] = scenarioTasks('FAC-012');
  const activeCard = taskCard(page, activeTask.title);
  const completedCard = taskCard(page, completedTask.title);

  await test.step('Given an employee starts with an empty task list', async () => {
    await openTaskList(page, []);
    await expect(page.getByRole('status').filter({ hasText: 'No tasks saved yet.' })).toBeVisible();
  });

  await test.step('When the employee saves one new task as active and another as completed', async () => {
    await submitTaskForm(page, activeTask);
    await submitTaskForm(page, completedTask);
  });

  await test.step('And the employee chooses All', async () => {
    await chooseFilter(page, 'All');
  });

  await test.step('Then both new tasks are visible', async () => {
    await expect(activeCard).toBeVisible();
    await expect(completedCard).toBeVisible();
  });

  await test.step('When the employee chooses Active', async () => {
    await chooseFilter(page, 'Active');
  });

  await test.step('Then the new active task is visible and the new completed task is not', async () => {
    await expect(activeCard).toBeVisible();
    await expect(completedCard).not.toBeVisible();
  });

  await test.step('When the employee chooses Completed', async () => {
    await chooseFilter(page, 'Completed');
  });

  await test.step('Then the new completed task is visible and the new active task is not', async () => {
    await expect(completedCard).toBeVisible();
    await expect(activeCard).not.toBeVisible();
  });
});
