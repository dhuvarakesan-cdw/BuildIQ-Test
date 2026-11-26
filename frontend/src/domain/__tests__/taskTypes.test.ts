import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  getTaskPriorityLabel,
  getTaskStatusLabel,
} from '../taskConstants';
import type { Task } from '../taskTypes';

describe('task domain contract', () => {
  /**
   * run_id: 6d703823588d46c7a05ec4d6b39d33fc; task_id: TASK-002;
   * AC-003: verifies task types and constants are exported for shared modules.
   */
  it('exports the shared task values and label helpers', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Plan the day',
      description: 'Pick the most important work first.',
      dueDate: '2026-11-26',
      priority: 'high',
      status: 'in-progress',
      tags: ['planning'],
    };

    expect(task.status).toBe('in-progress');
    expect(task.priority).toBe('high');
    expect(TASK_STATUSES).toEqual(['pending', 'in-progress', 'completed']);
    expect(TASK_PRIORITIES).toEqual(['high', 'medium', 'low']);
    expect(getTaskStatusLabel('in-progress')).toBe('In progress');
    expect(getTaskPriorityLabel('high')).toBe('High');
  });
});
