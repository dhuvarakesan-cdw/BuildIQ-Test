import { expect, test, type Page } from '@playwright/test';
import { applicationStorageRead, observeNonStaticRequests, seedLocalStorage } from './browser-observations';
import { scenarioSeed, type StorageSeed, type TaskRecord } from './foundation-seed';

export async function verifyEnvelopeScenario(page: Page, baseURL: string, facId: string) {
  const seed = scenarioSeed(facId);
  const context = await test.step('Given seed record REC-FEAT-000-LOCALSTORAGE-ENVELOPE', async () => {
    return seed.record<{ storageId: string; envelopeId: string; taskIds: string[] }>(
      'REC-FEAT-000-LOCALSTORAGE-ENVELOPE', 'scenario-context',
    );
  });

  const envelope = await test.step('And localStorage envelope ENV-FEAT-000-TASKS-V1', async () => {
    return seed.record<StorageSeed>(context.envelopeId, 'localStorage-envelope');
  });

  const tasks = await test.step('And task records TASK-FEAT-000-PENDING-001 and TASK-FEAT-000-COMPLETED-002', async () => {
    const tasks = context.taskIds.map((id) => {
      const { type, envelopeId, ...task } = seed.record<TaskRecord & { envelopeId: string }>(id, 'task-record');
      return task;
    });
    const storage = seed.record<{ key: string }>(context.storageId, 'browser-storage');
    expect(envelope.storageKey).toBe(storage.key);
    await seedLocalStorage(page, envelope, true);
    return tasks;
  });

  const requests = observeNonStaticRequests(page, new URL(baseURL).origin);
  await test.step('When the application reads browser storage key STORAGE-001', async () => {
    await page.goto('/');
  });

  await test.step('Then the stored task data uses schema version 1', async () => {
    await expect.poll(async () => (await applicationStorageRead(page))?.schemaVersion, {
      message: `The application should read schemaVersion 1 from localStorage key ${envelope.storageKey}`,
    }).toBe(1);
  });

  await test.step('And the envelope contains tasks and an updatedAt value without external storage', async () => {
    const read = await applicationStorageRead(page);
    expect(read?.tasks).toEqual(tasks);
    expect(read?.updatedAt).toBe(envelope.value.updatedAt);
    expect(requests).toEqual([]);
  });
}
