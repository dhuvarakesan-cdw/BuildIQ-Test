import { expect, test } from '@playwright/test';

import {
  createLocalTask,
  loadLocalPersistenceSeed,
  openAppWithLocalTasks,
  readLocalTaskStorage,
} from '../../support/localPersistenceSeed';
import { taskCard, type SeedTask } from '../../support/taskManagementSeed';

test('Previously saved and newly created tasks survive a reload', {
  tag: ['@FEAT-002', '@FAC-001'],
}, async ({ page }) => {
  const { createExamples, referenceDate } = loadLocalPersistenceSeed();
  const { title, description, dueDate, priority, completed } = createExamples.refreshCreatedTask;
  const taskInput = { title, description, dueDate, priority, completed };

  const savedTasks = await test.step('Open the app with previously saved tasks', async () => {
    const records = await openAppWithLocalTasks(page, 'context-current-profile');

    for (const task of records) {
      await expect(taskCard(page, task.title)).toBeVisible();
    }
    await expect(taskCard(page, title)).toHaveCount(0);
    return records;
  });

  const storedTasks = await test.step('Create a task and verify the saved collection', async () => {
    await createLocalTask(page, taskInput);

    const records = JSON.parse((await readLocalTaskStorage(page)) ?? 'null') as SeedTask[];
    expect(records).toHaveLength(savedTasks.length + 1);
    expect(records.find((task) => task.title === title)).toEqual({
      ...taskInput,
      id: expect.stringMatching(/\S/),
      createdAt: `${referenceDate}T12:00:00.000Z`,
    });
    expect(new Set(records.map((task) => task.id)).size).toBe(records.length);
    expect(records.filter((task) => task.title !== title)).toEqual(savedTasks);
    return records;
  });

  await test.step('Reload and verify every stored field and displayed status', async () => {
    await page.reload();

    for (const task of storedTasks) {
      const card = taskCard(page, task.title);
      const priorityLabel = task.priority[0].toUpperCase() + task.priority.slice(1);
      await expect(card).toBeVisible();
      await expect(card.getByText(task.description || 'No description', { exact: true }))
        .toBeVisible();
      await expect(card.getByText(task.dueDate || 'No due date', { exact: true })).toBeVisible();
      await expect(card.getByText(priorityLabel, { exact: true })).toBeVisible();
      await expect(card.getByText(task.completed ? /^Completed$/ : /^Active(?: overdue)?$/))
        .toBeVisible();
    }
    expect(JSON.parse((await readLocalTaskStorage(page)) ?? 'null')).toEqual(storedTasks);
  });
});
