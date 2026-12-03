import { expect, test } from '@playwright/test';

import { editButton, editExample, fillEditDraft, openSavedTasks, taskEditor } from '../../support/taskEditor';
import { expectTaskDetails } from '../../support/taskManagementSeed';

test('Keep the edit draft when the title is empty', { tag: ['@FEAT-001', '@FAC-015'] }, async ({ page }) => {
  const { tasks, task, changes, updated } = editExample('FAC-015', 'emptyTitle');
  const editor = taskEditor(page);

  await test.step('Given an employee has a saved design review task', async () => {
    await openSavedTasks(page, tasks);
  });

  await test.step('When the employee clears its title, changes its description, and chooses Save', async () => {
    await editButton(page, task.title).click();
    await fillEditDraft(editor, changes);
    await editor.save.click();
  });

  await test.step('Then a visible validation message explains that a title is required', async () => {
    await expect(editor.form.getByRole('alert').filter({ hasText: /title is required/i })).toBeVisible();
  });

  await test.step('And the editor stays open with the empty title and changed description available for correction', async () => {
    await expect(editor.form).toBeVisible();
    await expect(editor.title).toHaveValue('');
    await expect(editor.description).toHaveValue(updated.description);
    await expect(editor.title).toBeEditable();
    await expect(editor.description).toBeEditable();
  });

  await test.step('And all previously saved task values stay unchanged', async () => {
    await expectTaskDetails(page, task);
  });
});
