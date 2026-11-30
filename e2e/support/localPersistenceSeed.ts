import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

import { chooseFilter, filterButton, taskCard, type SeedTask } from './taskManagementSeed';

type Criterion = 'FAC-001' | 'FAC-003' | 'FAC-004' | 'FAC-005';

type LocalPersistenceSeed = {
  storageKey: string;
  referenceDate: string;
  tasks: SeedTask[];
  storageContexts: { id: string; storageKey: string; taskIds: string[] }[];
  networkMonitoring: { blockedApiPatterns: string[]; forbiddenTaskFields: string[] };
  scenarios: Record<Criterion, { taskIds: string[]; storageContextIds: string[] }>;
};

const seed = JSON.parse(readFileSync(
  new URL('../fixtures/feat-002-local-task-persistence.seed.json', import.meta.url),
  'utf8',
)) as LocalPersistenceSeed;

export function persistenceScenario(criterion: Criterion) {
  const scenario = seed.scenarios[criterion];
  const tasks = scenario.taskIds.map((id) => {
    const task = seed.tasks.find((record) => record.id === id);
    if (!task) throw new Error(`Missing task ${id} in ${criterion} seed`);
    return task;
  });
  const profiles = scenario.storageContextIds.map((id) => {
    const profile = seed.storageContexts.find((record) => record.id === id);
    if (!profile) throw new Error(`Missing browser profile ${id} in ${criterion} seed`);
    return {
      storageKey: profile.storageKey,
      tasks: profile.taskIds.map((taskId) => {
        const task = tasks.find((record) => record.id === taskId);
        if (!task) throw new Error(`Profile ${id} uses task ${taskId} not linked to ${criterion}`);
        return task;
      }),
    };
  });

  return { profiles, tasks, networkMonitoring: seed.networkMonitoring };
}

export function taskToCreate(tasks: SeedTask[], savedTasks: SeedTask[]): SeedTask {
  const additions = tasks.filter((task) => !savedTasks.some((saved) => saved.id === task.id));
  if (additions.length !== 1) throw new Error('Expected exactly one task to create in the seed');
  return additions[0];
}

export async function prepareProfile(
  page: Page,
  profile: { storageKey: string; tasks: SeedTask[] },
): Promise<void> {
  await page.clock.setFixedTime(new Date(`${seed.referenceDate}T12:00:00.000Z`));
  if (profile.tasks.length === 0) return;

  await page.addInitScript(({ storageKey, tasks }) => {
    if (window.top !== window) return;
    const marker = `e2e:initial-seed:${storageKey}`;
    if (sessionStorage.getItem(marker) === null) {
      localStorage.setItem(storageKey, JSON.stringify(tasks));
      sessionStorage.setItem(marker, 'true');
    }
  }, profile);
}

export async function expectTaskList(page: Page, tasks: SeedTask[]): Promise<void> {
  const list = page.getByRole('list', { name: 'Saved tasks', exact: true });
  await expect(list.getByRole('listitem')).toHaveCount(tasks.length);
  for (const task of tasks) {
    await expect(taskCard(page, task.title)).toBeVisible();
  }
}

export async function viewAndSwitchFilters(page: Page, tasks: SeedTask[]): Promise<void> {
  await expectTaskList(page, tasks);
  for (const filter of ['Active', 'Completed', 'All'] as const) {
    await chooseFilter(page, filter);
    await expect(filterButton(page, filter)).toHaveAttribute('aria-pressed', 'true');
    await expectTaskList(page, tasks.filter((task) => (
      filter === 'All' || task.completed === (filter === 'Completed')
    )));
  }
}

export async function readLocalTaskStorage(page: Page): Promise<string | null> {
  return page.evaluate((key) => localStorage.getItem(key), seed.storageKey);
}

type ObservedStorage = Window & { e2eStorageWrites: string[] };

export async function monitorStorageOnNextLoad(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const writes: string[] = [];
    Object.defineProperty(window, 'e2eStorageWrites', { value: writes });
    const { setItem, removeItem, clear } = Storage.prototype;

    Storage.prototype.setItem = function (key, value) {
      writes.push(`setItem(${key})`);
      return setItem.call(this, key, value);
    };
    Storage.prototype.removeItem = function (key) {
      writes.push(`removeItem(${key})`);
      return removeItem.call(this, key);
    };
    Storage.prototype.clear = function () {
      writes.push('clear()');
      return clear.call(this);
    };
  });
}

export async function observedStorageWrites(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as ObservedStorage).e2eStorageWrites);
}
