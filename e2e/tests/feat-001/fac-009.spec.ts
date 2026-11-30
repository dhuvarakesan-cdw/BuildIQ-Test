import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

import {
  expectTaskDetails,
  filterButton,
  loadTaskManagementSeed,
  seedScenarioTasks,
  taskCard,
  taskMutationControls,
} from '../../support/taskManagementSeed';

async function tabTo(page: Page, control: Locator): Promise<void> {
  await expect(control).toBeVisible();
  for (let tabs = 0; tabs < 30; tabs += 1) {
    if (await control.evaluate((element) => element === document.activeElement)) {
      break;
    }
    await page.keyboard.press('Tab');
  }
  await expect(control).toBeFocused();
}

test('Create, view, and filter tasks using only the keyboard', { tag: ['@FEAT-001', '@FAC-009'] }, async ({ page }) => {
  const { createExamples } = loadTaskManagementSeed();
  const task = { ...createExamples.fullDetailTask, dueDate: '' };
  const title = page.getByRole('textbox', { name: 'Title', exact: true });
  const save = page.getByRole('button', { name: 'Save task', exact: true });

  await test.step('Given an employee is using only the keyboard on an empty task list', async () => {
    await seedScenarioTasks(page, 'FAC-009');
    await expect(page.getByRole('status').filter({ hasText: 'No tasks saved yet.' })).toBeVisible();
  });

  await test.step('When the employee reaches each labeled form field and saves a completed task', async () => {
    await tabTo(page, title);
    await page.keyboard.type(task.title);
    await tabTo(page, page.getByRole('textbox', { name: 'Description', exact: true }));
    await page.keyboard.type(task.description);
    await tabTo(page, page.getByLabel('Due date', { exact: true }));

    const priority = page.getByRole('combobox', { name: 'Priority', exact: true });
    await tabTo(page, priority);
    await page.keyboard.press('ArrowDown');
    await expect(priority).toHaveValue(task.priority);

    const completed = page.getByRole('checkbox', { name: 'Completed', exact: true });
    await tabTo(page, completed);
    await page.keyboard.press('Space');
    await expect(completed).toBeChecked();
    await tabTo(page, save);
    await page.keyboard.press('Enter');
  });

  await test.step('Then the saved task and its details are visible in the read-only list', async () => {
    await expectTaskDetails(page, task);
    await expect(taskMutationControls(taskCard(page, task.title))).toHaveCount(0);
  });

  await test.step('When the employee submits the form again without a title using the keyboard', async () => {
    await tabTo(page, title);
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Backspace');
    await expect(title).toHaveValue('');
    await tabTo(page, save);
    await page.keyboard.press('Enter');
  });

  await test.step('Then a visible title validation message is shown', async () => {
    await expect(page.getByRole('alert').filter({ hasText: 'Title is required.' })).toBeVisible();
  });

  await test.step('When the employee selects Active using the keyboard', async () => {
    await tabTo(page, filterButton(page, 'Active'));
    await page.keyboard.press('Enter');
  });

  await test.step('Then a visible empty-state message is shown', async () => {
    await expect(page.getByRole('status').filter({ hasText: 'No active tasks match this filter.' })).toBeVisible();
  });

  await test.step('When the employee selects Completed using the keyboard', async () => {
    await tabTo(page, filterButton(page, 'Completed'));
    await page.keyboard.press('Enter');
  });

  await test.step('Then the saved task is visible again', async () => {
    await expect(taskCard(page, task.title)).toBeVisible();
  });
});
