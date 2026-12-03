import { expect, test } from '@playwright/test';

import {
  loadTaskManagementSeed,
  seedScenarioTasks,
  submitTaskForm,
  taskCard,
} from '../../support/taskManagementSeed';

test('Create a task without a due date', { tag: ['@FEAT-001', '@FAC-003'] }, async ({ page }) => {
  const task = loadTaskManagementSeed().createExamples.noDueDateTask;

  await test.step('Given an employee is filling out the form for a new task', async () => {
    await seedScenarioTasks(page, 'FAC-003');
    await page.getByLabel('Title', { exact: true }).fill(task.title);
  });

  await test.step('When the employee saves the task with a title and leaves the due date blank', async () => {
    await submitTaskForm(page, task);
  });

  await test.step('Then the task is saved into the list', async () => {
    await expect(taskCard(page, task.title)).toBeVisible();
  });

  await test.step('And the saved task clearly shows that no due date is set', async () => {
    await expect(taskCard(page, task.title).getByText('No due date', { exact: true })).toBeVisible();
  });

  await test.step('And opening Edit leaves the due date field blank', async () => {
    await taskCard(page, task.title)
      .getByRole('button', { name: `Edit ${task.title}`, exact: true }).click();
    const editor = page.getByRole('form', { name: 'Edit task', exact: true });
    await expect(editor.getByLabel('Edit due date', { exact: true })).toHaveValue('');
  });
});
