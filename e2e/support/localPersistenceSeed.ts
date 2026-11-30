import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

import { chooseFilter, filterButton, taskCard, type SeedTask } from './taskManagementSeed';

type TaskDetails = Omit<SeedTask, 'id' | 'createdAt'>;
type StorageProfile = { id: string; storageKey: string; taskIds: string[] };
type LocalPersistenceSeed = {
  storageKey: string;
  referenceDate: string;
  tasks: SeedTask[];
  storageContexts: StorageProfile[];
  createExamples: Record<string, SeedTask>;
  networkMonitoring: { blockedApiPatterns: string[]; forbiddenTaskFields: string[] };
  scenarios: Record<string, { taskIds: string[]; storageContextIds: string[]; createExampleKey?: string }>;
};

const seed = JSON.parse(readFileSync(
  new URL('../fixtures/feat-002-local-task-persistence.seed.json', import.meta.url),
  'utf8',
)) as LocalPersistenceSeed;

export function localPersistenceScenario(facId: string) {
  const scenario = seed.scenarios[facId];
  const tasks = scenario.taskIds.map((id) => {
    const task = seed.tasks.find((record) => record.id === id);
    if (!task) throw new Error(`Unknown task ${id} for ${facId}`);
    return task;
  });
  const profiles = scenario.storageContextIds.map((id) => {
    const profile = seed.storageContexts.find((record) => record.id === id);
    if (!profile) throw new Error(`Unknown storage profile ${id} for ${facId}`);
    return {
      ...profile,
      tasks: profile.taskIds.map((taskId) => {
        const task = tasks.find((record) => record.id === taskId);
        if (!task) throw new Error(`Task ${taskId} is not mapped to ${facId}`);
        return task;
      }),
    };
  });
  return { tasks, profiles, createExampleKey: scenario.createExampleKey };
}

export function localTaskCreationScenario(facId: string) {
  const scenario = localPersistenceScenario(facId);
  const example = scenario.createExampleKey && seed.createExamples[scenario.createExampleKey];
  if (!example || !scenario.tasks.some(({ id }) => id === example.id)) {
    throw new Error(`Missing mapped create example for ${facId}`);
  }
  const { title, description, dueDate, priority, completed } = example;
  return { ...scenario, createdTask: { title, description, dueDate, priority, completed } };
}

export async function prepareStorageProfile(page: Page, profile: StorageProfile & { tasks: SeedTask[] }) {
  await page.clock.setFixedTime(new Date(`${seed.referenceDate}T12:00:00`));
  if (profile.tasks.length === 0) return;

  await page.addInitScript(({ storageKey, tasks }) => {
    if (window.top !== window) return;
    const marker = `playwright.seeded.${storageKey}`;
    if (sessionStorage.getItem(marker) !== null) return;
    localStorage.setItem(storageKey, JSON.stringify(tasks));
    sessionStorage.setItem(marker, 'true');
  }, { storageKey: profile.storageKey, tasks: profile.tasks });
}

export async function expectVisibleTasks(page: Page, tasks: TaskDetails[]) {
  const list = page.getByRole('list', { name: 'Saved tasks', exact: true });
  await expect(list.getByRole('listitem')).toHaveCount(tasks.length);
  for (const { title } of tasks) {
    await expect(taskCard(page, title).getByRole('heading', { name: title, exact: true })).toBeVisible();
  }
}

export async function switchTaskFilters(page: Page, tasks: TaskDetails[]) {
  const filters = [
    { name: 'Active', tasks: tasks.filter((task) => !task.completed) },
    { name: 'Completed', tasks: tasks.filter((task) => task.completed) },
    { name: 'All', tasks },
  ] as const;
  for (const filter of filters) {
    await chooseFilter(page, filter.name);
    await expect(filterButton(page, filter.name)).toHaveAttribute('aria-pressed', 'true');
    await expectVisibleTasks(page, filter.tasks);
  }
}

export function readStoredCollection(page: Page) {
  return page.evaluate((key) => localStorage.getItem(key), seed.storageKey);
}

export function observeStorageWritesOnReload(page: Page) {
  return page.addInitScript((key) => {
    if (window.top !== window) return;
    const writes: string[] = [];
    const storage = localStorage;
    const { setItem, removeItem, clear } = Storage.prototype;
    Storage.prototype.setItem = function (itemKey, value) {
      if (this === storage && itemKey === key) writes.push('setItem');
      return setItem.call(this, itemKey, value);
    };
    Storage.prototype.removeItem = function (itemKey) {
      if (this === storage && itemKey === key) writes.push('removeItem');
      return removeItem.call(this, itemKey);
    };
    Storage.prototype.clear = function () {
      if (this === storage) writes.push('clear');
      return clear.call(this);
    };
    Object.defineProperty(window, 'playwrightTaskStorageWrites', { value: writes });
  }, seed.storageKey);
}

export function readStorageWrites(page: Page) {
  return page.evaluate(() => (window as Window & { playwrightTaskStorageWrites: string[] }).playwrightTaskStorageWrites);
}

export function observeTaskRequests(page: Page, tasks: SeedTask[]) {
  const { blockedApiPatterns, forbiddenTaskFields } = seed.networkMonitoring;
  const taskValues = tasks.flatMap(({ id, title, description, dueDate }) => [id, title, description, dueDate]).filter(Boolean);
  const taskRequests: string[] = [];

  page.context().on('request', (request) => {
    const url = new URL(request.url());
    const body = request.postData() ?? '';
    const form = new URLSearchParams(body);
    const payloads = [...url.searchParams.values(), ...form.values(), body, ...Object.values(request.headers())];
    const hasTaskValue = taskValues.some((value) => (
      url.pathname.includes(encodeURIComponent(value)) || payloads.some((payload) => payload.includes(value))
    ));
    const hasTaskField = forbiddenTaskFields.some((field) => (
      url.searchParams.has(field) || form.has(field) || new RegExp(`"${field}"\\s*:`).test(body)
    ));
    const isTaskEndpoint = blockedApiPatterns.some((pattern) => (
      url.pathname === pattern || url.pathname.startsWith(`${pattern}/`)
    ));

    if (isTaskEndpoint || hasTaskField || hasTaskValue) {
      taskRequests.push(`${request.method()} ${url.origin}${url.pathname}`);
    }
  });

  return taskRequests;
}
