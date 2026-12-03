import { expect, test } from '@playwright/test';

import {
  expectTaskDetails,
  loadTaskManagementSeed,
  seedScenarioTasks,
  submitTaskForm,
  taskCard,
} from '../../support/taskManagementSeed';

test('Create a task with every supported detail', { tag: ['@FEAT-001', '@FAC-001'] }, async ({ page }) => {
  const task = loadTaskManagementSeed().createExamples.fullDetailTask;

  await test.step('Given an employee is on the task list page', async () => {
    await seedScenarioTasks(page, 'FAC-001');
  });

  await test.step('When the employee saves a new task with a title, description, due date, priority, and initial status', async () => {
    await submitTaskForm(page, task);
  });

  await test.step('Then the task list shows the saved task with all those details', async () => {
    await expectTaskDetails(page, task);
    const edit = taskCard(page, task.title)
      .getByRole('button', { name: `Edit ${task.title}`, exact: true });
    await expect(edit).toBeVisible();
    await expect(edit).toBeEnabled();
  });
});
