import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';

import { type Task } from '../domain/task';
import { LOCAL_TASK_STORAGE_KEY, writeTasks } from '../storage/localTaskStorage';
import { useTasks } from './useTasks';

jest.mock('../storage/localTaskStorage', () => {
  const storage = jest.requireActual<typeof import('../storage/localTaskStorage')>(
    '../storage/localTaskStorage',
  );

  return { ...storage, writeTasks: jest.fn(storage.writeTasks) };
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

  /** run_id: 65169f38966a49788304ba794e4da00c; task_id: TASK-001; AC-001:
   * Verifies an edit normalizes fields and replaces only the matching ID in place.
   * run_id: 31499f42f45f43939f358c1e27a984a2; task_id: TASK-001; AC-001:
   * Verifies one write to the existing key and exact replacement after remount.
   */
  it('persists one replacement by ID and rehydrates it without changing siblings', () => {
    const firstTask = createTaskFixture({ completed: true });
    const target = createTaskFixture({ id: 'task-2' });
    const lastTask = createTaskFixture({ id: 'task-3' });
    writeStoredTasks([firstTask, target, lastTask]);
    const updatedTasks = [firstTask, {
      ...target,
      title: 'Book venue',
      description: 'Main hall',
      dueDate: '',
      priority: 'high',
      completed: true,
    }, lastTask];
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem');

    try {
      const { result, unmount } = renderHook(() => useTasks(), { wrapper: StrictMode });
      expect(result.current.tasks).toEqual([firstTask, target, lastTask]);
      act(() => result.current.setFilter('active'));
      const [unchangedFirst, , unchangedLast] = result.current.tasks;

      act(() => {
        expect(result.current.updateTask(target.id, {
          title: '  Book venue  ',
          description: '  Main hall  ',
          dueDate: '',
          priority: 'high',
          completed: true,
        })).toEqual({ ok: true });
      });

      expect(result.current.tasks).toEqual(updatedTasks);
      expect(result.current.tasks[0]).toBe(unchangedFirst);
      expect(result.current.tasks[2]).toBe(unchangedLast);
      expect(readStoredTasks()).toEqual(updatedTasks);
      unmount();

      const refreshed = renderHook(() => useTasks(), { wrapper: StrictMode });
      expect(refreshed.result.current.tasks).toEqual(updatedTasks);
      expect(writeTasksSpy).toHaveBeenCalledTimes(1);
      expect(writeTasksSpy).toHaveBeenCalledWith(updatedTasks);
      expect(setItemSpy).toHaveBeenCalledTimes(1);
      expect(setItemSpy).toHaveBeenCalledWith('ptma.tasks.v1', expect.any(String));
    } finally {
      setItemSpy.mockRestore();
    }
  });

  /** run_id: 65169f38966a49788304ba794e4da00c; task_id: TASK-001; AC-002:
   * Verifies invalid and missing edits skip storage, and a failed write is not published.
   * run_id: 31499f42f45f43939f358c1e27a984a2; task_id: TASK-001; AC-002:
   * Verifies a rejected title skips writes and a setItem failure preserves saved bytes on remount.
   */
  it('writes once per valid edit and only commits on storage success', () => {
    const task = createTaskFixture();
    const sibling = createTaskFixture({ id: 'task-2', title: 'Send invitations' });
    const storedValue = JSON.stringify([task, sibling], null, 2);
    localStorage.setItem(LOCAL_TASK_STORAGE_KEY, storedValue);
    const { result, unmount } = renderHook(() => useTasks(), { wrapper: StrictMode });
    const committedTasks = result.current.tasks;
    const draft = { ...task, title: 'Updated title', completed: true };
    const candidateTasks = [draft, sibling];
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem');

    try {
      expect(committedTasks).toEqual([task, sibling]);
      act(() => {
        expect(result.current.updateTask(task.id, { ...draft, title: '  ' })).toEqual({
          ok: false,
          reason: 'validation',
          errors: { title: 'Title is required.' },
        });
        expect(result.current.updateTask('missing-id', draft)).toMatchObject({
          ok: false,
          reason: 'not-found',
        });
      });
      expect(writeTasksSpy).not.toHaveBeenCalled();
      expect(setItemSpy).not.toHaveBeenCalled();
      expect(result.current.tasks).toBe(committedTasks);
      expect(localStorage.getItem(LOCAL_TASK_STORAGE_KEY)).toBe(storedValue);

      setItemSpy.mockImplementationOnce(() => {
        throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
      });
      act(() => {
        expect(result.current.updateTask(task.id, draft)).toMatchObject({
          ok: false,
          reason: 'persistence',
          error: expect.any(String),
        });
      });
      expect(result.current.tasks).toBe(committedTasks);
      expect(localStorage.getItem(LOCAL_TASK_STORAGE_KEY)).toBe(storedValue);
      unmount();

      const refreshed = renderHook(() => useTasks(), { wrapper: StrictMode });
      expect(refreshed.result.current.tasks).toEqual([task, sibling]);
      expect(localStorage.getItem(LOCAL_TASK_STORAGE_KEY)).toBe(storedValue);
      expect(writeTasksSpy).toHaveBeenCalledTimes(1);
      expect(writeTasksSpy).toHaveBeenCalledWith(candidateTasks);
      expect(setItemSpy).toHaveBeenCalledTimes(1);
      expect(setItemSpy).toHaveBeenCalledWith('ptma.tasks.v1', expect.any(String));

      act(() => {
        expect(refreshed.result.current.updateTask(task.id, draft)).toEqual({ ok: true });
      });
      expect(writeTasksSpy).toHaveBeenCalledTimes(2);
      expect(setItemSpy).toHaveBeenCalledTimes(2);
      expect(refreshed.result.current.tasks).toEqual(candidateTasks);
      expect(readStoredTasks()).toEqual(candidateTasks);
    } finally {
      setItemSpy.mockRestore();
    }
  });

  /** run_id: 65169f38966a49788304ba794e4da00c; task_id: TASK-001; AC-003:
   * Verifies committed status and due-date edits update filtered results and overdue counts.
   */
  it('recomputes filter membership and overdue counts without resetting the filter', () => {
    const task = createTaskFixture({ completed: true });
    writeStoredTasks([task]);
    const { result } = renderHook(() => useTasks({ today: '2026-11-27' }));
    act(() => result.current.setFilter('active'));
    expect(result.current.visibleTasks).toEqual([]);
    expect(result.current.counts).toEqual({ all: 1, active: 0, completed: 1, overdueActive: 0 });

    const reopened = { ...task, completed: false, dueDate: '2026-11-26' };
    act(() => {
      expect(result.current.updateTask(task.id, reopened)).toEqual({ ok: true });
    });
    expect(result.current.filter).toBe('active');
    expect(result.current.visibleTasks).toEqual([reopened]);
    expect(result.current.counts).toEqual({ all: 1, active: 1, completed: 0, overdueActive: 1 });

    const rescheduled = { ...reopened, dueDate: '2026-11-27' };
    act(() => {
      expect(result.current.updateTask(task.id, rescheduled)).toEqual({ ok: true });
    });
    expect(result.current.filter).toBe('active');
    expect(result.current.visibleTasks).toEqual([rescheduled]);
    expect(result.current.counts.overdueActive).toBe(0);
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

      sessionStorage.removeItem(LOCAL_TASK_STORAGE_KEY);
      const isolatedStorage = jest.spyOn(window, 'localStorage', 'get')
        .mockReturnValue(sessionStorage);

      try {
        const isolatedProfile = renderHook(() => useTasks({
          today: '2026-11-27',
        }));

        expect(isolatedProfile.result.current.tasks).toEqual([]);
        expect(isolatedProfile.result.current.visibleTasks).toEqual([]);
        isolatedProfile.unmount();
      } finally {
        isolatedStorage.mockRestore();
      }

      expect(readStoredTasks()).toEqual([storedTask]);
      expectNoNetworkTransmission(fetchMock, sendBeaconMock);
    } finally {
      restoreNetworkApis();
    }
  });

  /** run_id: 8f2d1f68611a412ebf892b758b3f4127; task_id: TASK-001; AC-001:
   * Verifies one append retains all fields under the existing key after remount.
   * run_id: 8f2d1f68611a412ebf892b758b3f4127; task_id: TASK-002; AC-003:
   * Verifies one creation preserves all prior and new fields and statuses on reload.
   */
  it('persists a new task with its selected status across remounts', () => {
    const { fetchMock, restoreNetworkApis, sendBeaconMock } = mockNetworkApis();
    const existingTask = createTaskFixture({
      title: 'Existing task',
      description: 'Keep the original notes',
      dueDate: '2026-12-01',
    });
    writeStoredTasks([existingTask]);
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem');

    try {
      const createRender = renderHook(() => useTasks({
        today: '2026-11-27',
      }));
      expect(createRender.result.current.tasks).toEqual([existingTask]);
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
      expect(writeTasksSpy).toHaveBeenCalledTimes(1);
      expect(writeTasksSpy).toHaveBeenCalledWith([existingTask, createdTask]);
      expect(setItemSpy).toHaveBeenCalledTimes(1);
      expect(setItemSpy).toHaveBeenCalledWith('ptma.tasks.v1', expect.any(String));
      expectNoNetworkTransmission(fetchMock, sendBeaconMock);
    } finally {
      setItemSpy.mockRestore();
      restoreNetworkApis();
    }
  });

  /** run_id: 8f2d1f68611a412ebf892b758b3f4127; task_id: TASK-001; AC-002:
   * Verifies hydration, reads, filtering, and invalid creation stay local and read-only.
   * run_id: 8f2d1f68611a412ebf892b758b3f4127; task_id: TASK-002; AC-003:
   * Verifies hydration, filtering, and invalid creation never write or change saved data.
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
      expect(writeTasksSpy).not.toHaveBeenCalled();
      expect(localStorage.getItem(LOCAL_TASK_STORAGE_KEY)).toBe(storedValue);

      act(() => {
        result.current.setFilter('completed');
      });

      expect(result.current.tasks).toEqual([existingTask]);
      expect(result.current.visibleTasks).toEqual([]);
      expect(writeTasksSpy).not.toHaveBeenCalled();
      expect(localStorage.getItem(LOCAL_TASK_STORAGE_KEY)).toBe(storedValue);

      act(() => {
        expect(result.current.createTask({ title: '   ' })).toBe(false);
      });
      expect(result.current.tasks).toEqual([existingTask]);
      unmount();
      expect(localStorage.getItem(LOCAL_TASK_STORAGE_KEY)).toBe(storedValue);
      expect(writeTasksSpy).not.toHaveBeenCalled();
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
