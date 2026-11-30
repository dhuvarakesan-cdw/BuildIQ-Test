import { expect, test } from '@playwright/test';

import {
  APP_URL,
  addReferenceDate,
  expectLocalStorageTasks,
  expectTaskUnavailable,
  loadLocalPersistenceSeed,
  localPersistenceScenario,
  openAppWithLocalTasks,
  readLocalStorageTasks,
} from '../../support/localPersistenceSeed';
import { chooseFilter, expectTaskDetails, filterButton } from '../../support/taskManagementSeed';

test('Task data stays in the current browser profile and filtering does not write it', {
  tag: ['@FEAT-002', '@FAC-005'],
}, async ({ page, browser }) => {
  const { storageKey } = loadLocalPersistenceSeed();
  const { storageContextIds: [contextId] } = localPersistenceScenario('FAC-005');

  const currentProfileTasks = await test.step('Given the current profile has saved tasks', () => (
    openAppWithLocalTasks(page, contextId)
  ));

  await test.step('When the visitor refreshes, the current profile keeps its local tasks', async () => {
    await page.reload();
    for (const task of currentProfileTasks) {
      await expectTaskDetails(page, task);
    }
    expect(await readLocalStorageTasks(page)).toEqual(currentProfileTasks);
  });

  await test.step('Then selecting filters changes the view without writing task storage', async () => {
    const storageProbe = await page.evaluateHandle((key) => {
      const storage = globalThis.localStorage;
      const before = storage.getItem(key);
      const writes: string[] = [];
      const { setItem, removeItem, clear } = Storage.prototype;

      Storage.prototype.setItem = function setStorageItem(itemKey, value) {
        if (this === storage && itemKey === key) {
          writes.push('setItem');
        }
        return setItem.call(this, itemKey, value);
      };
      Storage.prototype.removeItem = function removeStorageItem(itemKey) {
        if (this === storage && itemKey === key) {
          writes.push('removeItem');
        }
        return removeItem.call(this, itemKey);
      };
      Storage.prototype.clear = function clearStorage() {
        if (this === storage) {
          writes.push('clear');
        }
        return clear.call(this);
      };

      return () => ({ before, after: storage.getItem(key), writes });
    }, storageKey);

    const filters = [
      { name: 'Active', tasks: currentProfileTasks.filter((task) => !task.completed) },
      { name: 'Completed', tasks: currentProfileTasks.filter((task) => task.completed) },
      { name: 'All', tasks: currentProfileTasks },
    ] as const;
    const visibleTasks = page.getByRole('list', { name: 'Saved tasks' }).getByRole('listitem');

    for (const { name, tasks } of filters) {
      await chooseFilter(page, name);
      await expect(filterButton(page, name)).toHaveAttribute('aria-pressed', 'true');
      await expect(visibleTasks).toHaveCount(tasks.length);
      for (const task of tasks) {
        await expectTaskDetails(page, task);
      }

      const { before, after, writes } = await storageProbe.evaluate((read) => read());
      expect(after).toBe(before);
      expect(writes).toEqual([]);
    }
    await storageProbe.dispose();
  });

  await test.step('And an isolated browser profile does not receive the saved tasks', async () => {
    const isolatedContext = await browser.newContext();
    try {
      const isolatedPage = await isolatedContext.newPage();
      await addReferenceDate(isolatedPage);
      await isolatedPage.goto(APP_URL);
      await expect(isolatedPage.getByText('No tasks saved yet.')).toBeVisible();

      for (const task of currentProfileTasks) {
        await expectTaskUnavailable(isolatedPage, task.title);
      }
      await expectLocalStorageTasks(page, currentProfileTasks);
      await expectLocalStorageTasks(isolatedPage, []);
    } finally {
      await isolatedContext.close();
    }
  });
});
