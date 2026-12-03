import { expect, test } from '@playwright/test';

import { editButton, editExample, fillEditDraft, openSavedTasks, taskEditor } from '../../support/taskEditor';
import { chooseFilter, filterButton, taskCard } from '../../support/taskManagementSeed';

for (const { previous, next, example } of [
  { previous: 'Active', next: 'Completed', example: 'completeTask' },
  { previous: 'Completed', next: 'Active', example: 'reopenTask' },
] as const) {
  test.describe(`${previous} to ${next}`, () => {
    test('Move a task between status filters when an edit is saved', { tag: ['@FEAT-001', '@FAC-016'] }, async ({ page }) => {
      const { tasks, task, changes } = editExample('FAC-016', example);
      const editor = taskEditor(page);
      const card = taskCard(page, task.title);
      const emptyState = page.getByRole('status').filter({ hasText: `No ${previous.toLowerCase()} tasks match this filter.` });

      await test.step('Given an employee has one active task and one completed task', async () => {
        await openSavedTasks(page, tasks);
      });

      await test.step(`And the employee has selected the ${previous} filter`, async () => {
        await chooseFilter(page, previous);
        await expect(filterButton(page, previous)).toHaveAttribute('aria-pressed', 'true');
        await expect(card).toBeVisible();
        await expect(page.getByRole('list', { name: 'Saved tasks' }).getByRole('listitem')).toHaveCount(1);
      });

      await test.step(`When the employee edits the only visible task to be ${next} and chooses Save`, async () => {
        await editButton(page, task.title).click();
        await fillEditDraft(editor, changes);
        await editor.save.click();
      });

      await test.step(`Then the ${previous} filter stays selected and immediately shows the empty state`, async () => {
        await expect(filterButton(page, previous)).toHaveAttribute('aria-pressed', 'true');
        await expect(emptyState).toBeVisible();
        await expect(card).toHaveCount(0);
      });

      await test.step('When the employee chooses All', async () => {
        await chooseFilter(page, 'All');
      });

      await test.step('Then the edited task appears exactly once with its new status', async () => {
        await expect(card).toHaveCount(1);
        await expect(card.getByText(next, { exact: true })).toBeVisible();
      });

      await test.step(`When the employee chooses the ${next} filter`, async () => {
        await chooseFilter(page, next);
      });

      await test.step('Then the edited task is visible', async () => {
        await expect(card).toBeVisible();
      });

      await test.step(`When the employee returns to the ${previous} filter`, async () => {
        await chooseFilter(page, previous);
      });

      await test.step('Then the edited task is absent and the empty state is visible', async () => {
        await expect(card).toHaveCount(0);
        await expect(emptyState).toBeVisible();
      });
    });
  });
}
