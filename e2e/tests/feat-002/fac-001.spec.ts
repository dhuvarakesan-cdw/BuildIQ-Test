import { test } from '@playwright/test';

import { expectVisibleTasks, localTaskCreationScenario, prepareStorageProfile } from '../../support/localPersistenceSeed';
import { createTaskFromForm, expectTaskDetails } from '../../support/taskManagementSeed';

test('New and previously saved tasks remain available after refresh', {
  tag: ['@FEAT-002', '@FAC-001'],
}, async ({ page }) => {
  const { profiles: [profile], createdTask } = localTaskCreationScenario('FAC-001');
  const expectedTasks = [...profile.tasks, createdTask];

  await test.step("Given the employee's browser profile has saved tasks with active and completed statuses", async () => {
    await prepareStorageProfile(page, profile);
    await page.goto('/');
    await expectVisibleTasks(page, profile.tasks);
  });

  await test.step('When the employee creates another task and refreshes the page', async () => {
    await createTaskFromForm(page, createdTask);
    await page.reload();
  });

  await test.step('Then the new task and all previously saved tasks appear in the task list', async () => {
    await expectVisibleTasks(page, expectedTasks);
  });

  await test.step('And each task keeps its original title, description, due date, priority, and status set at creation', async () => {
    for (const task of expectedTasks) {
      await expectTaskDetails(page, task);
    }
  });
});
