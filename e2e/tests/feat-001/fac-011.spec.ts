import { expect, test } from '@playwright/test';

import { seedScenarioTasks, taskCard, taskMutationControls } from '../../support/taskManagementSeed';

test('Saved active and completed tasks are read-only', { tag: ['@FEAT-001', '@FAC-011'] }, async ({ page }) => {
  const tasks = await test.step('Given an employee has a saved active task and a saved completed task', async () => {
    return seedScenarioTasks(page, 'FAC-011');
  });
  const cards = tasks.map((task) => taskCard(page, task.title));
  const savedList = page.getByRole('list', { name: 'Saved tasks' });
  const focusedAction = taskMutationControls(savedList).and(page.locator(':focus'));
  let mutationReached = false;
  let focusCycleCompleted = false;

  await test.step('When the employee views both saved tasks and navigates the page using the keyboard', async () => {
    for (const card of cards) {
      await expect(card).toBeVisible();
    }

    await page.keyboard.press('Tab');
    const firstFocus = await page.evaluateHandle(() => document.activeElement);
    try {
      for (let tabs = 0; tabs < 50; tabs += 1) {
        mutationReached ||= (await focusedAction.count()) > 0;
        await page.keyboard.press('Tab');
        focusCycleCompleted = await firstFocus.evaluate((element) => element === document.activeElement);
        if (focusCycleCompleted) {
          break;
        }
      }
    } finally {
      await firstFocus.dispose();
    }
  });

  await test.step('Then neither task shows a control to edit, delete, or change its completion status', async () => {
    for (const card of cards) {
      await expect(taskMutationControls(card)).toHaveCount(0);
    }
  });

  await test.step('And keyboard navigation does not reach any such control for either task', async () => {
    expect(focusCycleCompleted).toBe(true);
    expect(mutationReached).toBe(false);
  });
});
