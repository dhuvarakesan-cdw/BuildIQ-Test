import { expect, test } from '@playwright/test';

import { seedScenarioTasks, taskCard } from '../../support/taskManagementSeed';

test('Saved active and completed tasks can be edited but not deleted', { tag: ['@FEAT-001', '@FAC-011'] }, async ({ page }) => {
  const tasks = await test.step('Given an employee has a saved active task and a saved completed task', async () => {
    return seedScenarioTasks(page, 'FAC-011');
  });
  expect(tasks.map((task) => task.completed).sort()).toEqual([false, true]);
  const editor = page.getByRole('form', { name: 'Edit task', exact: true });
  const deleteAction = /\b(delete|remove)\b/i;

  for (const task of tasks) {
    await test.step(`Edit prefills the saved ${task.completed ? 'completed' : 'active'} task`, async () => {
      const card = taskCard(page, task.title);
      await expect(card).toBeVisible();
      const edit = card.getByRole('button', { name: `Edit ${task.title}`, exact: true });
      await expect(edit).toBeVisible();
      await expect(edit).toBeEnabled();
      await edit.press('Enter');

      await expect(editor.getByLabel('Edit title', { exact: true })).toHaveValue(task.title);
      await expect(editor.getByLabel('Edit description', { exact: true }))
        .toHaveValue(task.description);
      await expect(editor.getByLabel('Edit due date', { exact: true })).toHaveValue(task.dueDate);
      await expect(editor.getByLabel('Edit priority', { exact: true })).toHaveValue(task.priority);
      await expect(editor.getByLabel('Edit completed', { exact: true }))
        .toBeChecked({ checked: task.completed });

      for (const scope of [card, editor]) {
        await expect(scope.getByRole('button', { name: deleteAction })
          .or(scope.getByRole('link', { name: deleteAction }))
          .or(scope.getByRole('menuitem', { name: deleteAction }))).toHaveCount(0);
      }
      await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
      await expect(editor).toHaveCount(0);
    });
  }
});
