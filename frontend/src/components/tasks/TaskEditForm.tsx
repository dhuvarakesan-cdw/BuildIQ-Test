import { useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react';

import { TASK_PRIORITIES, type NormalizedTaskInput, type Task } from '../../domain/task';
import type { TaskUpdateResult, UseTasksResult } from '../../hooks/useTasks';

interface TaskEditFormProps {
  task: Task;
  onSave: UseTasksResult['updateTask'];
  onCancel: () => void;
}

const priorityLabels: Record<Task['priority'], string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export default function TaskEditForm({ task, onSave, onCancel }: TaskEditFormProps) {
  const formId = useId();
  const headingId = `${formId}-heading`;
  const titleId = `${formId}-title`;
  const titleErrorId = `${titleId}-error`;
  const descriptionId = `${formId}-description`;
  const dueDateId = `${formId}-due-date`;
  const priorityId = `${formId}-priority`;
  const completedId = `${formId}-completed`;
  const titleRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<NormalizedTaskInput>(() => {
    const { title, description, dueDate, priority, completed } = task;
    return { title, description, dueDate, priority, completed };
  });
  const [failure, setFailure] = useState<Extract<TaskUpdateResult, { ok: false }> | null>(null);
  const titleError = failure?.reason === 'validation' ? failure.errors.title : undefined;
  const saveError = failure && failure.reason !== 'validation' ? failure.error : undefined;

  useLayoutEffect(() => {
    titleRef.current?.focus();
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onSave(task.id, draft);

    if (!result.ok) {
      setFailure(result);

      if (result.reason === 'validation' && result.errors.title) {
        titleRef.current?.focus();
      }
    }
  };

  return (
    <form
      className="task-form task-edit-form"
      aria-labelledby={headingId}
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="task-form-heading">
        <h3 id={headingId}>Edit task</h3>
      </div>

      <div className="form-field">
        <label htmlFor={titleId}>Edit title</label>
        <input
          ref={titleRef}
          id={titleId}
          type="text"
          value={draft.title}
          aria-invalid={titleError ? true : undefined}
          aria-describedby={titleError ? titleErrorId : undefined}
          onChange={(event) => {
            const { value } = event.currentTarget;
            setDraft((current) => ({ ...current, title: value }));
          }}
        />
        {titleError && (
          <p id={titleErrorId} className="field-error" role="alert">
            {titleError}
          </p>
        )}
      </div>

      <div className="form-field">
        <label htmlFor={descriptionId}>Edit description</label>
        <textarea
          id={descriptionId}
          value={draft.description}
          rows={4}
          onChange={(event) => {
            const { value } = event.currentTarget;
            setDraft((current) => ({ ...current, description: value }));
          }}
        />
      </div>

      <div className="form-row">
        <div className="form-field">
          <label htmlFor={dueDateId}>Edit due date</label>
          <input
            id={dueDateId}
            type="date"
            value={draft.dueDate}
            onChange={(event) => {
              const { value } = event.currentTarget;
              setDraft((current) => ({ ...current, dueDate: value }));
            }}
          />
        </div>

        <div className="form-field">
          <label htmlFor={priorityId}>Edit priority</label>
          <select
            id={priorityId}
            value={draft.priority}
            onChange={(event) => {
              const priority = event.currentTarget.value as Task['priority'];
              setDraft((current) => ({ ...current, priority }));
            }}
          >
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>{priorityLabels[priority]}</option>
            ))}
          </select>
        </div>
      </div>

      <label className="checkbox-field" htmlFor={completedId}>
        <input
          id={completedId}
          type="checkbox"
          checked={draft.completed}
          onChange={(event) => {
            const { checked } = event.currentTarget;
            setDraft((current) => ({ ...current, completed: checked }));
          }}
        />
        Edit completed
      </label>

      {saveError && <p className="field-error" role="alert">{saveError}</p>}

      <div className="form-actions">
        <button type="submit" className="primary-action">Save changes</button>
        <button type="button" className="secondary-action" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
