import { expect, test } from '@playwright/test';

import {
  expectVisibleTasks,
  localTaskCreationScenario,
  observeStorageWritesOnReload,
  prepareStorageProfile,
  readStorageWrites,
  readStoredCollection,
  switchTaskFilters,
} from '../../support/localPersistenceSeed';
import { createTaskFromForm } from '../../support/taskManagementSeed';

test('Created tasks stay in the current browser profile and viewing does not rewrite them', {
  tag: ['@FEAT-002', '@FAC-005'],
}, async ({ page, browser, baseURL }) => {
  const { profiles: [currentProfile, emptyProfile], createdTask } = localTaskCreationScenario('FAC-005');
  const separateContext = await browser.newContext({ baseURL });

  try {
    const separatePage = await separateContext.newPage();
    await test.step("Given the employee's current browser profile has saved tasks and a separate browser profile has none", async () => {
      await prepareStorageProfile(page, currentProfile);
      await prepareStorageProfile(separatePage, emptyProfile);
      await page.goto('/');
      await expectVisibleTasks(page, currentProfile.tasks);
    });

    await test.step('When the employee creates a task in the current browser profile', async () => {
      await createTaskFromForm(page, createdTask);
    });

    const beforeViewing = await test.step("Then the task is saved only in the current browser profile's existing local task storage", async () => {
      const stored = await readStoredCollection(page);
      expect(JSON.parse(stored ?? 'null')).toEqual(expect.arrayContaining([expect.objectContaining(createdTask)]));
      const separateState = await separateContext.storageState();
      const separateTaskStorage = separateState.origins
        .find(({ origin }) => origin === new URL(page.url()).origin)?.localStorage
        .find(({ name }) => name === emptyProfile.storageKey)?.value;
      expect(JSON.parse(separateTaskStorage ?? '[]')).toEqual([]);
      return stored;
    });

    await test.step('When the employee refreshes the page to view the list and switches between Active, Completed, and All', async () => {
      const expectedTasks = [...currentProfile.tasks, createdTask];
      await observeStorageWritesOnReload(page);
      await page.reload();
      await expectVisibleTasks(page, expectedTasks);
      await switchTaskFilters(page, expectedTasks);
    });

    await test.step('Then viewing the list and changing filters make no writes to local task storage', async () => {
      expect(await readStorageWrites(page)).toEqual([]);
    });

    await test.step('And the stored task collection remains unchanged', async () => {
      expect(await readStoredCollection(page)).toBe(beforeViewing);
    });

    await test.step('And the separate browser profile still has no saved tasks when the employee opens the list there', async () => {
      await separatePage.goto('/');
      await expect(separatePage.getByText('No tasks saved yet.', { exact: true })).toBeVisible();
      await expectVisibleTasks(separatePage, []);
      expect(JSON.parse((await readStoredCollection(separatePage)) ?? '[]')).toEqual([]);
    });
  } finally {
    await separateContext.close();
  }
});
