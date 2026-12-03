import { useRef, useState } from 'react';

import {
  Task,
  TaskFilter,
  TaskId,
  TaskInput,
  TaskValidationErrors,
  createTask as createDomainTask,
  filterTasks,
  isTaskOverdue,
  replaceTaskFields,
  validateTaskInput,
} from '../domain/task';
import {
  TASK_STORAGE_PRIVACY,
  readTasks,
  writeTasks,
} from '../storage/localTaskStorage';

const TASK_PERSISTENCE_ERROR_MESSAGE =
  'Tasks changed here, but this browser could not save them for refresh.';

const TASK_UPDATE_PERSISTENCE_ERROR_MESSAGE = 'This browser could not save the task edit.';

export interface TaskCounts {
  all: number;
  active: number;
  completed: number;
  overdueActive: number;
}

export interface UseTasksOptions {
  initialTasks?: readonly Task[];
  today?: Date | string;
}

export const TASK_PERSISTENCE_MODE = TASK_STORAGE_PRIVACY.persistence;

export type TaskUpdateResult =
  | { ok: true }
  | { ok: false; reason: 'validation'; errors: TaskValidationErrors }
  | { ok: false; reason: 'not-found' | 'persistence'; error: string };

export interface UseTasksResult {
  tasks: Task[];
  visibleTasks: Task[];
  filter: TaskFilter;
  validationErrors: TaskValidationErrors;
  persistenceError: string | null;
  counts: TaskCounts;
  createTask: (input: TaskInput) => boolean;
  updateTask: (taskId: TaskId, input: Required<TaskInput>) => TaskUpdateResult;
  setFilter: (filter: TaskFilter) => void;
}

export const useTasks = (options: UseTasksOptions = {}): UseTasksResult => {
  const { today = new Date() } = options;
  const [tasks, setTasks] = useState<Task[]>(() => (
    options.initialTasks === undefined ? readTasks() : [...options.initialTasks]
  ));
  const tasksRef = useRef(tasks);
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [validationErrors, setValidationErrors] =
    useState<TaskValidationErrors>({});
  const [persistenceError, setPersistenceError] = useState<string | null>(null);

  const activeTasks = filterTasks(tasks, 'active');
  const completedTasks = filterTasks(tasks, 'completed');
  const visibleTasks = filterTasks(tasks, filter);
  const counts: TaskCounts = {
    all: tasks.length,
    active: activeTasks.length,
    completed: completedTasks.length,
    overdueActive: tasks.filter((task) => isTaskOverdue(task, today)).length,
  };

  const createTask = (input: TaskInput): boolean => {
    const validationResult = validateTaskInput(input);

    if (!validationResult.isValid) {
      setValidationErrors(validationResult.errors);
      return false;
    }

    const createdTask = createDomainTask(validationResult.value);
    const nextTasks = [...tasksRef.current, createdTask];
    tasksRef.current = nextTasks;
    setTasks(nextTasks);
    const saved = writeTasks(nextTasks);
    setPersistenceError(saved ? null : TASK_PERSISTENCE_ERROR_MESSAGE);
    setValidationErrors({});

    return true;
  };

  const updateTask: UseTasksResult['updateTask'] = (taskId, input) => {
    const validation = validateTaskInput(input);

    if (!validation.isValid) {
      return { ok: false, reason: 'validation', errors: validation.errors };
    }

    const nextTasks = replaceTaskFields(tasksRef.current, taskId, validation.value);

    if (nextTasks === null) {
      return { ok: false, reason: 'not-found', error: 'This task no longer exists.' };
    }

    if (!writeTasks(nextTasks)) {
      return { ok: false, reason: 'persistence', error: TASK_UPDATE_PERSISTENCE_ERROR_MESSAGE };
    }

    tasksRef.current = nextTasks;
    setTasks(nextTasks);
    setPersistenceError(null);

    return { ok: true };
  };

  return {
    tasks,
    visibleTasks,
    filter,
    validationErrors,
    persistenceError,
    counts,
    createTask,
    updateTask,
    setFilter,
  };
};
