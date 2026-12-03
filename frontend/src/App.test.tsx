import { fireEvent, render, screen, within } from '@testing-library/react';

import App from './App';
import type { Task } from './domain/task';
import { LOCAL_TASK_STORAGE_KEY } from './storage/localTaskStorage';

beforeEach(() => {
  localStorage.clear();
});

describe('App foundation shell', () => {
  /**
   * run_id: 35306f6022d14dfd8e12d63556bf03ad; task_id: TASK-004;
   * AC-006: verifies the product shell, skip link, and main landmark render.
   */
  it('renders the product shell with accessible navigation landmarks', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Daily Tasks' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to main content' }))
      .toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('navigation', { name: 'Primary' }))
      .toBeInTheDocument();
    expect(screen.getByRole('main', { name: 'Today' })).toHaveAttribute(
      'id',
      'main-content',
    );
  });

  /**
   * run_id: 35306f6022d14dfd8e12d63556bf03ad; task_id: TASK-004;
   * AC-006: verifies no backend endpoint, auth UI, or account flow is rendered.
   */
  it('omits backend endpoints, authentication controls, and account flows', () => {
    const { container } = render(<App />);

    expect(container.querySelector(
      'a[href^="/api"], a[href^="http"], form[action], button[formaction]',
    )).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/email|password/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', {
        name: /sign in|log in|log out|create account|account settings/i,
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', {
        name: /sign in|log in|create account|profile|account/i,
      }),
    ).not.toBeInTheDocument();
  });

  /**
   * run_id: 1490a92254cb4fdaaa8bd2b6c9befd11; task_id: TASK-003;
   * AC-006: verifies the UI explains browser-profile localStorage persistence
   * and confirms there is no backend service, account, auth, or sync behavior.
   */
  it('communicates local-only browser-profile storage and no backend use', () => {
    render(<App />);

    expect(screen.getByRole('heading', {
      level: 3,
      name: 'Stored only in this browser profile',
    })).toBeInTheDocument();
    expect(screen.getByText(
      /saved in this browser profile with localStorage under the ptma\.tasks\.v1 key/i,
    )).toBeInTheDocument();
    expect(screen.getByText(
      /no backend services, accounts, authentication, analytics, telemetry, or cross-device sync are used/i,
    )).toBeInTheDocument();
    expect(screen.getByText('Saved tasks remain after refresh.')).toBeInTheDocument();
    expect(screen.getByText(
      /not available from another browser profile or another device/i,
    )).toBeInTheDocument();
  });

  /** run_id: da365a4b8ebf4bd9a0e6bc148b2e8ef2; task_id: TASK-002; AC-003:
   * Verifies both initial statuses are saved, displayed, and filterable.
   */
  it('creates both initial statuses, displays them, and filters them', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Plan launch' },
    });
    fireEvent.change(screen.getByLabelText('Description'), {
      target: { value: 'Confirm room setup' },
    });
    fireEvent.change(screen.getByLabelText('Due date'), {
      target: { value: '9999-12-31' },
    });
    fireEvent.change(screen.getByLabelText('Priority'), {
      target: { value: 'high' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save task' }));

    const taskList = screen.getByRole('list', { name: 'Saved tasks' });
    expect(within(taskList).getByRole('heading', { name: 'Plan launch' }))
      .toBeInTheDocument();
    expect(within(taskList).getByText('Confirm room setup')).toBeInTheDocument();
    expect(within(taskList).getByText('9999-12-31')).toBeInTheDocument();
    expect(within(taskList).getByText('High')).toBeInTheDocument();

    expect(within(taskList).getByText('Active', { exact: true })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Finalize launch plan' },
    });
    fireEvent.click(screen.getByLabelText('Completed'));
    fireEvent.click(screen.getByRole('button', { name: 'Save task' }));

    const [activeItem, completedItem] = within(taskList).getAllByRole('listitem');
    expect(within(activeItem).getByRole('heading', { name: 'Plan launch' }))
      .toBeInTheDocument();
    expect(within(activeItem).getByText('Active', { exact: true })).toBeInTheDocument();
    expect(within(completedItem).getByRole('heading', { name: 'Finalize launch plan' }))
      .toBeInTheDocument();
    expect(within(completedItem).getByText('Completed', { exact: true }))
      .toBeInTheDocument();

    expect(within(taskList).getAllByRole('button')).toHaveLength(2);
    for (const role of ['link', 'checkbox', 'switch', 'combobox', 'textbox']) {
      expect(within(taskList).queryByRole(role)).not.toBeInTheDocument();
    }

    const filters = within(screen.getByRole('group', { name: 'Filter saved tasks' }));
    const visibleTaskTitles = () => within(taskList).getAllByRole('heading')
      .map((heading) => heading.textContent);
    fireEvent.click(filters.getByRole('button', { name: 'Active 1' }));
    expect(visibleTaskTitles()).toEqual(['Plan launch']);
    expect(screen.getByText('Showing 1 active of 2 total tasks.')).toBeInTheDocument();

    fireEvent.click(filters.getByRole('button', { name: 'Completed 1' }));
    expect(visibleTaskTitles()).toEqual(['Finalize launch plan']);
    expect(screen.getByText('Showing 1 completed of 2 total tasks.')).toBeInTheDocument();

    fireEvent.click(filters.getByRole('button', { name: 'All 2' }));
    expect(visibleTaskTitles()).toEqual(['Plan launch', 'Finalize launch plan']);
  });

  /** run_id: da365a4b8ebf4bd9a0e6bc148b2e8ef2; task_id: TASK-001; AC-002:
   * Verifies visible, accessible title validation on an invalid creation.
   */
  it('shows validation and skips saving when the title is empty', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Save task' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Title is required.');
    expect(screen.getByLabelText('Title')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.queryByRole('list', { name: 'Saved tasks' }))
      .not.toBeInTheDocument();
    expect(screen.getByText('No tasks saved yet.')).toBeInTheDocument();
  });

  /**
   * run_id: 28e480edc100444a9a45357f6e97dcb1; task_id: TASK-004;
   * AC-009: verifies all, active, and completed filters show matching tasks
   * and a filter-specific empty state when no task matches.
   */
  it('filters saved tasks and shows filter-specific empty states', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Call supplier' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save task' }));
    fireEvent.click(screen.getByRole('button', { name: /Active/ }));
    expect(screen.getByRole('button', { name: /Active/ }))
      .toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { name: 'Call supplier' }))
      .toBeInTheDocument();
    expect(screen.getByText('Showing 1 active of 1 total tasks.'))
      .toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Completed/ }));
    expect(screen.queryByRole('heading', { name: 'Call supplier' }))
      .not.toBeInTheDocument();

    expect(screen.getByText('No completed tasks match this filter.'))
      .toBeInTheDocument();
  });
});

const seedEditableTask = (completed = false) => {
  const task: Task = {
    id: 'editable-task',
    title: 'Prepare agenda',
    description: 'Collect discussion topics',
    dueDate: '2099-07-10',
    priority: 'high',
    completed,
    createdAt: '2026-12-01T09:00:00.000Z',
  };
  localStorage.setItem(LOCAL_TASK_STORAGE_KEY, JSON.stringify([task]));
  return task;
};

const findEditForm = () => screen.getByRole('form', { name: 'Edit task' });

describe('Saved task editing', () => {
  /**
   * run_id: 65169f38966a49788304ba794e4da00c; task_id: TASK-002; AC-004:
   * Verifies prefilling for both statuses, discarding the draft, and committing all five fields.
   */
  it.each([false, true])('edits a task with initial completed=%s', (completed) => {
    const original = seedEditableTask(completed);
    render(<App />);

    const editButton = screen.getByRole('button', { name: `Edit ${original.title}` });
    fireEvent.click(editButton);
    const initialEditor = within(findEditForm());
    expect(initialEditor.getByLabelText('Edit title')).toHaveValue(original.title);
    expect(initialEditor.getByLabelText('Edit description')).toHaveValue(original.description);
    expect(initialEditor.getByLabelText('Edit due date')).toHaveValue(original.dueDate);
    expect(initialEditor.getByLabelText('Edit priority')).toHaveValue(original.priority);
    expect(initialEditor.getByLabelText('Edit completed')).toHaveProperty('checked', completed);
    expect(screen.getByLabelText('Title')).toHaveValue('');

    fireEvent.change(initialEditor.getByLabelText('Edit title'), {
      target: { value: 'Discard this' },
    });
    expect(screen.getByRole('heading', { name: original.title })).toBeInTheDocument();
    const write = jest.spyOn(Storage.prototype, 'setItem');
    try {
      fireEvent.click(initialEditor.getByRole('button', { name: 'Cancel' }));
      expect(write).not.toHaveBeenCalled();
    } finally {
      write.mockRestore();
    }
    expect(screen.queryByRole('form', { name: 'Edit task' })).not.toBeInTheDocument();
    expect(editButton).toHaveFocus();
    expect(localStorage.getItem(LOCAL_TASK_STORAGE_KEY)).toBe(JSON.stringify([original]));

    fireEvent.click(editButton);
    const editor = within(findEditForm());
    const changes = {
      title: 'Share agenda',
      description: 'Send to attendees',
      dueDate: '2099-08-05',
      priority: 'low',
      completed: !completed,
    };
    expect(editor.getByLabelText('Edit title')).toHaveValue(original.title);
    for (const [label, value] of [
      ['Edit title', changes.title],
      ['Edit description', changes.description],
      ['Edit due date', changes.dueDate],
      ['Edit priority', changes.priority],
    ]) {
      fireEvent.change(editor.getByLabelText(label), { target: { value } });
    }
    fireEvent.click(editor.getByLabelText('Edit completed'));
    fireEvent.click(editor.getByRole('button', { name: 'Save changes' }));

    expect(screen.queryByRole('form', { name: 'Edit task' })).not.toBeInTheDocument();
    const list = within(screen.getByRole('list', { name: 'Saved tasks' }));
    expect(list.getByRole('heading', { name: changes.title })).toBeInTheDocument();
    expect(list.getByText(changes.description)).toBeInTheDocument();
    expect(list.getByText(changes.dueDate)).toBeInTheDocument();
    expect(list.getByText('Low')).toBeInTheDocument();
    expect(list.getByText(changes.completed ? 'Completed' : 'Active')).toBeInTheDocument();
    expect(list.getByRole('button', { name: `Edit ${changes.title}` })).toHaveFocus();
    expect(localStorage.getItem(LOCAL_TASK_STORAGE_KEY))
      .toBe(JSON.stringify([{ ...original, ...changes }]));
  });

  /**
   * run_id: 65169f38966a49788304ba794e4da00c; task_id: TASK-002; AC-005:
   * Verifies validation and write failures surface an alert without discarding or saving drafts.
   */
  it('keeps the draft and original task after validation and storage failures', () => {
    const original = seedEditableTask();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: `Edit ${original.title}` }));

    const editor = within(findEditForm());
    const title = editor.getByLabelText('Edit title');
    const description = editor.getByLabelText('Edit description');
    const save = editor.getByRole('button', { name: 'Save changes' });
    fireEvent.change(title, { target: { value: '   ' } });
    fireEvent.change(description, { target: { value: 'Retain this draft' } });

    const write = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full.', 'QuotaExceededError');
    });
    try {
      fireEvent.click(save);
      expect(write).not.toHaveBeenCalled();
      expect(editor.getByRole('alert')).toHaveTextContent('Title is required.');
      expect(title).toHaveAttribute('aria-invalid', 'true');
      expect(title).toHaveValue('   ');
      expect(screen.getByRole('heading', { name: original.title })).toBeInTheDocument();

      fireEvent.change(title, { target: { value: 'Retry agenda' } });
      fireEvent.click(save);
      expect(write).toHaveBeenCalledTimes(1);
      expect(editor.getByRole('alert'))
        .toHaveTextContent('This browser could not save the task edit.');
      expect(title).toHaveValue('Retry agenda');
      expect(description).toHaveValue('Retain this draft');
      expect(screen.getByRole('heading', { name: original.title })).toBeInTheDocument();
      expect(screen.queryByText(/Changes to .* saved/)).not.toBeInTheDocument();
      expect(localStorage.getItem(LOCAL_TASK_STORAGE_KEY)).toBe(JSON.stringify([original]));
    } finally {
      write.mockRestore();
    }
  });

  /**
   * run_id: 65169f38966a49788304ba794e4da00c; task_id: TASK-002; AC-006:
   * Verifies native submit targets and focus restoration when the edited row leaves the filter.
   */
  it('moves focus from Edit to the title and back to the filter when the row leaves', () => {
    const original = seedEditableTask();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Active 1' }));
    const editButton = screen.getByRole('button', { name: `Edit ${original.title}` });
    editButton.focus();
    fireEvent.click(editButton);

    const form = findEditForm();
    const editor = within(form);
    expect(editor.getByLabelText('Edit title')).toHaveFocus();
    expect(editor.getByRole('button', { name: 'Save changes' })).toHaveAttribute('type', 'submit');
    fireEvent.click(editor.getByLabelText('Edit completed'));
    fireEvent.submit(form);

    expect(editButton).not.toBeInTheDocument();
    expect(form).not.toBeInTheDocument();
    const activeFilter = screen.getByRole('button', { name: 'Active 0' });
    expect(activeFilter).toHaveAttribute('aria-pressed', 'true');
    expect(activeFilter).toHaveFocus();
    expect(screen.getByText('No active tasks match this filter.')).toBeInTheDocument();
  });
});
