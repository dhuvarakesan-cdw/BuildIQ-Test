import { expect, test, type Request } from '@playwright/test';

import {
  expectTaskList,
  persistenceScenario,
  prepareProfile,
  taskToCreate,
  viewAndSwitchFilters,
} from '../../support/localPersistenceSeed';
import { createTaskFromForm } from '../../support/taskManagementSeed';

test('Creating, viewing, and filtering tasks does not send task data to a server', {
  tag: ['@FEAT-002', '@FAC-004'],
}, async ({ page, context }) => {
  const { profiles: [profile], tasks, networkMonitoring } = persistenceScenario('FAC-004');
  const newTask = taskToCreate(tasks, profile.tasks);
  const taskValues = tasks.flatMap(({ id, title, description }) => [id, title, description]).filter(Boolean);
  const taskRequests: string[] = [];

  function recordTaskRequest(request: Request): void {
    const url = new URL(request.url());
    const body = request.postData() ?? '';
    const form = new URLSearchParams(body);
    const payloads = [body, ...url.searchParams.values(), ...form.values()];
    const isTaskEndpoint = networkMonitoring.blockedApiPatterns.some((pattern) => (
      url.pathname === pattern || url.pathname.startsWith(`${pattern}/`)
    ));
    const hasTaskValue = taskValues.some((value) => (
      url.pathname.includes(encodeURIComponent(value))
      || payloads.some((payload) => payload.includes(value))
    ));
    const taskFieldCount = networkMonitoring.forbiddenTaskFields.filter((field) => (
      url.searchParams.has(field) || form.has(field) || new RegExp(`"${field}"\\s*:`).test(body)
    )).length;

    if (isTaskEndpoint || hasTaskValue || taskFieldCount >= 2) {
      taskRequests.push(`${request.method()} ${request.url()}`);
    }
  }

  await test.step('Given an employee has active and completed tasks in the current browser profile', async () => {
    await prepareProfile(page, profile);
    await page.goto('/');
    await expectTaskList(page, profile.tasks);
  });

  await test.step('When the employee creates a task with details distinct from the saved tasks', async () => {
    context.on('request', recordTaskRequest);
    await createTaskFromForm(page, newTask);
  });

  await test.step('And the employee views the task list and switches between Active, Completed, and All', async () => {
    await viewAndSwitchFilters(page, tasks);
  });

  await test.step('Then no task data is sent to a backend API during those actions', async () => {
    expect(taskRequests).toEqual([]);
  });
});
