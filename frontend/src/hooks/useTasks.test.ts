import { act, renderHook } from '@testing-library/react';

import { Task } from '../domain/task';
import { LOCAL_TASK_STORAGE_KEY } from '../storage/localTaskStorage';
import { useTasks } from './useTasks';

const createTaskFixture = (overrides: Partial<Task> = {}): Task => ({
  id: 'task-1',
  title: 'Plan launch',
  description: '',
  dueDate: '',
  priority: 'medium',
  completed: false,
  createdAt: '2026-11-27T00:00:00.000Z',
  ...overrides,
});

type NetworkSentinel = {
  analyticsMock: jest.Mock;
  fetchMock: jest.Mock;
  restore: () => void;
  sendBeaconMock: jest.Mock;
  telemetryMock: jest.Mock;
  webSocketMock: jest.Mock;
  xhrMock: jest.Mock;
};

const mockGlobalValue = (
  key: string,
  value: unknown,
): (() => void) => {
  const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, key);

  Object.defineProperty(globalThis, key, {
    configurable: true,
    writable: true,
    value,
  });

  return () => {
    if (originalDescriptor === undefined) {
      Reflect.deleteProperty(globalThis, key);
      return;
    }

    Object.defineProperty(globalThis, key, originalDescriptor);
  };
};

const mockNavigatorValue = (
  key: string,
  value: unknown,
): (() => void) => {
  const originalDescriptor = Object.getOwnPropertyDescriptor(navigator, key);

  Object.defineProperty(navigator, key, {
    configurable: true,
    writable: true,
    value,
  });

  return () => {
    if (originalDescriptor === undefined) {
      Reflect.deleteProperty(navigator, key);
      return;
    }

    Object.defineProperty(navigator, key, originalDescriptor);
  };
};

const installNetworkSentinel = (): NetworkSentinel => {
  const analyticsMock = jest.fn();
  const fetchMock = jest.fn();
  const restoreCallbacks: Array<() => void> = [];
  const sendBeaconMock = jest.fn();
  const telemetryMock = jest.fn();
  const webSocketMock = jest.fn();
  const xhrMock = jest.fn();

  restoreCallbacks.push(mockGlobalValue('analytics', analyticsMock));
  restoreCallbacks.push(mockGlobalValue('fetch', fetchMock));
  restoreCallbacks.push(mockGlobalValue('telemetry', telemetryMock));
  restoreCallbacks.push(mockGlobalValue('WebSocket', webSocketMock));
  restoreCallbacks.push(mockGlobalValue('XMLHttpRequest', xhrMock));
  restoreCallbacks.push(mockNavigatorValue('sendBeacon', sendBeaconMock));

  return {
    analyticsMock,
    fetchMock,
    restore: () => {
      [...restoreCallbacks].reverse().forEach((restoreCallback) => {
        restoreCallback();
      });
    },
    sendBeaconMock,
    telemetryMock,
    webSocketMock,
    xhrMock,
  };
};

describe('useTasks', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  /** run_id: da365a4b8ebf4bd9a0e6bc148b2e8ef2; task_id: TASK-001; AC-001:
   * Verifies append-only creation and filter counts for active and completed records.
   */
  it('updates task state through task management commands', () => {
    const firstTask = createTaskFixture({
      id: 'task-1',
      title: 'Plan launch',
      dueDate: '2026-11-26',
    });
    const completedTask = createTaskFixture({
      id: 'task-2',
      title: 'Archive notes',
      completed: true,
      dueDate: '2026-11-25',
    });
    const { result } = renderHook(() => useTasks({
      initialTasks: [firstTask, completedTask],
      today: '2026-11-27',
    }));

    expect(result.current.counts).toEqual({
      all: 2,
      active: 1,
      completed: 1,
      overdueActive: 1,
    });

    act(() => {
      expect(result.current.createTask({
        title: '  Book venue  ',
        description: '  Main hall  ',
        dueDate: '2026-12-02',
        priority: 'high',
      })).toBe(true);
    });

    expect(result.current.tasks).toHaveLength(3);
    expect(result.current.tasks[2]).toMatchObject({
      title: 'Book venue',
      description: 'Main hall',
      dueDate: '2026-12-02',
      priority: 'high',
      completed: false,
    });

    act(() => {
      result.current.setFilter('active');
    });

    expect(result.current.filter).toBe('active');
    expect(result.current.visibleTasks.map((task) => task.id)).toEqual([
      'task-1',
      result.current.tasks[2].id,
    ]);
    expect(result.current.counts).toMatchObject({
      all: 3,
      active: 2,
      completed: 1,
      overdueActive: 1,
    });

    expect(result.current.tasks.slice(0, 2)).toEqual([firstTask, completedTask]);
  });

  /** run_id: da365a4b8ebf4bd9a0e6bc148b2e8ef2; task_id: TASK-001; AC-002:
   * Verifies blank-title creation leaves saved records unchanged.
   */
  it('keeps tasks unchanged when creation validation fails', () => {
    const existingTask = createTaskFixture({
      id: 'task-1',
      title: 'Plan launch',
    });
    const { result } = renderHook(() => useTasks({
      initialTasks: [existingTask],
    }));

    act(() => {
      expect(result.current.createTask({ title: '   ' })).toBe(false);
    });

    expect(result.current.validationErrors).toEqual({
      title: 'Title is required.',
    });
    expect(result.current.tasks).toEqual([existingTask]);
  });

  /**
   * run_id: 1490a92254cb4fdaaa8bd2b6c9befd11; task_id: TASK-004;
   * AC-007: verifies view, create, and filter flows
   * persist with localStorage only and never invoke network or telemetry APIs.
   */
  it('keeps core task flows local without network or telemetry calls', () => {
    const sentinel = installNetworkSentinel();
    const getItemSpy = jest.spyOn(Storage.prototype, 'getItem');
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem');
    const removeItemSpy = jest.spyOn(Storage.prototype, 'removeItem');
    const storedTask = createTaskFixture({
      id: 'task-1',
      title: 'Read privacy notice',
      completed: false,
    });

    localStorage.setItem(LOCAL_TASK_STORAGE_KEY, JSON.stringify([storedTask]));

    try {
      setItemSpy.mockClear();

      const { result } = renderHook(() => useTasks());

      expect(result.current.visibleTasks).toEqual([storedTask]);

      act(() => {
        expect(result.current.createTask({
          title: '  Draft launch checklist  ',
          completed: true,
          priority: 'high',
        })).toBe(true);
      });

      const createdTaskId = result.current.tasks[1].id;

      act(() => {
        result.current.setFilter('completed');
      });

      expect(result.current.visibleTasks).toEqual([
        expect.objectContaining({
          id: createdTaskId,
          title: 'Draft launch checklist',
          completed: true,
        }),
      ]);

      expect(getItemSpy).toHaveBeenCalledWith(LOCAL_TASK_STORAGE_KEY);
      expect(setItemSpy).toHaveBeenCalledWith(
        LOCAL_TASK_STORAGE_KEY,
        expect.any(String),
      );
      expect(removeItemSpy).not.toHaveBeenCalled();
      expect(sentinel.fetchMock).not.toHaveBeenCalled();
      expect(sentinel.xhrMock).not.toHaveBeenCalled();
      expect(sentinel.webSocketMock).not.toHaveBeenCalled();
      expect(sentinel.sendBeaconMock).not.toHaveBeenCalled();
      expect(sentinel.analyticsMock).not.toHaveBeenCalled();
      expect(sentinel.telemetryMock).not.toHaveBeenCalled();
    } finally {
      getItemSpy.mockRestore();
      removeItemSpy.mockRestore();
      sentinel.restore();
      setItemSpy.mockRestore();
    }
  });
});
