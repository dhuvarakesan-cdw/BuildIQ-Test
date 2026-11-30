import { useRef, useState } from 'react';

import {
  Task,
  TaskFilter,
  TaskInput,
  TaskValidationErrors,
  createTask as createDomainTask,
  filterTasks,
  isTaskOverdue,
  validateTaskInput,
} from '../domain/task';
import {
  TASK_STORAGE_PRIVACY,
  readTasks,
  writeTasks,
} from '../storage/localTaskStorage';

const TASK_PERSISTENCE_ERROR_MESSAGE =
  'Tasks changed here, but this browser could not save them for refresh.';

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

export interface UseTasksResult {
  tasks: Task[];
  visibleTasks: Task[];
  filter: TaskFilter;
  validationErrors: TaskValidationErrors;
  persistenceError: string | null;
  counts: TaskCounts;
  createTask: (input: TaskInput) => boolean;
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

  return {
    tasks,
    visibleTasks,
    filter,
    validationErrors,
    persistenceError,
    counts,
    createTask,
    setFilter,
  };
};
