import { expect, test } from '@playwright/test';

import {
  expectVisibleTasks,
  localTaskCreationScenario,
  observeTaskRequests,
  prepareStorageProfile,
  switchTaskFilters,
} from '../../support/localPersistenceSeed';
import { createTaskFromForm } from '../../support/taskManagementSeed';

test('Creating, viewing, and filtering tasks sends no task data to a backend API', {
  tag: ['@FEAT-002', '@FAC-004'],
}, async ({ page }) => {
  const { profiles: [profile], createdTask, tasks } = localTaskCreationScenario('FAC-004');
  const taskRequests = observeTaskRequests(page, tasks);

  await test.step("Given the employee's browser profile has saved tasks with distinct details", async () => {
    await prepareStorageProfile(page, profile);
  });

  await test.step('When the employee creates a task, views the task list, and switches between Active, Completed, and All', async () => {
    await page.goto('/');
    await createTaskFromForm(page, createdTask);
    const expectedTasks = [...profile.tasks, createdTask];
    await expectVisibleTasks(page, expectedTasks);
    await switchTaskFilters(page, expectedTasks);
  });

  await test.step('Then none of those actions sends any task data to a backend API', async () => {
    expect(taskRequests).toEqual([]);
  });
});
