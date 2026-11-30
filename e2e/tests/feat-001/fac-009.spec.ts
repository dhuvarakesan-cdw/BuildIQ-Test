import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

import { expectTaskDetails, openAppAtReferenceDate, taskCard } from '../../support/taskManagementSeed';

async function tabTo(page: Page, control: Locator): Promise<void> {
  for (let tabs = 0; tabs < 12; tabs += 1) {
    await page.keyboard.press('Tab');
    if (await control.evaluate((element) => element === document.activeElement)) {
      break;
    }
  }

  await expect(control).toBeFocused();
}

test('Create, view, and filter tasks using only the keyboard', {
  tag: ['@FEAT-001', '@FAC-009'],
}, async ({ page }) => {
  const task = {
    title: 'Keyboard created task',
    description: 'Created without pointer input.',
    dueDate: '',
    priority: 'high',
    completed: true,
  } as const;

  await openAppAtReferenceDate(page);

  await test.step('Create and review a saved task using labeled controls', async () => {
    await tabTo(page, page.getByLabel('Title', { exact: true }));
    await page.keyboard.type(task.title);
    await tabTo(page, page.getByLabel('Description', { exact: true }));
    await page.keyboard.type(task.description);
    await tabTo(page, page.getByLabel('Due date', { exact: true }));

    const priority = page.getByLabel('Priority', { exact: true });
    await tabTo(page, priority);
    await page.keyboard.press('ArrowDown');
    await expect(priority).toHaveValue(task.priority);

    const completed = page.getByRole('checkbox', { name: 'Completed', exact: true });
    await tabTo(page, completed);
    await page.keyboard.press('Space');
    await expect(completed).toBeChecked();
    await tabTo(page, page.getByRole('button', { name: 'Save task', exact: true }));
    await page.keyboard.press('Enter');
    await expectTaskDetails(page, task);
  });

  await test.step('Show validation when the cleared form is submitted again', async () => {
    await expect(page.getByRole('button', { name: 'Save task', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('alert')).toHaveText('Title is required.');
  });

  await test.step('Switch from the empty Active filter to the Completed filter', async () => {
    const filters = page.getByRole('group', { name: 'Filter saved tasks' });
    await tabTo(page, filters.getByRole('button', { name: /^Active\b/ }));
    await page.keyboard.press('Enter');
    await expect(taskCard(page, task.title)).toHaveCount(0);
    await expect(page.getByText('No active tasks match this filter.', { exact: true })).toBeVisible();

    await tabTo(page, filters.getByRole('button', { name: /^Completed\b/ }));
    await page.keyboard.press('Enter');
    await expectTaskDetails(page, task);
  });
});
