import { expect, test } from '@playwright/test';

import {
  expectTaskList,
  persistenceScenario,
  prepareProfile,
  taskToCreate,
} from '../../support/localPersistenceSeed';
import { createTaskFromForm, taskCard } from '../../support/taskManagementSeed';

test('New and previously saved tasks keep their details after a refresh', {
  tag: ['@FEAT-002', '@FAC-001'],
}, async ({ page }) => {
  const { profiles: [profile], tasks } = persistenceScenario('FAC-001');
  const newTask = taskToCreate(tasks, profile.tasks);

  await test.step('Given an employee has active and completed tasks saved in the current browser profile', async () => {
    await prepareProfile(page, profile);
    await page.goto('/');
    await expectTaskList(page, profile.tasks);
  });

  await test.step('When the employee creates another task as Active and refreshes the page', async () => {
    await createTaskFromForm(page, newTask);
    await page.reload();
  });

  await test.step('Then the new task and all previously saved tasks appear in the task list', async () => {
    await expectTaskList(page, tasks);
  });

  await test.step('And each task keeps its original title, description, due date, and priority', async () => {
    for (const task of tasks) {
      const card = taskCard(page, task.title);
      const priority = task.priority[0].toUpperCase() + task.priority.slice(1);
      await expect(card.getByRole('heading', { name: task.title, exact: true })).toBeVisible();
      await expect(card.getByText(task.description || 'No description', { exact: true })).toBeVisible();
      await expect(card.getByText(task.dueDate || 'No due date', { exact: true })).toBeVisible();
      await expect(card.getByText(priority, { exact: true })).toBeVisible();
    }
  });

  await test.step('And each task keeps the status it had when it was created', async () => {
    for (const task of tasks) {
      const status = task.completed ? /^Completed$/ : /^Active(?: overdue)?$/;
      await expect(taskCard(page, task.title).getByText(status)).toBeVisible();
    }
  });
});
