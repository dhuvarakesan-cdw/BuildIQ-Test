import styles from './AppShell.module.css';

type ShellDestination = {
  id: string;
  label: string;
};

const navigationItems: ShellDestination[] = [
  { id: 'task-list', label: 'Task list' },
  { id: 'create-task', label: 'Create task' },
  { id: 'organize', label: 'Organize' },
];

export default function AppShell() {
  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#task-content">
        Skip to task content
      </a>

      <header className={styles.header}>
        <div className={styles.brand}>
          <p className={styles.kicker}>Local single-user task management</p>
          <h1>Daily Tasks</h1>
          <p className={styles.headerLead}>
            Plan the day from this browser, with task data reserved for local
            storage on this device.
          </p>
        </div>

        <nav className={styles.navigation} aria-label="Primary">
          {navigationItems.map((item) => (
            <a className={styles.navLink} href={`#${item.id}`} key={item.id}>
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <main className={styles.main} id="task-content" tabIndex={-1}>
        <section
          aria-labelledby="task-list-heading"
          className={styles.section}
          id="task-list"
        >
          <p className={styles.kicker}>Task list</p>
          <h2 id="task-list-heading">Review today&apos;s work</h2>
          <p>
            Saved tasks will appear here for quick review, completion updates,
            and local-only daily planning.
          </p>
        </section>

        <section
          aria-labelledby="create-task-heading"
          className={styles.section}
          id="create-task"
        >
          <p className={styles.kicker}>Create task</p>
          <h2 id="create-task-heading">Capture the next task</h2>
          <p>
            The creation screen is reserved for adding browser-stored tasks
            without accounts, sync, or external services.
          </p>
        </section>

        <section
          aria-labelledby="organize-heading"
          className={styles.section}
          id="organize"
        >
          <p className={styles.kicker}>Organize</p>
          <h2 id="organize-heading">Shape a manageable day</h2>
          <p>
            Organization tools can group, prioritize, and filter local tasks
            while keeping the shell stable across screen sizes.
          </p>
        </section>
      </main>
    </div>
  );
}
