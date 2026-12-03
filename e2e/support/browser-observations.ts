import type { Page } from '@playwright/test';
import type { StorageEnvelope, StorageSeed } from './foundation-seed';

type ObservedWindow = Window & { __e2eTaskStorageReads: string[] };

export async function seedLocalStorage(page: Page, seed: StorageSeed, observeReads = false) {
  await page.addInitScript(({ storageKey, value, observeReads }) => {
    const local = window.localStorage;
    local.setItem(storageKey, JSON.stringify(value));

    if (observeReads) {
      const observedWindow = window as ObservedWindow;
      const getItem = Storage.prototype.getItem;
      observedWindow.__e2eTaskStorageReads = [];
      Storage.prototype.getItem = function (key) {
        const result = getItem.call(this, key);
        if (this === local && key === storageKey && result !== null) {
          observedWindow.__e2eTaskStorageReads.push(result);
        }
        return result;
      };
    }
  }, { storageKey: seed.storageKey, value: seed.value, observeReads });
}

export async function applicationStorageRead(page: Page): Promise<StorageEnvelope | null> {
  const raw = await page.evaluate(() => (window as ObservedWindow).__e2eTaskStorageReads[0]);
  return raw === undefined ? null : JSON.parse(raw);
}

export async function storedEnvelope(page: Page, key: string): Promise<StorageEnvelope | null> {
  const raw = await page.evaluate((storageKey) => localStorage.getItem(storageKey), key);
  return raw === null ? null : JSON.parse(raw);
}

export function observeNonStaticRequests(page: Page, appOrigin: string) {
  const requests: string[] = [];
  const staticTypes = new Set(['document', 'script', 'stylesheet', 'font', 'image', 'media', 'manifest']);
  page.on('request', (request) => {
    const url = new URL(request.url());
    const isStatic = url.origin === appOrigin && request.method() === 'GET'
      && staticTypes.has(request.resourceType())
      && (request.resourceType() !== 'document' || url.pathname === '/');
    if (!isStatic && url.protocol !== 'data:' && url.protocol !== 'blob:') {
      requests.push(`${request.method()} ${request.url()} (${request.resourceType()})`);
    }
  });
  page.on('websocket', (socket) => requests.push(`WebSocket ${socket.url()}`));
  return requests;
}
