import { expect, test } from '@playwright/test';

import {
  APP_URL,
  createLocalTask,
  loadLocalPersistenceSeed,
  localTaskById,
  openAppWithLocalTasks,
} from '../../support/localPersistenceSeed';
import { chooseFilter, taskCard } from '../../support/taskManagementSeed';

const staticResourceTypes = new Set(['document', 'script', 'stylesheet', 'image', 'font', 'media']);

test('Creating, viewing, and filtering tasks sends no task data over the network', {
  tag: ['@FEAT-002', '@FAC-004'],
}, async ({ page }) => {
  const { createExamples, networkMonitoring, tasks } = loadLocalPersistenceSeed();
  const createdTask = createExamples.refreshCreatedTask;
  const viewedTask = localTaskById('task-local-budget-review');
  const appOrigin = new URL(APP_URL).origin;
  const unexpectedRequests: string[] = [];
  const taskValues = [...tasks, createdTask].flatMap(({ id, title, description, dueDate, createdAt }) => (
    [id, title, description, dueDate, createdAt].filter(Boolean)
  ));

  await test.step('Start monitoring requests before opening the task list', async () => {
    page.on('request', (request) => {
      const url = new URL(request.url());
      const { pathname, searchParams } = url;
      const isTaskEndpoint = networkMonitoring.blockedApiPatterns.some(
        (pattern) => pathname === pattern || pathname.startsWith(`${pattern}/`),
      );
      const hasTaskQuery = networkMonitoring.forbiddenTaskFields.some(
        (field) => searchParams.has(field),
      );
      const queryValues = Array.from(searchParams.values());
      const hasTaskValue = taskValues.some((value) => (
        pathname.includes(encodeURIComponent(value))
        || queryValues.some((queryValue) => queryValue.includes(value))
      ));
      const isStaticRequest = url.origin === appOrigin
        && staticResourceTypes.has(request.resourceType())
        && ['GET', 'HEAD'].includes(request.method())
        && request.postData() === null;

      if (isTaskEndpoint || hasTaskQuery || hasTaskValue || !isStaticRequest) {
        unexpectedRequests.push(`${request.method()} ${request.url()}`);
      }
    });
  });

  await test.step('Create, view, and filter local tasks', async () => {
    await openAppWithLocalTasks(page, 'context-current-profile');
    await createLocalTask(page, createdTask);
    const viewedCard = taskCard(page, viewedTask.title);
    await expect(viewedCard)
      .toContainText(viewedTask.description || 'No description');

    for (const filter of ['Active', 'Completed', 'All'] as const) {
      await chooseFilter(page, filter);
      const feedback = `Showing ${filter.toLowerCase()} tasks.`;
      await expect(page.getByRole('status').filter({ hasText: feedback })).toBeVisible();
    }
  });

  await test.step('Verify that only static app requests were made', async () => {
    expect(unexpectedRequests).toEqual([]);
  });
});
