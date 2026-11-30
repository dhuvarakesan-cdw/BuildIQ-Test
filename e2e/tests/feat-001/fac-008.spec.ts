import { expect, test } from '@playwright/test';

import { openTaskList, scenarioTasks, setTaskReferenceDate, taskCard } from '../../support/taskManagementSeed';

test('Distinguish active overdue tasks from non-overdue tasks', { tag: ['@FEAT-001', '@FAC-008'] }, async ({ page }) => {
  const tasks = scenarioTasks('FAC-008');
  const [activeOverdue, completedPastDue, noDueDate] = tasks;

  await test.step('Given it is November 27, 2026 and the employee has tasks with and without due dates', async () => {
    await setTaskReferenceDate(page);
    await openTaskList(page, tasks);
  });

  await test.step('When the employee reviews the saved task list', async () => {
    await expect(page.getByRole('list', { name: 'Saved tasks' })).toBeVisible();
  });

  await test.step('Then an active task with a past due date is visually marked overdue', async () => {
    const card = taskCard(page, activeOverdue.title);
    await expect(card.getByText('Overdue', { exact: true })).toBeVisible();
    await expect(card.getByText('Active overdue', { exact: true })).toBeVisible();
  });

  await test.step('And a completed task with a past due date is not treated as active overdue', async () => {
    const card = taskCard(page, completedPastDue.title);
    await expect(card.getByText('Completed', { exact: true })).toBeVisible();
    await expect(card.getByText(/^(Active )?Overdue$/i)).not.toBeVisible();
  });

  await test.step('And a task without a due date is not treated as active overdue', async () => {
    const card = taskCard(page, noDueDate.title);
    await expect(card.getByText('No due date', { exact: true })).toBeVisible();
    await expect(card.getByText(/^(Active )?Overdue$/i)).not.toBeVisible();
  });
});
