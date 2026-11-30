import { type Task } from '../domain/task';
import {
  LOCAL_TASK_STORAGE_KEY,
  TASK_STORAGE_PRIVACY,
  readTasks,
  writeTasks,
} from './localTaskStorage';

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

type StorageDouble = Pick<Storage, 'getItem' | 'setItem'>;

const createThrowingStorage = (): StorageDouble => ({
  getItem: jest.fn(() => {
    throw new Error('storage unavailable');
  }),
  setItem: jest.fn(() => {
    throw new Error('storage unavailable');
  }),
});

const mockFetch = (): {
  fetchMock: jest.Mock;
  restoreFetch: () => void;
} => {
  const originalFetch = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
  const fetchMock = jest.fn();

  Object.defineProperty(globalThis, 'fetch', {
    configurable: true,
    writable: true,
    value: fetchMock,
  });

  return {
    fetchMock,
    restoreFetch: () => {
      if (originalFetch === undefined) {
        Reflect.deleteProperty(globalThis, 'fetch');
        return;
      }

      Object.defineProperty(globalThis, 'fetch', originalFetch);
    },
  };
};

describe('localTaskStorage', () => {
  beforeEach(() => {
    localStorage.removeItem(LOCAL_TASK_STORAGE_KEY);
  });

  /**
   * run_id: 7ab53558bb4945d3a58855396447922d; task_id: TASK-002;
   * AC-003: verifies all supported fields and statuses round-trip under the stable key.
   */
  it('reads and writes task arrays under the stable localStorage key', () => {
    const activeTask = createTaskFixture();
    const completedTask = createTaskFixture({
      id: 'task-2',
      title: 'Book venue',
      completed: true,
    });
    const expectedTasks = [activeTask, completedTask];
    const taskWithExtraField = { ...activeTask, remoteId: 'server-should-not-be-saved' };

    expect(LOCAL_TASK_STORAGE_KEY).toBe('ptma.tasks.v1');
    expect(writeTasks([taskWithExtraField, completedTask])).toBe(true);

    const storedTasks = localStorage.getItem('ptma.tasks.v1');

    expect(JSON.parse(storedTasks ?? 'null')).toStrictEqual(expectedTasks);
    expect(readTasks()).toStrictEqual(expectedTasks);
  });

  /**
   * run_id: 1490a92254cb4fdaaa8bd2b6c9befd11; task_id: TASK-005;
   * AC-008: verifies missing, invalid, and partially invalid local data returns
   * only valid local tasks and never invokes a backend request.
   */
  it('treats missing or invalid stored data as an empty local collection', () => {
    const { fetchMock, restoreFetch } = mockFetch();

    try {
      expect(readTasks()).toEqual([]);

      localStorage.setItem(LOCAL_TASK_STORAGE_KEY, '{bad json');
      expect(readTasks()).toEqual([]);

      localStorage.setItem(LOCAL_TASK_STORAGE_KEY, JSON.stringify({
        tasks: [createTaskFixture()],
      }));
      expect(readTasks()).toEqual([]);

      localStorage.setItem(LOCAL_TASK_STORAGE_KEY, JSON.stringify([
        createTaskFixture(),
        { ...createTaskFixture({ id: 'task-2' }), priority: 'urgent' },
        null,
      ]));
      expect(readTasks()).toEqual([createTaskFixture()]);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      restoreFetch();
    }
  });

  /**
   * run_id: 1490a92254cb4fdaaa8bd2b6c9befd11; task_id: TASK-005;
   * AC-008: verifies unavailable storage and read/write failures are
   * recoverable local errors with no backend fallback.
   */
  it('recovers from unavailable storage and read or write failures locally', () => {
    const { fetchMock, restoreFetch } = mockFetch();
    const throwingStorage = createThrowingStorage();

    try {
      expect(readTasks(null)).toEqual([]);
      expect(readTasks(throwingStorage)).toEqual([]);
      expect(writeTasks([createTaskFixture()], null)).toBe(false);
      expect(writeTasks([createTaskFixture()], throwingStorage)).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      restoreFetch();
    }
  });

  /**
   * run_id: 1490a92254cb4fdaaa8bd2b6c9befd11; task_id: TASK-005;
   * AC-008: verifies the adapter exports local-only privacy metadata.
   */
  it('declares local-only persistence under the stable key', () => {
    expect(TASK_STORAGE_PRIVACY).toEqual({
      persistence: 'localStorage',
      storageKey: 'ptma.tasks.v1',
      sendsTaskDataOverNetwork: false,
      usesBackendService: false,
      usesTelemetry: false,
    });
  });
});
