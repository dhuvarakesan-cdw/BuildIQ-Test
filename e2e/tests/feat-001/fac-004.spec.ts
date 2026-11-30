import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { chooseFilter, openTaskList, scenarioTasks, taskCard } from '../../support/taskManagementSeed';
import type { SeedTask } from '../../support/taskManagementSeed';

async function expectSavedTasks(page: Page, tasks: SeedTask[]): Promise<void> {
  await expect(page.getByRole('list', { name: 'Saved tasks' }).getByRole('listitem')).toHaveCount(tasks.length);
  for (const task of tasks) {
    await expect(taskCard(page, task.title)).toBeVisible();
  }
}

test('Filter all, active, completed, and empty task lists', { tag: ['@FEAT-001', '@FAC-004'] }, async ({ page, context }) => {
  const tasks = scenarioTasks('FAC-004');
  const activeTasks = tasks.filter((task) => !task.completed);
  const completedTasks = tasks.filter((task) => task.completed);

  await test.step('Given an employee has both active and completed tasks', async () => {
    await openTaskList(page, tasks);
  });

  await test.step('When the employee chooses All', async () => {
    await chooseFilter(page, 'All');
  });

  await test.step('Then active and completed tasks are shown together', async () => {
    await expectSavedTasks(page, tasks);
  });

  await test.step('When the employee chooses Active', async () => {
    await chooseFilter(page, 'Active');
  });

  await test.step('Then only active tasks are shown', async () => {
    await expectSavedTasks(page, activeTasks);
  });

  await test.step('When the employee chooses Completed', async () => {
    await chooseFilter(page, 'Completed');
  });

  await test.step('Then only completed tasks are shown', async () => {
    await expectSavedTasks(page, completedTasks);
  });

  const completedOnlyPage = await test.step('Given the employee opens a task list with only completed tasks', async () => {
    const completedPage = await context.newPage();
    await openTaskList(completedPage, completedTasks);
    await expectSavedTasks(completedPage, completedTasks);
    return completedPage;
  });

  await test.step('When the employee chooses Active', async () => {
    await chooseFilter(completedOnlyPage, 'Active');
  });

  await test.step('Then a visible empty-state message is shown', async () => {
    await expect(completedOnlyPage.getByRole('status').filter({ hasText: 'No active tasks match this filter.' })).toBeVisible();
    await expect(completedOnlyPage.getByRole('list', { name: 'Saved tasks' }).getByRole('listitem')).toHaveCount(0);
  });
});
