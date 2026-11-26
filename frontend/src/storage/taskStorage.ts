import type { Task } from '../domain/taskTypes';

export const TASK_STORAGE_KEY = 'ptma-tasks-v1';
export const CURRENT_TASK_SCHEMA_VERSION = 1;

type StorageDriver = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export type TaskStorageEnvelope = {
  schemaVersion: number;
  tasks: Task[];
  updatedAt: string;
};

export type TaskStorageErrorCode =
  | 'storage-unavailable'
  | 'storage-malformed'
  | 'storage-quota-exceeded'
  | 'storage-verification-failed';

export type TaskStorageRecoverableError = {
  code: TaskStorageErrorCode;
  message: string;
  recoverable: true;
};

export type TaskStorageReadResult =
  | {
      ok: true;
      envelope: TaskStorageEnvelope;
    }
  | {
      ok: false;
      envelope: TaskStorageEnvelope;
      error: TaskStorageRecoverableError;
    };

export type TaskStorageWriteResult = TaskStorageReadResult;

type TaskStorageOptions = {
  storage?: StorageDriver;
  now?: () => Date;
};

type TaskStorageMigration = (envelope: TaskStorageEnvelope) => TaskStorageEnvelope;

const STORAGE_MIGRATIONS: Partial<Record<number, TaskStorageMigration>> = {};

function createEmptyEnvelope(now: Date = new Date()): TaskStorageEnvelope {
  return {
    schemaVersion: CURRENT_TASK_SCHEMA_VERSION,
    tasks: [],
    updatedAt: now.toISOString(),
  };
}

function createEnvelope(tasks: Task[], now: Date = new Date()): TaskStorageEnvelope {
  return {
    schemaVersion: CURRENT_TASK_SCHEMA_VERSION,
    tasks: tasks.map((task) => ({ ...task })),
    updatedAt: now.toISOString(),
  };
}

function createRecoverableError(
  code: TaskStorageErrorCode,
  message: string,
): TaskStorageRecoverableError {
  return {
    code,
    message,
    recoverable: true,
  };
}

function resolveStorage(storage?: StorageDriver): StorageDriver | undefined {
  if (storage) {
    return storage;
  }

  try {
    if (typeof globalThis.localStorage === 'undefined') {
      return undefined;
    }

    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

function isQuotaError(error: unknown): boolean {
  if (!(error instanceof DOMException)) {
    return false;
  }

  return (
    error.name === 'QuotaExceededError'
    || error.name === 'NS_ERROR_DOM_QUOTA_REACHED'
    || error.code === 22
    || error.code === 1014
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isTask(value: unknown): value is Task {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'string'
    && typeof value.title === 'string'
    && typeof value.description === 'string'
    && typeof value.dueDate === 'string'
    && (value.priority === 'high' || value.priority === 'medium' || value.priority === 'low')
    && (
      value.status === 'pending'
      || value.status === 'in-progress'
      || value.status === 'completed'
    )
    && (typeof value.tags === 'undefined' || isStringArray(value.tags))
  );
}

function isTaskStorageEnvelope(value: unknown): value is TaskStorageEnvelope {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.schemaVersion === 'number'
    && Number.isInteger(value.schemaVersion)
    && Array.isArray(value.tasks)
    && value.tasks.every(isTask)
    && typeof value.updatedAt === 'string'
  );
}

function migrateEnvelope(envelope: TaskStorageEnvelope): TaskStorageEnvelope | undefined {
  let migratedEnvelope = envelope;

  while (migratedEnvelope.schemaVersion < CURRENT_TASK_SCHEMA_VERSION) {
    const nextVersion = migratedEnvelope.schemaVersion + 1;
    const migration = STORAGE_MIGRATIONS[nextVersion];

    if (!migration) {
      return undefined;
    }

    migratedEnvelope = migration(migratedEnvelope);
  }

  if (migratedEnvelope.schemaVersion !== CURRENT_TASK_SCHEMA_VERSION) {
    return undefined;
  }

  return migratedEnvelope;
}

function parseEnvelope(rawValue: string): TaskStorageEnvelope | undefined {
  const parsedValue: unknown = JSON.parse(rawValue);

  if (!isTaskStorageEnvelope(parsedValue)) {
    return undefined;
  }

  return migrateEnvelope(parsedValue);
}

function safeReadEnvelope(
  storage: StorageDriver,
  now: Date,
): TaskStorageReadResult {
  let rawValue: string | null;

  try {
    rawValue = storage.getItem(TASK_STORAGE_KEY);
  } catch (error) {
    return {
      ok: false,
      envelope: createEmptyEnvelope(now),
      error: createRecoverableError(
        isQuotaError(error) ? 'storage-quota-exceeded' : 'storage-unavailable',
        'Task storage is unavailable and can be retried.',
      ),
    };
  }

  if (rawValue === null) {
    return {
      ok: true,
      envelope: createEmptyEnvelope(now),
    };
  }

  try {
    const envelope = parseEnvelope(rawValue);

    if (!envelope) {
      return {
        ok: false,
        envelope: createEmptyEnvelope(now),
        error: createRecoverableError(
          'storage-malformed',
          'Stored task data could not be read and can be recreated.',
        ),
      };
    }

    return {
      ok: true,
      envelope,
    };
  } catch {
    return {
      ok: false,
      envelope: createEmptyEnvelope(now),
      error: createRecoverableError(
        'storage-malformed',
        'Stored task data could not be read and can be recreated.',
      ),
    };
  }
}

export function loadTaskStorage(options: TaskStorageOptions = {}): TaskStorageReadResult {
  const now = options.now?.() ?? new Date();
  const storage = resolveStorage(options.storage);

  if (!storage) {
    return {
      ok: false,
      envelope: createEmptyEnvelope(now),
      error: createRecoverableError(
        'storage-unavailable',
        'Task storage is unavailable and can be retried.',
      ),
    };
  }

  return safeReadEnvelope(storage, now);
}

export function saveTaskStorage(
  tasks: Task[],
  options: TaskStorageOptions = {},
): TaskStorageWriteResult {
  const now = options.now?.() ?? new Date();
  const storage = resolveStorage(options.storage);
  const envelope = createEnvelope(tasks, now);

  if (!storage) {
    return {
      ok: false,
      envelope,
      error: createRecoverableError(
        'storage-unavailable',
        'Task storage is unavailable and can be retried.',
      ),
    };
  }

  try {
    storage.setItem(TASK_STORAGE_KEY, JSON.stringify(envelope));
  } catch (error) {
    return {
      ok: false,
      envelope,
      error: createRecoverableError(
        isQuotaError(error) ? 'storage-quota-exceeded' : 'storage-unavailable',
        'Task storage could not be written and can be retried.',
      ),
    };
  }

  const verifiedResult = safeReadEnvelope(storage, now);

  if (!verifiedResult.ok) {
    return verifiedResult;
  }

  if (JSON.stringify(verifiedResult.envelope) !== JSON.stringify(envelope)) {
    return {
      ok: false,
      envelope,
      error: createRecoverableError(
        'storage-verification-failed',
        'Task storage could not be verified and can be retried.',
      ),
    };
  }

  return {
    ok: true,
    envelope,
  };
}

export function clearTaskStorage(options: TaskStorageOptions = {}): TaskStorageReadResult {
  const now = options.now?.() ?? new Date();
  const storage = resolveStorage(options.storage);

  if (!storage) {
    return {
      ok: false,
      envelope: createEmptyEnvelope(now),
      error: createRecoverableError(
        'storage-unavailable',
        'Task storage is unavailable and can be retried.',
      ),
    };
  }

  try {
    storage.removeItem(TASK_STORAGE_KEY);
  } catch {
    return {
      ok: false,
      envelope: createEmptyEnvelope(now),
      error: createRecoverableError(
        'storage-unavailable',
        'Task storage is unavailable and can be retried.',
      ),
    };
  }

  return {
    ok: true,
    envelope: createEmptyEnvelope(now),
  };
}
