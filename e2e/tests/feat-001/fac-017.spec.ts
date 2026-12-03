import { expect, test } from '@playwright/test';

import { editButton, editExample, fillEditDraft, openSavedTasks, taskEditor } from '../../support/taskEditor';
import { taskCard } from '../../support/taskManagementSeed';

const facId = 'FAC-017';
const tags = { tag: ['@FEAT-001', '@FAC-017'] };
const overdueCue = /^(Overdue|Active overdue)$/i;

test('Remove the overdue cue when an overdue task is completed', tags, async ({ page }) => {
  const { tasks, task, changes } = editExample(facId, 'completeOverdueTask');
  const editor = taskEditor(page);
  const card = taskCard(page, task.title);
  const overdue = card.getByText('Overdue', { exact: true });

  await test.step('Given it is November 27, 2026 and an active license renewal task is marked overdue', async () => {
    await openSavedTasks(page, tasks);
    await expect(overdue).toBeVisible();
  });

  await test.step('When the employee changes the task to completed in the editor without saving', async () => {
    await editButton(page, task.title).click();
    await fillEditDraft(editor, changes);
  });

  await test.step('Then the saved task is still marked overdue', async () => {
    await expect(overdue).toBeVisible();
  });

  await test.step('When the employee chooses Save', async () => {
    await editor.save.click();
  });

  await test.step('Then the completed task is no longer marked overdue', async () => {
    await expect(card.getByText('Completed', { exact: true })).toBeVisible();
    await expect(card.getByText(overdueCue)).not.toBeVisible();
  });
});

test('Remove the overdue cue when a past due date is cleared', tags, async ({ page }) => {
  const { tasks, task, changes } = editExample(facId, 'clearOverdueDate');
  const editor = taskEditor(page);
  const card = taskCard(page, task.title);
  const overdue = card.getByText('Overdue', { exact: true });

  await test.step('Given it is November 27, 2026 and an active license renewal task is marked overdue', async () => {
    await openSavedTasks(page, tasks);
    await expect(overdue).toBeVisible();
  });

  await test.step('When the employee clears the due date in the editor without saving', async () => {
    await editButton(page, task.title).click();
    await fillEditDraft(editor, changes);
  });

  await test.step('Then the saved task is still marked overdue', async () => {
    await expect(overdue).toBeVisible();
  });

  await test.step('When the employee chooses Save', async () => {
    await editor.save.click();
  });

  await test.step('Then the active task shows "No due date" and is no longer marked overdue', async () => {
    await expect(card.getByText('Active', { exact: true })).toBeVisible();
    await expect(card.getByText('No due date', { exact: true })).toBeVisible();
    await expect(card.getByText(overdueCue)).not.toBeVisible();
  });
});

test('Restore the overdue cue when a past due task becomes active', tags, async ({ page }) => {
  const { tasks, task, changes } = editExample(facId, 'reopenPastDueTask');
  const editor = taskEditor(page);
  const card = taskCard(page, task.title);

  await test.step('Given it is November 27, 2026 and a completed archive task with a past due date is not marked overdue', async () => {
    await openSavedTasks(page, tasks);
    await expect(card.getByText('Completed', { exact: true })).toBeVisible();
    await expect(card.getByText(overdueCue)).not.toBeVisible();
  });

  await test.step('When the employee changes the task to active in the editor without saving', async () => {
    await editButton(page, task.title).click();
    await fillEditDraft(editor, changes);
  });

  await test.step('Then the saved task is still not marked overdue', async () => {
    await expect(card).toBeVisible();
    await expect(card.getByText(overdueCue)).not.toBeVisible();
  });

  await test.step('When the employee chooses Save', async () => {
    await editor.save.click();
  });

  await test.step('Then the active task is marked overdue', async () => {
    await expect(card.getByText('Active overdue', { exact: true })).toBeVisible();
    await expect(card.getByText('Overdue', { exact: true })).toBeVisible();
  });
});
