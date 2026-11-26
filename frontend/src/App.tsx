type TaskViewId = 'dashboard' | 'tasks' | 'create';

type TaskView = {
  title: string;
  lead: string;
  detail: string;
};

const taskViews: Record<TaskViewId, TaskView> = {
  dashboard: {
    title: 'Dashboard',
    lead: 'A focused summary for today, built around tasks saved only on this device.',
    detail: 'Upcoming work, completed counts, and local progress can live here as the task model grows.',
  },
  tasks: {
    title: 'Task list',
    lead: 'A local list area for saved browser tasks.',
    detail: 'The shell is ready for filtering, reviewing, and updating tasks without adding a backend.',
  },
  create: {
    title: 'Create task',
    lead: 'A task creation area for this browser.',
    detail: 'Future form fields can attach to localStorage while keeping the page navigation intact.',
  },
};

const navigationItems: Array<{ id: TaskViewId; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'tasks', label: 'Task list' },
  { id: 'create', label: 'Create task' },
];

export default function App() {
  const currentView = taskViews.dashboard;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-task-content">
        Skip to main task content
      </a>

      <aside className="shell-sidebar" aria-label="Application">
        <div className="brand-lockup">
          <p className="brand-kicker">Local task tracker</p>
          <h1>Daily Tasks</h1>
        </div>

        <nav className="primary-nav" aria-label="Primary">
          {navigationItems.map((item) => (
            <a
              key={item.id}
              className="nav-target"
              href={`#${item.id}`}
              aria-current={item.id === 'dashboard' ? 'page' : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </aside>

      <div className="shell-workspace">
        <p className="storage-note">
          Tasks stay in this browser with localStorage and clearing browser
          storage removes saved tasks.
        </p>

        <main id="main-task-content" className="task-content" tabIndex={-1}>
          <section className="view-panel" aria-labelledby="current-view-heading">
            <p className="view-kicker">Frontend only</p>
            <h2 id="current-view-heading">{currentView.title}</h2>
            <p className="view-lead">{currentView.lead}</p>
            <p>{currentView.detail}</p>
          </section>
        </main>
      </div>
    </div>
  );
}
