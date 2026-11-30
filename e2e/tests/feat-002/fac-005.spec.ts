import { expect, test } from '@playwright/test';

import {
  expectTaskList,
  monitorStorageOnNextLoad,
  observedStorageWrites,
  persistenceScenario,
  prepareProfile,
  readLocalTaskStorage,
  taskToCreate,
  viewAndSwitchFilters,
} from '../../support/localPersistenceSeed';
import { createTaskFromForm } from '../../support/taskManagementSeed';

test('Tasks stay in the current profile and viewing or filtering does not write to storage', {
  tag: ['@FEAT-002', '@FAC-005'],
}, async ({ page, browser, baseURL }) => {
  const { profiles: [profile, emptyProfile], tasks } = persistenceScenario('FAC-005');
  const newTask = taskToCreate(tasks, profile.tasks);

  await test.step('Given an employee has active and completed tasks saved in the current browser profile', async () => {
    await prepareProfile(page, profile);
    await page.goto('/');
    await expectTaskList(page, profile.tasks);
  });

  await test.step('When the employee creates another task in that profile', async () => {
    await createTaskFromForm(page, newTask);
  });

  const savedCollection = await test.step("Then the new task is saved alongside the existing tasks in the profile's usual browser storage", async () => {
    const expectedRecords = [
      ...profile.tasks,
      {
        ...newTask,
        id: expect.stringMatching(/\S/),
        createdAt: expect.stringMatching(/\S/),
      },
    ];
    let snapshot: string | null = null;
    await expect.poll(async () => {
      snapshot = await readLocalTaskStorage(page);
      return JSON.parse(snapshot ?? 'null');
    }).toEqual(expect.arrayContaining(expectedRecords));
    expect(JSON.parse(snapshot ?? 'null')).toHaveLength(expectedRecords.length);
    return snapshot;
  });

  await test.step('When the employee refreshes the page, views the task list, and switches filters', async () => {
    await monitorStorageOnNextLoad(page);
    await page.reload();
    await viewAndSwitchFilters(page, tasks);
  });

  await test.step('Then viewing and filtering do not write to browser storage or change the saved collection', async () => {
    expect(await observedStorageWrites(page)).toEqual([]);
    expect(await readLocalTaskStorage(page)).toBe(savedCollection);
  });

  const emptyContext = await browser.newContext({ baseURL });
  try {
    const emptyPage = await emptyContext.newPage();
    await test.step('When the employee opens the task list in a separate profile with no saved tasks', async () => {
      await prepareProfile(emptyPage, emptyProfile);
      await emptyPage.goto('/');
    });

    await test.step("Then that profile's list is empty and the original profile still has all its saved tasks", async () => {
      await expect(emptyPage.getByText('No tasks saved yet.', { exact: true })).toBeVisible();
      await expectTaskList(emptyPage, emptyProfile.tasks);
      expect(await readLocalTaskStorage(emptyPage)).toBeNull();
      await expectTaskList(page, tasks);
      expect(await readLocalTaskStorage(page)).toBe(savedCollection);
    });
  } finally {
    await emptyContext.close();
  }
});
