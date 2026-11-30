import { act, renderHook } from '@testing-library/react';

import { type Task } from '../domain/task';
import { LOCAL_TASK_STORAGE_KEY, writeTasks } from '../storage/localTaskStorage';
import { useTasks } from './useTasks';

jest.mock('../storage/localTaskStorage', () => {
  const adapter = jest.requireActual<typeof import('../storage/localTaskStorage')>(
    '../storage/localTaskStorage',
  );

  return { ...adapter, writeTasks: jest.fn(adapter.writeTasks) };
});

const writeTasksSpy = jest.mocked(writeTasks);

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
    localStorage.removeItem(LOCAL_TASK_STORAGE_KEY);
    writeTasksSpy.mockClear();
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
      localStorage.removeItem(LOCAL_TASK_STORAGE_KEY);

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

  /**
   * run_id: 7ab53558bb4945d3a58855396447922d; task_id: TASK-002;
   * AC-003: verifies a single append preserves all prior and new fields across a remount.
   */
  it('persists a new task with its selected status across remounts', () => {
    const { fetchMock, restoreNetworkApis, sendBeaconMock } = mockNetworkApis();
    const existingTasks = [
      createTaskFixture({
        title: 'Review brief',
        description: 'Check scope',
        dueDate: '2026-12-01',
      }),
      createTaskFixture({
        id: 'task-2',
        title: 'Book venue',
        description: 'Confirm room',
        dueDate: '2026-11-30',
        priority: 'low',
        completed: true,
        createdAt: '2026-11-26T00:00:00.000Z',
      }),
    ];
    writeStoredTasks(existingTasks);
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem');

    try {
      const createRender = renderHook(() => useTasks({
        today: '2026-11-27',
      }));
      expect(createRender.result.current.tasks).toStrictEqual(existingTasks);
      expect(writeTasksSpy).not.toHaveBeenCalled();

      act(() => {
        expect(createRender.result.current.createTask({
          title: '  Plan launch  ',
          description: '  Confirm owners  ',
          dueDate: '2026-12-02',
          priority: 'high',
          completed: true,
        })).toBe(true);
      });

      const createdTask = createRender.result.current.tasks[existingTasks.length];

      expect(createdTask).toStrictEqual({
        id: expect.any(String),
        title: 'Plan launch',
        description: 'Confirm owners',
        dueDate: '2026-12-02',
        priority: 'high',
        completed: true,
        createdAt: expect.any(String),
      });
      const expectedTasks = [...existingTasks, createdTask];
      expect(createRender.result.current.tasks).toStrictEqual(expectedTasks);
      expect(writeTasksSpy).toHaveBeenCalledWith(expectedTasks);
      expect(setItemSpy).toHaveBeenCalledWith(LOCAL_TASK_STORAGE_KEY, expect.any(String));
      expect(readStoredTasks()).toStrictEqual(expectedTasks);
      createRender.unmount();

      const refreshed = renderHook(() => useTasks({ today: '2026-11-27' }));
      expect(refreshed.result.current.tasks).toStrictEqual(expectedTasks);
      expect(writeTasksSpy).toHaveBeenCalledTimes(1);
      expect(setItemSpy).toHaveBeenCalledTimes(1);
      expectNoNetworkTransmission(fetchMock, sendBeaconMock);
    } finally {
      setItemSpy.mockRestore();
      restoreNetworkApis();
    }
  });

  /**
   * run_id: 7ab53558bb4945d3a58855396447922d; task_id: TASK-002;
   * AC-003: verifies hydration, filtering, and invalid creation leave saved bytes untouched.
   */
  it('does not write when viewing, filtering, or submitting an invalid title', () => {
    const { fetchMock, restoreNetworkApis, sendBeaconMock } = mockNetworkApis();
    const existingTask = createTaskFixture({
      id: 'task-keep',
      title: 'Keep local task',
    });

    const savedValue = JSON.stringify([existingTask], null, 2);
    localStorage.setItem(LOCAL_TASK_STORAGE_KEY, savedValue);
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem');
    const xhrOpenSpy = jest.spyOn(XMLHttpRequest.prototype, 'open');
    const expectSavedDataUnchanged = (): void => {
      expect(writeTasksSpy).not.toHaveBeenCalled();
      expect(setItemSpy).not.toHaveBeenCalled();
      expect(localStorage.getItem(LOCAL_TASK_STORAGE_KEY)).toBe(savedValue);
    };

    try {
      const { result, unmount } = renderHook(() => useTasks({
        today: '2026-11-27',
      }));
      expect(result.current.visibleTasks).toEqual([existingTask]);
      expectSavedDataUnchanged();

      act(() => {
        result.current.setFilter('completed');
      });
      expect(result.current.visibleTasks).toEqual([]);
      expectSavedDataUnchanged();

      act(() => {
        expect(result.current.createTask({ title: '   ' })).toBe(false);
      });
      expect(result.current.tasks).toEqual([existingTask]);
      expectSavedDataUnchanged();

      unmount();
      expectSavedDataUnchanged();
      expectNoNetworkTransmission(fetchMock, sendBeaconMock);
      expect(xhrOpenSpy).not.toHaveBeenCalled();
    } finally {
      xhrOpenSpy.mockRestore();
      setItemSpy.mockRestore();
      restoreNetworkApis();
    }
  });
});
