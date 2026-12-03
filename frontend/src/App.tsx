import { useLayoutEffect, useRef, useState } from 'react';

import LocalDataNotice from './components/privacy/LocalDataNotice';
import TaskEditForm from './components/tasks/TaskEditForm';
import TaskFilters from './components/tasks/TaskFilters';
import TaskForm from './components/tasks/TaskForm';
import TaskList from './components/tasks/TaskList';
import TaskSummary from './components/tasks/TaskSummary';
import type { TaskId } from './domain/task';
import { useTasks } from './hooks/useTasks';

type NavigationTarget = 'today' | 'tasks' | 'localData';
type ThemeMode = 'light' | 'calm';
type Persona = 'planner' | 'caretaker' | 'student';

type NavigationItem = {
  id: NavigationTarget;
  label: string;
  description: string;
};

const navigationItems: NavigationItem[] = [
  {
    id: 'today',
    label: 'Today',
    description: 'Current focus and quick task review',
  },
  {
    id: 'tasks',
    label: 'Tasks',
    description: 'Task placeholder ready for local entries',
  },
  {
    id: 'localData',
    label: 'Local data',
    description: 'Browser-only storage status and controls',
  },
];

const personaLabels: Record<Persona, string> = {
  planner: 'Planner',
  caretaker: 'Caretaker',
  student: 'Student',
};

export default function App() {
  const [activeTarget, setActiveTarget] = useState<NavigationTarget>('today');
  const [persona, setPersona] = useState<Persona>('planner');
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [taskFeedback, setTaskFeedback] = useState(
    'Task workspace ready for keyboard use.',
  );
  const [editingTaskId, setEditingTaskId] = useState<TaskId | null>(null);
  const editTriggerRef = useRef<HTMLButtonElement>(null);
  const taskListPanelRef = useRef<HTMLElement>(null);
  const tasksState = useTasks();
  const editingTask = tasksState.tasks.find((task) => task.id === editingTaskId);
  const activeNavigation = navigationItems.find(
    (item) => item.id === activeTarget,
  );
  const currentSectionTitle = activeNavigation?.label ?? 'Today';
  const visibleTaskFeedback = tasksState.persistenceError ?? taskFeedback;

  useLayoutEffect(() => {
    const trigger = editTriggerRef.current;

    if (editingTaskId !== null || trigger === null) {
      return;
    }

    if (trigger.isConnected) {
      trigger.focus();
    } else {
      taskListPanelRef.current
        ?.querySelector<HTMLButtonElement>('.filter-button[aria-pressed="true"]')
        ?.focus();
    }

    editTriggerRef.current = null;
  }, [editingTaskId]);

  const handleCreateTask: typeof tasksState.createTask = (input) => {
    const didCreate = tasksState.createTask(input);

    setTaskFeedback(
      didCreate
        ? `Task "${input.title.trim()}" saved.`
        : 'Enter a task title before saving.',
    );

    return didCreate;
  };

  const handleFilterChange: typeof tasksState.setFilter = (filter) => {
    tasksState.setFilter(filter);
    setTaskFeedback(`Showing ${filter} tasks.`);
  };

  const handleEditTask = (taskId: TaskId, trigger: HTMLButtonElement) => {
    editTriggerRef.current = trigger;
    setEditingTaskId(taskId);
    setTaskFeedback('Editing task.');
  };

  const handleSaveEdit: typeof tasksState.updateTask = (taskId, input) => {
    const result = tasksState.updateTask(taskId, input);

    if (result.ok) {
      setEditingTaskId(null);
      setTaskFeedback(`Changes to "${input.title.trim()}" saved.`);
    }

    return result;
  };

  const handleCancelEdit = () => {
    setEditingTaskId(null);
    setTaskFeedback('Task edit canceled.');
  };

  return (
    <div className="app-shell" data-theme={themeMode}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="topbar" aria-label="Application header">
        <div className="brand-lockup" aria-label="Daily Tasks home">
          <span className="brand-mark" aria-hidden="true">
            DT
          </span>
          <div>
            <p className="brand-kicker">Local task tracker</p>
            <h1>Daily Tasks</h1>
          </div>
        </div>

        <div className="topbar-controls" aria-label="Shell preferences">
          <label className="field-control" htmlFor="persona-select">
            <span>Persona</span>
            <select
              id="persona-select"
              value={persona}
              onChange={(event) => setPersona(event.target.value as Persona)}
            >
              <option value="planner">{personaLabels.planner}</option>
              <option value="caretaker">{personaLabels.caretaker}</option>
              <option value="student">{personaLabels.student}</option>
            </select>
          </label>

          <button
            type="button"
            className="theme-toggle"
            aria-pressed={themeMode === 'calm'}
            onClick={() => {
              setThemeMode((current) => (current === 'light' ? 'calm' : 'light'));
            }}
          >
            Calm theme
          </button>
        </div>
      </header>

      <div className="shell-layout">
        <aside className="sidebar" aria-label="Workspace navigation">
          <nav className="primary-nav" aria-label="Primary">
            {navigationItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className="nav-button"
                aria-current={activeTarget === item.id ? 'page' : undefined}
                onClick={() => setActiveTarget(item.id)}
              >
                <span className="nav-label">{item.label}</span>
                <span className="nav-description">{item.description}</span>
              </button>
            ))}
          </nav>
        </aside>

        <main
          id="main-content"
          className="main-content"
          aria-labelledby="main-heading"
          tabIndex={-1}
        >
          <section className="hero-panel" aria-labelledby="main-heading">
            <p className="section-kicker">{personaLabels[persona]} workspace</p>
            <h2 id="main-heading">{currentSectionTitle}</h2>
            <p className="section-lead">
              Create, review, and edit local tasks without accounts or a backend service.
            </p>
            <TaskSummary counts={tasksState.counts} />
          </section>

          <LocalDataNotice />

          <section
            className="content-grid"
            aria-label="Task creation and saved tasks"
          >
            <TaskForm
              validationErrors={tasksState.validationErrors}
              onCreateTask={handleCreateTask}
            />

            <article
              ref={taskListPanelRef}
              className="task-list-panel"
              aria-labelledby="task-list-heading"
            >
              <p className="section-kicker">Task list</p>
              <h3 id="task-list-heading">Saved tasks</h3>
              <p className="task-feedback" role="status" aria-live="polite">
                {visibleTaskFeedback}
              </p>
              <TaskFilters
                activeFilter={tasksState.filter}
                counts={tasksState.counts}
                visibleCount={tasksState.visibleTasks.length}
                onFilterChange={handleFilterChange}
              />
              {editingTask && (
                <TaskEditForm
                  key={editingTask.id}
                  task={editingTask}
                  onSave={handleSaveEdit}
                  onCancel={handleCancelEdit}
                />
              )}
              <TaskList
                filter={tasksState.filter}
                tasks={tasksState.visibleTasks}
                onEdit={handleEditTask}
              />
            </article>
          </section>
        </main>
      </div>
    </div>
  );
}
