import { expect, test } from '@playwright/test';

import { expectTaskList, persistenceScenario, prepareProfile } from '../../support/localPersistenceSeed';
import { taskCard } from '../../support/taskManagementSeed';

test('Tasks do not appear in a different browser profile', {
  tag: ['@FEAT-002', '@FAC-003'],
}, async ({ page, browser, baseURL }) => {
  const { profiles: [first, second] } = persistenceScenario('FAC-003');
  const secondContext = await browser.newContext({ baseURL });
  try {
    const secondPage = await secondContext.newPage();

    await test.step('Given an employee has different tasks saved in two separate browser profiles', async () => {
      await prepareProfile(page, first);
      await prepareProfile(secondPage, second);
      await page.goto('/');
      await expectTaskList(page, first.tasks);
    });

    await test.step('When the employee opens the task list in the second profile', async () => {
      await secondPage.goto('/');
    });

    await test.step('Then the tasks saved in the first profile are not shown', async () => {
      await expect(secondPage.getByRole('heading', { name: 'Saved tasks', exact: true })).toBeVisible();
      for (const task of first.tasks) {
        await expect(taskCard(secondPage, task.title)).toHaveCount(0);
      }
    });

    await test.step('And the second profile shows only its own saved tasks', async () => {
      await expectTaskList(secondPage, second.tasks);
    });
  } finally {
    await secondContext.close();
  }
});
