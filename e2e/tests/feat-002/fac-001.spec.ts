import { expect, test } from '@playwright/test';

import {
  createLocalTask,
  expectTaskUnavailable,
  loadLocalPersistenceSeed,
  localPersistenceScenario,
  openAppWithLocalTasks,
  readLocalStorageTasks,
} from '../../support/localPersistenceSeed';
import { expectTaskDetails } from '../../support/taskManagementSeed';

test('New and previously saved tasks keep all fields after refresh', {
  tag: ['@FEAT-002', '@FAC-001'],
}, async ({ page }) => {
  const { createExamples, referenceDate } = loadLocalPersistenceSeed();
  const { storageContextIds: [contextId] } = localPersistenceScenario('FAC-001');
  const { title, description, dueDate, priority, completed } = createExamples.refreshCreatedTask;
  const formTask = { title, description, dueDate, priority, completed };

  const savedTasks = await test.step('Given the current browser profile has saved tasks', async () => {
    const tasks = await openAppWithLocalTasks(page, contextId);

    expect(tasks.length).toBeGreaterThan(0);
    for (const task of tasks) {
      await expectTaskDetails(page, task);
    }
    await expectTaskUnavailable(page, title);
    return tasks;
  });

  const storedTasks = await test.step('When a visitor creates a task and refreshes the page', async () => {
    await createLocalTask(page, formTask);
    const beforeRefresh = await readLocalStorageTasks(page);
    const createdTask = beforeRefresh.at(-1);

    expect(beforeRefresh).toEqual([...savedTasks, createdTask]);
    expect(createdTask).toEqual({
      ...formTask,
      id: expect.stringMatching(/\S/),
      createdAt: `${referenceDate}T12:00:00.000Z`,
    });
    expect(savedTasks.map((task) => task.id)).not.toContain(createdTask?.id);
    await page.reload();
    return beforeRefresh;
  });

  await test.step('Then every task retains its fields and status in the list and storage', async () => {
    const taskList = page.getByRole('list', { name: 'Saved tasks' });
    await expect(taskList.getByRole('listitem')).toHaveCount(storedTasks.length);
    for (const task of storedTasks) {
      await expectTaskDetails(page, task);
    }
    expect(await readLocalStorageTasks(page)).toEqual(storedTasks);
  });
});
