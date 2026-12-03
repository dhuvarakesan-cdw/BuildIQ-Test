import { expect, test, type Request } from '@playwright/test';

import {
  expectTaskList,
  persistenceScenario,
  prepareProfile,
  taskToCreate,
  viewAndSwitchFilters,
} from '../../support/localPersistenceSeed';
import { editButton, expectSavedDraft, fillEditDraft, taskEditor } from '../../support/taskEditor';
import { createTaskFromForm, expectTaskDetails, taskCard } from '../../support/taskManagementSeed';

test('Creating, viewing, filtering, and editing tasks does not send task data to a server', {
  tag: ['@FEAT-002', '@FAC-004'],
}, async ({ page, context, baseURL }) => {
  const { profiles: [profile], tasks, networkMonitoring } = persistenceScenario('FAC-004');
  const newTask = taskToCreate(tasks, profile.tasks);
  const [originalTask] = profile.tasks;
  const canceledDraft = {
    title: 'Privacy canary: canceled title',
    description: 'Privacy canary: canceled description',
  };
  const rejectedDraft = {
    title: 'Privacy canary: rejected title',
    description: 'Privacy canary: rejected description',
  };
  const savedDraft = {
    title: 'Privacy canary: saved title',
    description: 'Privacy canary: saved description',
  };
  const editor = taskEditor(page);
  const taskValues = [
    ...tasks.flatMap(({ id, title, description }) => [id, title, description]),
    ...[canceledDraft, rejectedDraft, savedDraft].flatMap(({ title, description }) => (
      [title, description]
    )),
  ].filter(Boolean);
  const appOrigin = new URL('/', baseURL).origin;
  const staticResourceTypes = new Set(['script', 'stylesheet', 'font', 'image']);
  const startupAssets = new Set<string>();
  const taskRequests: string[] = [];
  let loadingProfile = true;

  function recordTaskRequest(request: Request): void {
    const url = new URL(request.url());
    const body = request.postData() ?? '';
    const isStaticAsset = url.origin === appOrigin && request.method() === 'GET' && !body
      && staticResourceTypes.has(request.resourceType());

    if (loadingProfile) {
      if (isStaticAsset) {
        startupAssets.add(url.href);
      }
      return;
    }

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

    if (isTaskEndpoint || hasTaskValue || taskFieldCount >= 2
      || !isStaticAsset || !startupAssets.has(url.href)) {
      taskRequests.push(`${request.method()} ${request.url()}`);
    }
  }

  await test.step('Given an employee has active and completed tasks in the current browser profile', async () => {
    await prepareProfile(page, profile);
    context.on('request', recordTaskRequest);
    await page.goto('/');
    loadingProfile = false;
    await expectTaskList(page, profile.tasks);
  });

  await test.step('When the employee creates a task with details distinct from the saved tasks', async () => {
    await createTaskFromForm(page, newTask);
  });

  await test.step('And the employee views the task list and switches between Active, Completed, and All', async () => {
    await viewAndSwitchFilters(page, tasks);
  });

  await test.step('And the employee cancels an edit without changing the saved task', async () => {
    await editButton(page, originalTask.title).click();
    await fillEditDraft(editor, canceledDraft);
    await expect(editor.title).toHaveValue(canceledDraft.title);
    await expect(editor.description).toHaveValue(canceledDraft.description);
    await editor.cancel.click();
    await expect(editor.form).toHaveCount(0);
    await expectTaskDetails(page, originalTask);
    await expect(taskCard(page, canceledDraft.title)).toHaveCount(0);
  });

  await test.step('And a rejected local Save keeps the reopened editor and the original task', async () => {
    await editButton(page, originalTask.title).click();
    await expectSavedDraft(editor, originalTask);
    await page.evaluate((storageKey) => {
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === window.localStorage && key === storageKey) {
          Storage.prototype.setItem = originalSetItem;
          throw new DOMException('Task storage write rejected', 'QuotaExceededError');
        }
        originalSetItem.call(this, key, value);
      };
    }, profile.storageKey);

    await fillEditDraft(editor, rejectedDraft);
    await editor.save.click();
    await expect(editor.form.getByRole('alert')).toHaveText(/could not save the task edit/i);
    await expect(editor.title).toHaveValue(rejectedDraft.title);
    await expect(editor.description).toHaveValue(rejectedDraft.description);
    await expectTaskDetails(page, originalTask);
    await expect(taskCard(page, rejectedDraft.title)).toHaveCount(0);
  });

  await test.step('And a valid Save replaces the original task without adding a copy', async () => {
    const updatedTask = { ...originalTask, ...savedDraft };
    await fillEditDraft(editor, savedDraft);
    await editor.save.click();
    await expect(editor.form).toHaveCount(0);
    await expectTaskDetails(page, updatedTask);
    await expect(taskCard(page, originalTask.title)).toHaveCount(0);
    await expectTaskList(page, tasks.map((task) => (task.id === updatedTask.id ? updatedTask : task)));
  });

  await test.step('Then no task data is sent over the network during those actions', async () => {
    expect(taskRequests).toEqual([]);
  });
});
