import { expect, test } from '@playwright/test';

import {
  APP_URL,
  addReferenceDate,
  expectLocalStorageTasks,
  expectTaskUnavailable,
  loadLocalPersistenceSeed,
  openAppWithLocalTasks,
  readLocalTaskStorage,
} from '../../support/localPersistenceSeed';
import { chooseFilter, filterButton, taskCard } from '../../support/taskManagementSeed';

test('Task storage is profile-local and filtering leaves it unchanged', {
  tag: ['@FEAT-002', '@FAC-005'],
}, async ({ page }) => {
  const { storageKey } = loadLocalPersistenceSeed();
  const tasks = await openAppWithLocalTasks(page, 'context-current-profile');
  await page.reload();
  await expectLocalStorageTasks(page, tasks);

  await test.step('Switch filters without writing or changing saved records', async () => {
    const initialStorage = await readLocalTaskStorage(page);
    expect(JSON.parse(initialStorage ?? 'null')).toEqual(tasks);

    const writes = await page.evaluateHandle((key) => {
      const operations: string[] = [];
      const { setItem, removeItem, clear } = Storage.prototype;

      Storage.prototype.setItem = function (entryKey, value) {
        if (this === globalThis.localStorage && entryKey === key) {
          operations.push('setItem');
        }
        setItem.call(this, entryKey, value);
      };
      Storage.prototype.removeItem = function (entryKey) {
        if (this === globalThis.localStorage && entryKey === key) {
          operations.push('removeItem');
        }
        removeItem.call(this, entryKey);
      };
      Storage.prototype.clear = function () {
        if (this === globalThis.localStorage) {
          operations.push('clear');
        }
        clear.call(this);
      };

      return operations;
    }, storageKey);

    for (const filter of ['Active', 'Completed', 'All'] as const) {
      await chooseFilter(page, filter);
      await expect(filterButton(page, filter)).toHaveAttribute('aria-pressed', 'true');

      for (const { title, completed } of tasks) {
        if (filter === 'All' || completed === (filter === 'Completed')) {
          await expect(taskCard(page, title)).toBeVisible();
        } else {
          await expectTaskUnavailable(page, title);
        }
      }

      expect(await readLocalTaskStorage(page)).toBe(initialStorage);
      expect(await writes.jsonValue()).toEqual([]);
    }
  });

  await test.step('Verify that a separate browser profile has no task data', async () => {
    const browser = page.context().browser();
    if (!browser) {
      throw new Error('A browser is required to open an isolated profile');
    }

    const isolatedContext = await browser.newContext();
    try {
      const isolatedPage = await isolatedContext.newPage();
      await addReferenceDate(isolatedPage);
      await isolatedPage.goto(APP_URL);

      await expect(isolatedPage.getByText('No tasks saved yet.')).toBeVisible();
      await expectLocalStorageTasks(isolatedPage, []);
      expect(await readLocalTaskStorage(isolatedPage)).toBeNull();
      await expectLocalStorageTasks(page, tasks);
    } finally {
      await isolatedContext.close();
    }
  });
});
