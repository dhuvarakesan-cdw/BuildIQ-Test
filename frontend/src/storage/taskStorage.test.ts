import type { Task } from '../domain/taskTypes';
import {
  CURRENT_TASK_SCHEMA_VERSION,
  TASK_STORAGE_KEY,
  loadTaskStorage,
  saveTaskStorage,
} from './taskStorage';

const fixedDate = new Date('2026-11-26T10:00:00.000Z');

function createStorageMock(initialValue: string | null = null): Storage {
  let storedValue = initialValue;

  return {
    get length() {
      return storedValue === null ? 0 : 1;
    },
    clear: jest.fn(() => {
      storedValue = null;
    }),
    getItem: jest.fn(() => storedValue),
    key: jest.fn(() => (storedValue === null ? null : TASK_STORAGE_KEY)),
    removeItem: jest.fn(() => {
      storedValue = null;
    }),
    setItem: jest.fn((key: string, value: string) => {
      if (key === TASK_STORAGE_KEY) {
        storedValue = value;
      }
    }),
  };
}

function createSampleTask(): Task {
  return {
    id: 'task-1',
    title: 'Draft plan',
    description: 'Private task content',
    dueDate: '2026-11-27',
    priority: 'medium',
    status: 'pending',
    tags: ['planning'],
  };
}

describe('taskStorage', () => {
  it('returns an empty current-version envelope when storage is missing', () => {
    /**
     * feature_id/run_id: 6d703823588d46c7a05ec4d6b39d33fc
     * task_id: TASK-003
     * acceptance: AC-004
     * verifies: missing storage key reads as an empty current-version envelope.
     */
    const storage = createStorageMock();

    const result = loadTaskStorage({
      storage,
      now: () => fixedDate,
    });

    expect(result).toEqual({
      ok: true,
      envelope: {
        schemaVersion: CURRENT_TASK_SCHEMA_VERSION,
        tasks: [],
        updatedAt: fixedDate.toISOString(),
      },
    });
    expect(storage.getItem).toHaveBeenCalledWith(TASK_STORAGE_KEY);
  });

  it('persists and verifies a current-version envelope after a successful write', () => {
    /**
     * feature_id/run_id: 6d703823588d46c7a05ec4d6b39d33fc
     * task_id: TASK-003
     * acceptance: AC-005
     * verifies: writes use the storage key, store the current envelope, and read it back.
     */
    const storage = createStorageMock();
    const task = createSampleTask();

    const result = saveTaskStorage([task], {
      storage,
      now: () => fixedDate,
    });

    const expectedEnvelope = {
      schemaVersion: CURRENT_TASK_SCHEMA_VERSION,
      tasks: [task],
      updatedAt: fixedDate.toISOString(),
    };

    expect(result).toEqual({
      ok: true,
      envelope: expectedEnvelope,
    });
    expect(storage.setItem).toHaveBeenCalledWith(
      TASK_STORAGE_KEY,
      JSON.stringify(expectedEnvelope),
    );
    expect(storage.getItem).toHaveBeenCalledWith(TASK_STORAGE_KEY);
  });

  it('returns a recoverable error for malformed storage data', () => {
    /**
     * feature_id/run_id: 6d703823588d46c7a05ec4d6b39d33fc
     * task_id: TASK-003
     * acceptance: AC-006
     * verifies: malformed persisted JSON is reported as a recoverable storage error.
     */
    const storage = createStorageMock('{not valid json');

    const result = loadTaskStorage({
      storage,
      now: () => fixedDate,
    });

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toMatchObject({
        code: 'storage-malformed',
        recoverable: true,
      });
      expect(result.envelope.tasks).toEqual([]);
      expect(result.envelope.schemaVersion).toBe(CURRENT_TASK_SCHEMA_VERSION);
    }
  });

  it('returns a recoverable error when storage cannot be read', () => {
    /**
     * feature_id/run_id: 6d703823588d46c7a05ec4d6b39d33fc
     * task_id: TASK-003
     * acceptance: AC-006
     * verifies: unavailable storage access is reported without exposing task content.
     */
    const storage = {
      getItem: jest.fn(() => {
        throw new DOMException('Access denied', 'SecurityError');
      }),
      removeItem: jest.fn(),
      setItem: jest.fn(),
    };

    const result = loadTaskStorage({
      storage,
      now: () => fixedDate,
    });

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toMatchObject({
        code: 'storage-unavailable',
        recoverable: true,
      });
      expect(result.error.message).not.toContain('Private task content');
    }
  });

  it('returns a recoverable error when storage quota blocks a write', () => {
    /**
     * feature_id/run_id: 6d703823588d46c7a05ec4d6b39d33fc
     * task_id: TASK-003
     * acceptance: AC-006
     * verifies: quota-limited storage writes are recoverable errors.
     */
    const storage = {
      getItem: jest.fn(() => null),
      removeItem: jest.fn(),
      setItem: jest.fn(() => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      }),
    };

    const result = saveTaskStorage([createSampleTask()], {
      storage,
      now: () => fixedDate,
    });

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toMatchObject({
        code: 'storage-quota-exceeded',
        recoverable: true,
      });
      expect(result.error.message).not.toContain('Draft plan');
    }
  });
});
