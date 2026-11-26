import type { TaskPriority, TaskStatus } from './taskTypes';

export const TASK_STATUSES = [
  'pending',
  'in-progress',
  'completed',
] as const satisfies readonly TaskStatus[];

export const TASK_PRIORITIES = [
  'high',
  'medium',
  'low',
] as const satisfies readonly TaskPriority[];

const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: 'Pending',
  'in-progress': 'In progress',
  completed: 'Completed',
};

const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export function getTaskStatusLabel(status: TaskStatus): string {
  return TASK_STATUS_LABELS[status];
}

export function getTaskPriorityLabel(priority: TaskPriority): string {
  return TASK_PRIORITY_LABELS[priority];
}
