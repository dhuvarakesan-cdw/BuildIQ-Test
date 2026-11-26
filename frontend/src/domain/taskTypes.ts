export type TaskStatus = 'pending' | 'in-progress' | 'completed';

export type TaskPriority = 'high' | 'medium' | 'low';

export type Task = {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  tags?: string[];
};
