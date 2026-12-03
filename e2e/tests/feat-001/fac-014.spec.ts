import { expect, test } from '@playwright/test';

import { editButton, editExample, expectSavedDraft, fillEditDraft, openSavedTasks, taskEditor } from '../../support/taskEditor';
import { expectTaskDetails, taskCard } from '../../support/taskManagementSeed';

test('Cancel edits and reopen the saved task', { tag: ['@FEAT-001', '@FAC-014'] }, async ({ page }) => {
  const { tasks, task, changes, updated } = editExample('FAC-014', 'discardChanges');
  const editor = taskEditor(page);

  await test.step('Given an employee has a saved design review task', async () => {
    await openSavedTasks(page, tasks);
  });

  await test.step('When the employee changes its title, description, and due date and chooses Cancel', async () => {
    await editButton(page, task.title).click();
    await fillEditDraft(editor, changes);
    await editor.cancel.click();
  });

  await test.step('Then the editor closes and all saved values stay unchanged', async () => {
    await expect(editor.form).toHaveCount(0);
    await expectTaskDetails(page, task);
    await expect(taskCard(page, updated.title)).toHaveCount(0);
  });

  await test.step('When the employee chooses Edit for the same task again', async () => {
    await editButton(page, task.title).click();
  });

  await test.step('Then all five fields show the saved values rather than the discarded changes', async () => {
    await expectSavedDraft(editor, task);
  });
});
