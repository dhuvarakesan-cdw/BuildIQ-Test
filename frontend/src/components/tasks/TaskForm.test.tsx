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

  /** run_id: da365a4b8ebf4bd9a0e6bc148b2e8ef2; task_id: TASK-001; AC-002:
   * Verifies title error semantics and draft retention after invalid submission.
   */
  it('shows accessible title validation without clearing the draft', () => {
    const onCreateTask = jest.fn(() => false);

    render(
      <TaskForm
        validationErrors={{ title: 'Title is required.' }}
        onCreateTask={onCreateTask}
      />,
    );

    const titleInput = screen.getByLabelText('Title');
    const alert = screen.getByRole('alert');

    fireEvent.change(titleInput, {
      target: { value: '   ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save task' }));

    expect(alert).toHaveTextContent('Title is required.');
    expect(titleInput).toHaveAttribute('aria-invalid', 'true');
    expect(titleInput).toHaveAccessibleDescription('Title is required.');
    expect(titleInput).toHaveValue('   ');
    expect(onCreateTask).toHaveBeenCalledWith({
      title: '   ',
      description: '',
      dueDate: '',
      priority: 'medium',
      completed: false,
    });
  });
});
