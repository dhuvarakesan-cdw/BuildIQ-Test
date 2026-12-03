import { expect, test } from '@playwright/test';

import { editButton, editExample, fillEditDraft, openSavedTasks, taskEditor } from '../../support/taskEditor';
import { expectTaskDetails, taskCard, taskScenario } from '../../support/taskManagementSeed';

test('Keep the draft and saved task when a local write fails', { tag: ['@FEAT-001', '@FAC-019'] }, async ({ page }) => {
  const { tasks, task, changes, updated } = editExample('FAC-019', 'rejectEditWrite');
  const failure = taskScenario('FAC-019').writeFailure;
  if (!failure) throw new Error('Missing FAC-019 write failure fixture');
  const editor = taskEditor(page);

  await test.step('Given an employee can view a saved invoice task but browser storage will reject the edit write', async () => {
    await openSavedTasks(page, tasks);
    await expectTaskDetails(page, task);
    await page.evaluate(({ storageKey, errorName }) => {
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === window.localStorage && key === storageKey) {
          throw new DOMException('Task storage write rejected', errorName);
        }
        originalSetItem.call(this, key, value);
      };
    }, failure);
  });

  await test.step('When the employee changes its title and description and chooses Save', async () => {
    await editButton(page, task.title).click();
    await fillEditDraft(editor, changes);
    await editor.save.click();
  });

  await test.step('Then a visible error explains that the changes could not be saved', async () => {
    await expect(editor.form.getByRole('alert').filter({ hasText: /could not save/i })).toBeVisible();
  });

  await test.step('And the editor stays open with the changed title and description', async () => {
    await expect(editor.form).toBeVisible();
    await expect(editor.title).toHaveValue(updated.title);
    await expect(editor.description).toHaveValue(updated.description);
  });

  await test.step('And the saved task still shows all previously saved values', async () => {
    await expectTaskDetails(page, task);
    await expect(taskCard(page, updated.title)).toHaveCount(0);
    const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '[]'), failure.storageKey);
    expect(stored).toEqual(tasks);
  });

  await test.step('And no save success message is shown', async () => {
    await expect(page.getByRole('status').filter({ hasText: /\bsaved\b|\bsuccess(?:fully)?\b/i })).not.toBeVisible();
  });
});
