import { act, renderHook } from '@testing-library/react';

import type { Task } from '../domain/task';
import { readTasks, writeTasks } from '../storage/localTaskStorage';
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

describe('useTasks task commands', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  /** run_id: da365a4b8ebf4bd9a0e6bc148b2e8ef2; task_id: TASK-002; AC-003:
   * Verifies append-only creation respects the selected filter and updates counts.
   */
  it('appends tasks in both statuses without resetting the selected filter', () => {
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

    const createdTask = result.current.tasks[2];

    expect(createdTask).toMatchObject({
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
    expect(result.current.visibleTasks.map((task) => task.id))
      .toEqual(['task-1', createdTask.id]);
    expect(result.current.counts).toMatchObject({
      all: 3,
      active: 2,
      completed: 1,
      overdueActive: 1,
    });

    act(() => {
      expect(result.current.createTask({ title: 'Send invites', completed: true }))
        .toBe(true);
    });

    const createdCompletedTask = result.current.tasks[3];
    expect(createdCompletedTask).toMatchObject({ title: 'Send invites', completed: true });
    expect(result.current.tasks).toEqual([
      firstTask, completedTask, createdTask, createdCompletedTask,
    ]);
    expect(result.current.filter).toBe('active');
    expect(result.current.visibleTasks).toEqual([firstTask, createdTask]);
    expect(result.current.counts).toEqual({
      all: 4,
      active: 2,
      completed: 2,
      overdueActive: 1,
    });

    act(() => {
      result.current.setFilter('completed');
    });

    expect(result.current.visibleTasks).toEqual([completedTask, createdCompletedTask]);
  });

  /** run_id: da365a4b8ebf4bd9a0e6bc148b2e8ef2; task_id: TASK-001; AC-002:
   * Verifies blank-title creation leaves saved records unchanged.
   */
  it('keeps task state unchanged when validation fails', () => {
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
   * run_id: 65169f38966a49788304ba794e4da00c; task_id: TASK-003; AC-007:
   * Verifies edits replace only the matching ID when two saved titles are identical.
   */
  it('replaces a same-title task by ID without moving or replacing its neighbor', () => {
    const neighbor = createTaskFixture();
    const original = createTaskFixture({
      id: 'task-2',
      createdAt: '2026-11-27T12:00:00.000Z',
    });
    const { result } = renderHook(() => useTasks({ initialTasks: [neighbor, original] }));
    const draft = {
      title: 'Finalize launch',
      description: 'Send the agenda',
      dueDate: '2026-12-02',
      priority: 'high' as const,
      completed: true,
    };

    act(() => {
      expect(result.current.updateTask(original.id, draft)).toEqual({ ok: true });
    });

    const updated = [neighbor, { ...original, ...draft }];
    expect(result.current.tasks).toEqual(updated);
    expect(result.current.tasks[0]).toBe(neighbor);
    expect(readTasks()).toEqual(updated);
  });

  /**
   * run_id: 65169f38966a49788304ba794e4da00c; task_id: TASK-003; AC-007:
   * Verifies an adapter write failure leaves the saved and published collections unchanged.
   */
  it('does not publish an edit when the storage adapter cannot write it', () => {
    const original = createTaskFixture({ dueDate: '2026-11-26' });
    expect(writeTasks([original])).toBe(true);
    const { result } = renderHook(() => useTasks({ today: '2026-11-27' }));
    const { tasks, visibleTasks, counts } = result.current;
    const write = jest.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('Storage is full.', 'QuotaExceededError');
    });

    try {
      act(() => {
        expect(result.current.updateTask(original.id, {
          title: 'Unpublished edit',
          description: '',
          dueDate: '',
          priority: 'low',
          completed: true,
        })).toMatchObject({ ok: false, reason: 'persistence' });
      });

      expect(write).toHaveBeenCalledTimes(1);
      expect(result.current.tasks).toBe(tasks);
      expect(result.current.visibleTasks).toEqual(visibleTasks);
      expect(result.current.counts).toEqual(counts);
      expect(readTasks()).toEqual([original]);
    } finally {
      write.mockRestore();
    }
  });
});
