import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  CURRENT_TASK_SCHEMA_VERSION,
  TASK_STORAGE_KEY,
  loadTaskStorage,
  saveTaskStorage,
} from '../../storage/taskStorage';
import type { Task } from '../../domain/taskTypes';
import AppShell from './AppShell';

const fixedDate = new Date('2026-11-26T12:00:00.000Z');

function createTask(): Task {
  return {
    id: 'task-1',
    title: 'Prepare private plan',
    description: 'Keep this task on the device.',
    dueDate: '2026-11-27',
    priority: 'high',
    status: 'pending',
    tags: ['planning'],
  };
}

function createStorage(initialValue: string | null = null): Storage {
  let storedValue = initialValue;

  return {
    get length() {
      return storedValue === null ? 0 : 1;
    },
    clear: vi.fn(() => {
      storedValue = null;
    }),
    getItem: vi.fn(() => storedValue),
    key: vi.fn(() => (storedValue === null ? null : TASK_STORAGE_KEY)),
    removeItem: vi.fn(() => {
      storedValue = null;
    }),
    setItem: vi.fn((key: string, value: string) => {
      if (key === TASK_STORAGE_KEY) {
        storedValue = value;
      }
    }),
  };
}

describe('AppShell foundation', () => {
  /**
   * feature_id/run_id: 6d703823588d46c7a05ec4d6b39d33fc
   * task_id: TASK-005
   * acceptance: AC-009
   * verifies: shell landmarks and skip link render with accessible targets.
   */
  it('renders accessible shell landmarks and a skip link target', () => {
    render(<AppShell />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();

    const main = screen.getByRole('main');
    const skipLink = screen.getByRole('link', { name: 'Skip to task content' });

    expect(main).toHaveAttribute('id', 'task-content');
    expect(main).toHaveAttribute('tabIndex', '-1');
    expect(skipLink).toHaveAttribute('href', '#task-content');
  });

  /**
   * feature_id/run_id: 6d703823588d46c7a05ec4d6b39d33fc
   * task_id: TASK-005
   * acceptance: AC-009
   * verifies: primary navigation exposes stable labels for foundation routes.
   */
  it('renders the primary navigation labels', () => {
    render(<AppShell />);

    expect(screen.getByRole('link', { name: 'Task list' })).toHaveAttribute(
      'href',
      '#task-list',
    );
    expect(screen.getByRole('link', { name: 'Create task' })).toHaveAttribute(
      'href',
      '#create-task',
    );
    expect(screen.getByRole('link', { name: 'Organize' })).toHaveAttribute(
      'href',
      '#organize',
    );
  });

  /**
   * feature_id/run_id: 6d703823588d46c7a05ec4d6b39d33fc
   * task_id: TASK-005
   * acceptance: AC-009
   * verifies: storage adapter writes and verifies the versioned local envelope.
   */
  it('persists tasks through the versioned local storage adapter', () => {
    const storage = createStorage();
    const task = createTask();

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
  });

  /**
   * feature_id/run_id: 6d703823588d46c7a05ec4d6b39d33fc
   * task_id: TASK-005
   * acceptance: AC-009
   * verifies: storage adapter reports recoverable malformed data without a service.
   */
  it('handles malformed storage as a recoverable local error', () => {
    const result = loadTaskStorage({
      storage: createStorage('{invalid json'),
      now: () => fixedDate,
    });

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toMatchObject({
        code: 'storage-malformed',
        recoverable: true,
      });
      expect(result.envelope).toMatchObject({
        schemaVersion: CURRENT_TASK_SCHEMA_VERSION,
        tasks: [],
        updatedAt: fixedDate.toISOString(),
      });
    }
  });
});
