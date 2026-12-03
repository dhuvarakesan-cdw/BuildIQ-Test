import { expect, test, type Page } from '@playwright/test';
import { observeNonStaticRequests, seedLocalStorage, storedEnvelope } from '../../support/browser-observations';
import { scenarioSeed, type StorageSeed, type TaskRecord } from '../../support/foundation-seed';

function taskAction(page: Page, title: string, action: 'Edit' | 'Delete') {
  const task = page.getByRole('listitem').or(page.getByRole('article')).or(page.getByRole('row'))
    .filter({ hasText: title });
  return task.getByRole('button', { name: new RegExp(`^${action}\\b`, 'i') });
}

test('Task CRUD remains browser-only with no accounts or sync', { tag: ['@FEAT-000', '@FAC-004'] }, async ({ page, context, baseURL }) => {
  const seed = scenarioSeed('FAC-004');
  const constraints = await test.step('Given seed record REC-FEAT-000-BROWSER-ONLY-CONSTRAINTS', async () => {
    return seed.record<{ storageId: string; disallowedCapabilities: string[] }>(
      'REC-FEAT-000-BROWSER-ONLY-CONSTRAINTS', 'scenario-context',
    );
  });

  const envelope = await test.step('And localStorage envelope ENV-FEAT-000-TASKS-V1', async () => {
    const envelope = seed.record<StorageSeed>('ENV-FEAT-000-TASKS-V1', 'localStorage-envelope');
    const storage = seed.reference<{ key: string }>(constraints.storageId, 'browser-storage');
    expect(envelope.storageKey).toBe(storage.key);
    await seedLocalStorage(page, envelope);
    return envelope;
  });

  const appOrigin = new URL(baseURL!).origin;
  const initialRequests = observeNonStaticRequests(page, appOrigin);
  const { taskPage, taskRequests, created, updated, updatedTitle } = await test.step(
    'When the user creates, views, updates, or deletes personal tasks', async () => {
      const title = 'Plan the next browser-local task';
      const updatedTitle = `${title} (revised)`;
      const dueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const readTask = async (taskPage: Page, matches: (task: TaskRecord) => boolean) => (
        await storedEnvelope(taskPage, envelope.storageKey)
      )?.tasks.find(matches);

      await page.goto('/');
      await page.getByRole('link', { name: 'Create task', exact: true }).click();
      const titleField = page.getByRole('textbox', { name: /title|task name/i });
      await expect(titleField, 'The create-task entry point should expose a task title field').toBeVisible();
      await titleField.fill(title);
      await page.getByRole('textbox', { name: /description/i }).fill('Keep this task on this device.');
      await page.getByLabel(/due date/i).fill(dueDate);
      await page.getByRole('button', { name: /^(create|add|save)( task)?$/i }).click();
      await expect.poll(async () => (await readTask(page, (task) => task.title === title))?.id).toBeTruthy();
      const created = (await readTask(page, (task) => task.title === title))!;

      const taskPage = await context.newPage();
      const taskRequests = observeNonStaticRequests(taskPage, appOrigin);
      await taskPage.goto('/');
      await expect(taskPage.getByText(title, { exact: true })).toBeVisible();

      await taskAction(taskPage, title, 'Edit').click();
      await taskPage.getByRole('textbox', { name: /title|task name/i }).fill(updatedTitle);
      await taskPage.getByRole('button', { name: /^(save( changes| task)?|update( task)?)$/i }).click();
      await expect.poll(async () => (await readTask(taskPage, (task) => task.id === created.id))?.title).toBe(updatedTitle);
      const updated = (await readTask(taskPage, (task) => task.id === created.id))!;
      await expect(taskPage.getByText(updatedTitle, { exact: true })).toBeVisible();

      taskPage.once('dialog', (dialog) => dialog.accept());
      await taskAction(taskPage, updatedTitle, 'Delete').click();
      const confirmation = taskPage.getByRole('dialog').or(taskPage.getByRole('alertdialog'));
      await expect.poll(async () => await confirmation.isVisible()
        || (await readTask(taskPage, (task) => task.id === created.id)) === undefined, {
        message: 'Deleting a task should remove it or ask for confirmation',
      }).toBe(true);
      if (await confirmation.isVisible()) {
        await confirmation.getByRole('button', { name: /^(confirm|delete)( task| permanently)?$/i }).click();
      }
      return { taskPage, taskRequests, created, updated, updatedTitle };
    },
  );

  await test.step('Then the application uses browser localStorage for task persistence', async () => {
    expect(created.id).toBe(updated.id);
    expect(updated.title).toBe(updatedTitle);
    await expect.poll(async () => (await storedEnvelope(taskPage, envelope.storageKey))?.tasks
      .some((task) => task.id === created.id), {
      message: 'Deleting the task should remove it from the localStorage envelope',
    }).toBe(false);
    await taskPage.reload();
    await expect(taskPage.getByRole('main')).toBeVisible();
    await expect(taskPage.getByText(updatedTitle, { exact: true })).toHaveCount(0);
  });

  await test.step('And the application does not require backend task CRUD, accounts, authentication, collaboration, notifications, or cloud sync', async () => {
    expect([...initialRequests, ...taskRequests]).toEqual([]);
    const capabilityNames: Record<string, RegExp> = {
      accounts: /^(my )?account$|^sign[- ]?up$|^register$/i,
      authentication: /^(sign|log)[- ]?(in|out)$/i,
      collaboration: /^collaborat|^invite|^share task/i,
      notifications: /notifications?/i,
      'cloud-sync': /\bsync\b/i,
    };
    for (const capability of constraints.disallowedCapabilities.filter((name) => name !== 'backend-task-crud')) {
      const name = capabilityNames[capability];
      await expect(taskPage.getByRole('link', { name }).or(taskPage.getByRole('button', { name }))).toHaveCount(0);
    }
  });
});
