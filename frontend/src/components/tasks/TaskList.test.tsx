import { fireEvent, render, screen, within } from '@testing-library/react';

import type { Task } from '../../domain/task';
import TaskList from './TaskList';

const createTaskFixture = (overrides: Partial<Task> = {}): Task => ({
  id: 'task-1',
  title: 'Task fixture',
  description: '',
  dueDate: '',
  priority: 'medium',
  completed: false,
  createdAt: '2026-11-27T00:00:00.000Z',
  ...overrides,
});

describe('TaskList', () => {
  /**
   * run_id: 28e480edc100444a9a45357f6e97dcb1; task_id: TASK-006;
   * AC-014: verifies filter-specific empty states are rendered with status
   * semantics when no task matches the selected filter.
   */
  it.each([
    ['all' as const, 'No tasks saved yet.'],
    ['active' as const, 'No active tasks match this filter.'],
    ['completed' as const, 'No completed tasks match this filter.'],
  ])('shows the %s empty state', (filter, message) => {
    render(
      <TaskList
        filter={filter}
        today="2026-11-27"
        tasks={[]}
        onEdit={jest.fn()}
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent(message);
    expect(screen.queryByRole('list', { name: 'Saved tasks' }))
      .not.toBeInTheDocument();
  });

  /** run_id: da365a4b8ebf4bd9a0e6bc148b2e8ef2; task_id: TASK-001; AC-002:
   * Verifies task metadata and FAC-008 active-only overdue cues.
   * run_id: 65169f38966a49788304ba794e4da00c; task_id: TASK-003; AC-007:
   * Verifies Edit passes each card's identity and no Delete action is offered.
   */
  it('renders task metadata, overdue states, and an Edit action for each card', () => {
    const onEdit = jest.fn();
    const tasks = [
      createTaskFixture({
        id: 'task-1',
        title: 'Renew permit',
        dueDate: '2026-11-26',
      }),
      createTaskFixture({
        id: 'task-2',
        title: 'File old receipt',
        completed: true,
        dueDate: '2026-11-25',
      }),
      createTaskFixture({
        id: 'task-3',
        title: 'Brainstorm ideas',
      }),
    ];
    render(
      <TaskList
        filter="all"
        today="2026-11-27"
        onEdit={onEdit}
        tasks={tasks}
      />,
    );

    const list = screen.getByRole('list', { name: 'Saved tasks' });
    const items = screen.getAllByRole('listitem');

    expect(items[0]).toHaveClass('task-card-overdue');
    expect(items[0]).toHaveAttribute('data-overdue', 'true');
    expect(items[0]).toHaveTextContent('Active overdue');
    expect(items[1]).toHaveClass('task-card-completed');
    expect(items[1]).toHaveAttribute('data-overdue', 'false');
    expect(items[2]).toHaveClass('task-card-active');
    expect(items[2]).toHaveAttribute('data-overdue', 'false');
    expect(within(items[2]).getByText('No due date')).toBeInTheDocument();
    expect(within(items[2]).getByText('Medium')).toBeInTheDocument();
    expect(within(list).queryByRole('button', { name: /delete|remove/i }))
      .not.toBeInTheDocument();
    tasks.forEach((task, index) => {
      const editButton = within(items[index]).getByRole('button', { name: `Edit ${task.title}` });
      fireEvent.click(editButton);
      expect(onEdit).toHaveBeenNthCalledWith(index + 1, task.id, editButton);
    });
  });
});
