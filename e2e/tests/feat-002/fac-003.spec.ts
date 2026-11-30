import { expect, test } from '@playwright/test';

import { expectVisibleTasks, localPersistenceScenario, prepareStorageProfile } from '../../support/localPersistenceSeed';
import { taskCard } from '../../support/taskManagementSeed';

test('Tasks do not appear in a different browser profile', {
  tag: ['@FEAT-002', '@FAC-003'],
}, async ({ page, browser, baseURL }) => {
  const { profiles: [firstProfile, secondProfile] } = localPersistenceScenario('FAC-003');
  const secondContext = await browser.newContext({ baseURL });

  try {
    const secondPage = await secondContext.newPage();
    await test.step('Given the employee has saved different tasks in two separate browser profiles', async () => {
      await prepareStorageProfile(page, firstProfile);
      await page.goto('/');
      await expectVisibleTasks(page, firstProfile.tasks);
      await prepareStorageProfile(secondPage, secondProfile);
    });

    await test.step('When the employee opens the task list in the second browser profile', async () => {
      await secondPage.goto('/');
      await expect(secondPage.getByRole('heading', { name: 'Saved tasks', exact: true })).toBeVisible();
    });

    await test.step('Then tasks saved in the first browser profile are not available there', async () => {
      for (const { title } of firstProfile.tasks) {
        await expect(taskCard(secondPage, title)).toHaveCount(0);
      }
    });

    await test.step('And the second browser profile shows only its own tasks', async () => {
      await expectVisibleTasks(secondPage, secondProfile.tasks);
    });
  } finally {
    await secondContext.close();
  }
});
