import { act, renderHook } from '@testing-library/react';

import { Task } from '../domain/task';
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
});
