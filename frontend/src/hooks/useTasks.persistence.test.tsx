import { act, renderHook } from '@testing-library/react';

import { type Task } from '../domain/task';
import { LOCAL_TASK_STORAGE_KEY } from '../storage/localTaskStorage';
import { useTasks } from './useTasks';

const createTaskFixture = (overrides: Partial<Task> = {}): Task => ({
  id: 'task-1',
  title: 'Plan launch',
  description: 'Confirm owners',
  dueDate: '2026-12-02',
  priority: 'medium',
  completed: false,
  createdAt: '2026-11-27T00:00:00.000Z',
  ...overrides,
});

const readStoredTasks = (): Task[] => (
  JSON.parse(localStorage.getItem(LOCAL_TASK_STORAGE_KEY) ?? '[]') as Task[]
);

const writeStoredTasks = (tasks: readonly Task[]): void => {
  localStorage.setItem(LOCAL_TASK_STORAGE_KEY, JSON.stringify(tasks));
};

const mockNetworkApis = (): {
  fetchMock: jest.Mock;
  sendBeaconMock: jest.Mock;
  restoreNetworkApis: () => void;
} => {
  const originalFetch = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
  const originalSendBeacon = Object.getOwnPropertyDescriptor(
    Navigator.prototype,
    'sendBeacon',
  );
  const fetchMock = jest.fn();
  const sendBeaconMock = jest.fn();

  Object.defineProperty(globalThis, 'fetch', {
    configurable: true,
    writable: true,
    value: fetchMock,
  });
  Object.defineProperty(Navigator.prototype, 'sendBeacon', {
    configurable: true,
    writable: true,
    value: sendBeaconMock,
  });

  return {
    fetchMock,
    sendBeaconMock,
    restoreNetworkApis: () => {
      if (originalFetch === undefined) {
        Reflect.deleteProperty(globalThis, 'fetch');
      } else {
        Object.defineProperty(globalThis, 'fetch', originalFetch);
      }

      if (originalSendBeacon === undefined) {
        Reflect.deleteProperty(Navigator.prototype, 'sendBeacon');
      } else {
        Object.defineProperty(
          Navigator.prototype,
          'sendBeacon',
          originalSendBeacon,
        );
      }
    },
  };
};

const expectNoNetworkTransmission = (
  fetchMock: jest.Mock,
  sendBeaconMock: jest.Mock,
): void => {
  expect(fetchMock).not.toHaveBeenCalled();
  expect(sendBeaconMock).not.toHaveBeenCalled();
};

describe('useTasks persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  /**
   * run_id: 1490a92254cb4fdaaa8bd2b6c9befd11; task_id: TASK-005;
   * AC-008: verifies tasks rehydrate from current browser-profile localStorage
   * after a refresh simulation without sending task data over network APIs.
   */
  it('rehydrates tasks from localStorage for the current browser profile only', () => {
    const { fetchMock, restoreNetworkApis, sendBeaconMock } = mockNetworkApis();
    const storedTask = createTaskFixture({
      id: 'profile-task',
      title: 'Profile-local task',
    });

    try {
      writeStoredTasks([storedTask]);

      const { result, unmount } = renderHook(() => useTasks({
        today: '2026-11-27',
      }));

      expect(result.current.tasks).toEqual([storedTask]);
      expect(result.current.visibleTasks).toEqual([storedTask]);
      expectNoNetworkTransmission(fetchMock, sendBeaconMock);

      unmount();
      localStorage.clear();

      const isolatedProfile = renderHook(() => useTasks({
        today: '2026-11-27',
      }));

      expect(isolatedProfile.result.current.tasks).toEqual([]);
      expectNoNetworkTransmission(fetchMock, sendBeaconMock);
      isolatedProfile.unmount();
    } finally {
      restoreNetworkApis();
    }
  });

  /** run_id: 8f2d1f68611a412ebf892b758b3f4127; task_id: TASK-001; AC-001:
   * Verifies one append retains all fields under the existing key after remount.
   */
  it('persists a new task with its selected status across remounts', () => {
    const { fetchMock, restoreNetworkApis, sendBeaconMock } = mockNetworkApis();
    const existingTask = createTaskFixture({ title: 'Existing task' });
    writeStoredTasks([existingTask]);
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem');
    const removeItemSpy = jest.spyOn(Storage.prototype, 'removeItem');
    const clearSpy = jest.spyOn(Storage.prototype, 'clear');

    try {
      const createRender = renderHook(() => useTasks({
        today: '2026-11-27',
      }));

      act(() => {
        expect(createRender.result.current.createTask({
          title: '  Plan launch  ',
          description: '  Confirm owners  ',
          dueDate: '2026-12-02',
          priority: 'high',
          completed: true,
        })).toBe(true);
      });

      const createdTask = createRender.result.current.tasks[1];

      expect(createdTask).toEqual({
        id: expect.any(String),
        title: 'Plan launch',
        description: 'Confirm owners',
        dueDate: '2026-12-02',
        priority: 'high',
        completed: true,
        createdAt: expect.any(String),
      });
      expect(readStoredTasks()).toEqual([existingTask, createdTask]);
      createRender.unmount();

      const refreshed = renderHook(() => useTasks({ today: '2026-11-27' }));
      expect(refreshed.result.current.tasks).toEqual([existingTask, createdTask]);
      expect(setItemSpy).toHaveBeenCalledTimes(1);
      expect(setItemSpy).toHaveBeenCalledWith('ptma.tasks.v1', expect.any(String));
      expect(removeItemSpy).not.toHaveBeenCalled();
      expect(clearSpy).not.toHaveBeenCalled();
      expectNoNetworkTransmission(fetchMock, sendBeaconMock);
    } finally {
      clearSpy.mockRestore();
      removeItemSpy.mockRestore();
      setItemSpy.mockRestore();
      restoreNetworkApis();
    }
  });

  /** run_id: 8f2d1f68611a412ebf892b758b3f4127; task_id: TASK-001; AC-002:
   * Verifies hydration, reads, filtering, and invalid creation stay local and read-only.
   */
  it('does not write when viewing, filtering, or submitting an invalid title', () => {
    const { fetchMock, restoreNetworkApis, sendBeaconMock } = mockNetworkApis();
    const existingTask = createTaskFixture({
      id: 'task-keep',
      title: 'Keep local task',
    });

    const storedValue = JSON.stringify([existingTask], null, 2);
    localStorage.setItem(LOCAL_TASK_STORAGE_KEY, storedValue);
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem');
    const xhrSendSpy = jest.spyOn(XMLHttpRequest.prototype, 'send');

    try {
      const { result, unmount } = renderHook(() => useTasks({
        today: '2026-11-27',
      }));
      expect(result.current.visibleTasks).toEqual([existingTask]);
      expect(setItemSpy).not.toHaveBeenCalled();

      act(() => {
        expect(result.current.createTask({ title: '   ' })).toBe(false);
      });
      expect(setItemSpy).not.toHaveBeenCalled();

      act(() => {
        result.current.setFilter('completed');
      });

      expect(result.current.tasks).toEqual([existingTask]);
      expect(result.current.visibleTasks).toEqual([]);
      unmount();
      expect(localStorage.getItem(LOCAL_TASK_STORAGE_KEY)).toBe(storedValue);
      expect(setItemSpy).not.toHaveBeenCalled();
      expectNoNetworkTransmission(fetchMock, sendBeaconMock);
      expect(xhrSendSpy).not.toHaveBeenCalled();
    } finally {
      xhrSendSpy.mockRestore();
      setItemSpy.mockRestore();
      restoreNetworkApis();
    }
  });
});
