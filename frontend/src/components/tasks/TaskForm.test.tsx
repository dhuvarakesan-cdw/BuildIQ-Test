import { fireEvent, render, screen } from '@testing-library/react';

import TaskForm from './TaskForm';

describe('TaskForm', () => {
  /**
   * run_id: 28e480edc100444a9a45357f6e97dcb1; task_id: TASK-006;
   * AC-014: verifies the form exposes accessible labels and submits the
   * current create draft to the create command.
   */
  it('submits a labeled create form with entered values', () => {
    const onCreateTask = jest.fn(() => true);

    render(
      <TaskForm
        validationErrors={{}}
        onCreateTask={onCreateTask}
      />,
    );

    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Plan launch' },
    });
    fireEvent.change(screen.getByLabelText('Description'), {
      target: { value: 'Confirm room setup' },
    });
    fireEvent.change(screen.getByLabelText('Due date'), {
      target: { value: '2026-12-02' },
    });
    fireEvent.change(screen.getByLabelText('Priority'), {
      target: { value: 'high' },
    });
    fireEvent.click(screen.getByLabelText('Completed'));
    fireEvent.click(screen.getByRole('button', { name: 'Save task' }));

    expect(onCreateTask).toHaveBeenCalledWith({
      title: 'Plan launch',
      description: 'Confirm room setup',
      dueDate: '2026-12-02',
      priority: 'high',
      completed: true,
    });
    expect(screen.getByLabelText('Title')).toHaveValue('');
  });

  /** run_id: da365a4b8ebf4bd9a0e6bc148b2e8ef2; task_id: TASK-002; AC-003:
   * Verifies accessible title validation keeps entered metadata and initial status.
   */
  it('shows accessible title validation without clearing the draft', () => {
    const onCreateTask = jest.fn(() => false);

    const { rerender } = render(
      <TaskForm
        validationErrors={{}}
        onCreateTask={onCreateTask}
      />,
    );

    const titleInput = screen.getByLabelText('Title');
    const descriptionInput = screen.getByLabelText('Description');
    const dueDateInput = screen.getByLabelText('Due date');
    const priorityInput = screen.getByLabelText('Priority');
    const completedInput = screen.getByRole('checkbox', { name: 'Completed' });

    fireEvent.change(titleInput, {
      target: { value: '   ' },
    });
    fireEvent.change(descriptionInput, { target: { value: 'Confirm room setup' } });
    fireEvent.change(dueDateInput, { target: { value: '2026-12-02' } });
    fireEvent.change(priorityInput, { target: { value: 'high' } });
    fireEvent.click(completedInput);
    fireEvent.click(screen.getByRole('button', { name: 'Save task' }));
    rerender(
      <TaskForm
        validationErrors={{ title: 'Title is required.' }}
        onCreateTask={onCreateTask}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Title is required.');
    expect(titleInput).toHaveAttribute('aria-invalid', 'true');
    expect(titleInput).toHaveAccessibleDescription('Title is required.');
    expect(titleInput).toHaveValue('   ');
    expect(descriptionInput).toHaveValue('Confirm room setup');
    expect(dueDateInput).toHaveValue('2026-12-02');
    expect(priorityInput).toHaveValue('high');
    expect(completedInput).toBeChecked();
    expect(onCreateTask).toHaveBeenCalledWith({
      title: '   ',
      description: 'Confirm room setup',
      dueDate: '2026-12-02',
      priority: 'high',
      completed: true,
    });
  });
});
