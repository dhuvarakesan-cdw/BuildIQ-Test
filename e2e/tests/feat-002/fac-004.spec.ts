import { expect, test } from '@playwright/test';

import {
  APP_URL,
  createLocalTask,
  loadLocalPersistenceSeed,
  localPersistenceScenario,
  openAppWithLocalTasks,
} from '../../support/localPersistenceSeed';
import { chooseFilter, expectTaskDetails, filterButton } from '../../support/taskManagementSeed';

const staticResourceTypes = new Set(['document', 'script', 'stylesheet', 'image', 'font', 'media']);

test('Creating, viewing, and filtering tasks sends no task data to a backend', {
  tag: ['@FEAT-002', '@FAC-004'],
}, async ({ page }) => {
  const { createExamples, networkMonitoring, tasks } = loadLocalPersistenceSeed();
  const { storageContextIds: [contextId] } = localPersistenceScenario('FAC-004');
  const createdTask = createExamples.refreshCreatedTask;
  const taskDataRequests: string[] = [];
  const appUrl = new URL(APP_URL);

  await test.step('Given network monitoring is active before the app opens', async () => {
    const taskValues = [...tasks, createdTask]
      .flatMap(({ title, description, dueDate }) => [title, description, dueDate])
      .filter(Boolean);

    page.context().on('request', (request) => {
      const url = new URL(request.url());
      const isBackendTaskEndpoint = networkMonitoring.blockedApiPatterns.some(
        (pattern) => url.pathname === pattern || url.pathname.startsWith(`${pattern}/`),
      );
      const hasTaskFields = networkMonitoring.forbiddenTaskFields.some(
        (field) => url.searchParams.has(field),
      );
      const queryValues = Array.from(url.searchParams.values());
      const hasTaskValues = taskValues.some((value) => (
        url.pathname.includes(encodeURIComponent(value))
        || queryValues.some((param) => param.includes(value))
      ));
      const resourceType = request.resourceType();
      const isFaviconRequest = resourceType === 'other' && url.pathname === '/favicon.ico';
      const isStaticRequest = url.origin === appUrl.origin
        && request.method() === 'GET'
        && request.postData() === null
        && (staticResourceTypes.has(resourceType) || isFaviconRequest);

      if (!isStaticRequest || isBackendTaskEndpoint || hasTaskFields || hasTaskValues) {
        taskDataRequests.push(`${request.method()} ${request.url()}`);
      }
    });
  });

  await test.step('When a visitor creates, views, and filters local tasks', async () => {
    const savedTasks = await openAppWithLocalTasks(page, contextId);

    await createLocalTask(page, createdTask);
    for (const task of [...savedTasks, createdTask]) {
      await expectTaskDetails(page, task);
    }

    for (const filter of ['Active', 'Completed', 'All'] as const) {
      await chooseFilter(page, filter);
      await expect(filterButton(page, filter)).toHaveAttribute('aria-pressed', 'true');
    }
  });

  await test.step('Then the task remains available after reload without any backend requests', async () => {
    await page.reload();
    await expectTaskDetails(page, createdTask);
    expect(taskDataRequests).toEqual([]);
  });
});
