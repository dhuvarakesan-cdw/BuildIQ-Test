import { expect, test } from '@playwright/test';

import { editButton, editExample, fillEditDraft, openSavedTasks, taskEditor } from '../../support/taskEditor';
import { expectTaskDetails, taskCard } from '../../support/taskManagementSeed';

const facId = 'FAC-013';
const tags = { tag: ['@FEAT-001', '@FAC-013'] };

test('Save changes to an existing task without adding a copy', tags, async ({ page }) => {
  const { tasks, task, changes, updated } = editExample(facId, 'saveChanges');
  const invoice = tasks.find(({ id }) => id !== task.id)!;
  const editor = taskEditor(page);
  const updatedCard = taskCard(page, updated.title);

  await test.step('Given an employee has a saved design review task and a saved invoice task', async () => {
    await openSavedTasks(page, tasks);
  });

  await test.step('When the employee edits the design review title and priority and chooses Save', async () => {
    await editButton(page, task.title).click();
    await fillEditDraft(editor, changes);
    await editor.save.click();
  });

  await test.step('Then the editor closes', async () => {
    await expect(editor.form).toHaveCount(0);
  });

  await test.step('And the original design review task appears exactly once with the new title and priority', async () => {
    await expect(updatedCard).toHaveCount(1);
    await expect(updatedCard).toBeVisible();
    await expect(updatedCard.getByText(/^high$/i)).toBeVisible();
    await expect(taskCard(page, task.title)).toHaveCount(0);
    await expect(page.getByRole('list', { name: 'Saved tasks' }).getByRole('listitem')).toHaveCount(tasks.length);
    const savedRecords = await page.evaluate(() => JSON.parse(localStorage.getItem('ptma.tasks.v1') ?? '[]'));
    expect(savedRecords.filter((record: { id: string }) => record.id === task.id)).toEqual([updated]);
  });

  await test.step('And its description, due date, and status stay unchanged', async () => {
    await expect(updatedCard.getByText(task.description, { exact: true })).toBeVisible();
    await expect(updatedCard.getByText(task.dueDate, { exact: true })).toBeVisible();
    await expect(updatedCard.getByText(task.completed ? 'Completed' : 'Active', { exact: true })).toBeVisible();
  });

  await test.step('And the invoice task stays unchanged', async () => {
    await expectTaskDetails(page, invoice);
  });
});

test('Clear a saved due date', tags, async ({ page }) => {
  const { task, changes, updated } = editExample(facId, 'clearDueDate');
  const editor = taskEditor(page);
  const card = taskCard(page, task.title);

  await test.step('Given an employee has a saved design review task with a due date', async () => {
    await openSavedTasks(page, [task]);
    await expect(card.getByText(task.dueDate, { exact: true })).toBeVisible();
  });

  await test.step('When the employee clears its due date in the editor and chooses Save', async () => {
    await editButton(page, task.title).click();
    await fillEditDraft(editor, changes);
    await editor.save.click();
  });

  await test.step('Then the editor closes', async () => {
    await expect(editor.form).toHaveCount(0);
  });

  await test.step('And the task displays "No due date"', async () => {
    await expect(card.getByText('No due date', { exact: true })).toBeVisible();
  });

  await test.step('And its title, description, priority, and status stay unchanged', async () => {
    await expectTaskDetails(page, updated);
  });
});
