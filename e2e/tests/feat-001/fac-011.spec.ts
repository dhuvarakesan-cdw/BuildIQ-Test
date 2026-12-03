import { expect, test } from '@playwright/test';

import { editButton, expectNoDelete, expectSavedDraft, openSavedTasks, taskEditor } from '../../support/taskEditor';
import { scenarioTasks, taskCard } from '../../support/taskManagementSeed';

test('Edit saved active and completed tasks without a Delete option', { tag: ['@FEAT-001', '@FAC-011'] }, async ({ page }) => {
  const tasks = scenarioTasks('FAC-011');
  const [activeTask, completedTask] = tasks;
  const editor = taskEditor(page);

  await test.step('Given an employee has a saved active task and a saved completed task', async () => {
    await openSavedTasks(page, tasks);
  });

  await test.step('When the employee views both saved tasks', async () => {
    for (const task of tasks) await expect(taskCard(page, task.title)).toBeVisible();
  });

  await test.step('Then each task offers Edit but not Delete', async () => {
    for (const task of tasks) {
      await expect(editButton(page, task.title)).toBeVisible();
      await expect(editButton(page, task.title)).toBeEnabled();
      await expectNoDelete(taskCard(page, task.title));
    }
  });

  await test.step('When the employee chooses Edit for the active task', async () => {
    await editButton(page, activeTask.title).click();
  });

  await test.step('Then the editor shows its saved title, description, due date, priority, and status', async () => {
    await expectSavedDraft(editor, activeTask);
  });

  await test.step('And the editor does not offer Delete', async () => {
    await expectNoDelete(editor.form);
  });

  await test.step('When the employee cancels and chooses Edit for the completed task', async () => {
    await editor.cancel.click();
    await editButton(page, completedTask.title).click();
  });

  await test.step('Then the editor shows its saved title, description, due date, priority, and status', async () => {
    await expectSavedDraft(editor, completedTask);
  });

  await test.step('And the editor does not offer Delete', async () => {
    await expectNoDelete(editor.form);
  });
});
