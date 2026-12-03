import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import {
  chooseFilter,
  filterButton,
  loadTaskManagementSeed,
  seedScenarioTasks,
  submitTaskForm,
  taskCard,
} from '../../support/taskManagementSeed';

async function expectUsableLayout(page: Page, title: string): Promise<void> {
  const titleInput = page.getByLabel('Title', { exact: true });
  const saveButton = page.getByRole('button', { name: 'Save task', exact: true });
  const savedList = page.getByRole('list', { name: 'Saved tasks' });
  const filters = (['All', 'Active', 'Completed'] as const).map((filter) => filterButton(page, filter));
  const card = taskCard(page, title);
  const edit = card.getByRole('button', { name: `Edit ${title}`, exact: true });

  await expect(titleInput).toBeEditable();
  await expect(saveButton).toBeEnabled();
  await expect(card).toBeVisible();
  await expect(edit).toBeEnabled();
  for (const filter of filters) {
    await expect(filter).toBeEnabled();
  }
  for (const element of [titleInput, saveButton, savedList, edit, ...filters]) {
    await expect(element).toBeVisible();
    await expect.poll(() => element.evaluate((node) => {
      const { left, right } = node.getBoundingClientRect();
      return left >= 0 && right <= document.documentElement.clientWidth;
    })).toBe(true);
  }
  await expect.poll(() => page.evaluate(() => {
    const root = document.scrollingElement ?? document.documentElement;
    return root.scrollWidth - root.clientWidth;
  })).toBeLessThanOrEqual(0);
}

test('Use task management on desktop and mobile viewports', { tag: ['@FEAT-001', '@FAC-010'] }, async ({ page, context }) => {
  const { viewports, createExamples } = loadTaskManagementSeed();
  const task = createExamples.noDueDateTask;

  async function openAtViewport(targetPage: Page, name: string): Promise<void> {
    const viewport = viewports.find((entry) => entry.name === name);
    if (!viewport) {
      throw new Error(`Missing ${name} viewport in task management seed`);
    }
    await targetPage.setViewportSize({ width: viewport.width, height: viewport.height });
    await seedScenarioTasks(targetPage, 'FAC-010');
  }

  async function createAndFilter(targetPage: Page): Promise<void> {
    await submitTaskForm(targetPage, task);
    const card = taskCard(targetPage, task.title);
    await expect(card).toBeVisible();
    await chooseFilter(targetPage, 'Active');
    await expect(card).toBeVisible();
    await chooseFilter(targetPage, 'Completed');
    await expect(card).not.toBeVisible();
    await chooseFilter(targetPage, 'All');
  }

  await test.step('Given an employee opens the task list in a desktop-width browser', async () => {
    await openAtViewport(page, 'Desktop');
  });

  await test.step('When the employee creates a task, views it in the list, and switches filters', async () => {
    await createAndFilter(page);
  });

  await test.step('Then the form, list, and filters remain usable without horizontal scrolling', async () => {
    await expectUsableLayout(page, task.title);
  });

  const mobilePage = await test.step('Given the employee opens the task list in a mobile-width browser', async () => {
    const mobile = await context.newPage();
    await openAtViewport(mobile, 'Mobile');
    return mobile;
  });

  await test.step('When the employee creates a task, views it in the list, and switches filters', async () => {
    await createAndFilter(mobilePage);
  });

  await test.step('Then the form, list, and filters remain usable without horizontal scrolling', async () => {
    await expectUsableLayout(mobilePage, task.title);
  });
});
