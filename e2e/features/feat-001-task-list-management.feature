Feature: FEAT-001 Task List Management

  @FEAT-001 @FAC-001
  Scenario: Create a task with every supported detail
    Given an employee is on the task list page
    When the employee saves a new task with a title, description, due date, priority, and initial status
    Then the read-only task list shows the saved task with all those details

  @FEAT-001 @FAC-002
  Scenario: Reject empty titles while creating
    Given an employee is filling out the form for a new task
    When the employee tries to save it without a title
    Then no new task is added
    And a visible title validation message is shown

  @FEAT-001 @FAC-003
  Scenario: Create a task without a due date
    Given an employee is filling out the form for a new task
    When the employee saves the task with a title and leaves the due date blank
    Then the task is saved into the list
    And the saved task clearly shows that no due date is set

  @FEAT-001 @FAC-004
  Scenario: Filter all, active, completed, and empty task lists
    Given an employee has both active and completed tasks
    When the employee chooses All
    Then active and completed tasks are shown together
    When the employee chooses Active
    Then only active tasks are shown
    When the employee chooses Completed
    Then only completed tasks are shown
    Given the employee opens a task list with only completed tasks
    When the employee chooses Active
    Then a visible empty-state message is shown

  @FEAT-001 @FAC-008
  Scenario: Distinguish active overdue tasks from non-overdue tasks
    Given it is November 27, 2026 and the employee has tasks with and without due dates
    When the employee reviews the saved task list
    Then an active task with a past due date is visually marked overdue
    And a completed task with a past due date is not treated as active overdue
    And a task without a due date is not treated as active overdue

  @FEAT-001 @FAC-009
  Scenario: Create, view, and filter tasks using only the keyboard
    Given an employee is using only the keyboard on an empty task list
    When the employee reaches each labeled form field and saves a completed task
    Then the saved task and its details are visible in the read-only list
    When the employee submits the form again without a title using the keyboard
    Then a visible title validation message is shown
    When the employee selects Active using the keyboard
    Then a visible empty-state message is shown
    When the employee selects Completed using the keyboard
    Then the saved task is visible again

  @FEAT-001 @FAC-010
  Scenario: Use task management on desktop and mobile viewports
    Given an employee opens the task list in a desktop-width browser
    When the employee creates a task, views it in the read-only list, and switches filters
    Then the form, list, and filters remain usable without horizontal scrolling
    Given the employee opens the task list in a mobile-width browser
    When the employee creates a task, views it in the read-only list, and switches filters
    Then the form, list, and filters remain usable without horizontal scrolling

  @FEAT-001 @FAC-011
  Scenario: Saved active and completed tasks are read-only
    Given an employee has a saved active task and a saved completed task
    When the employee views both saved tasks and navigates the page using the keyboard
    Then neither task shows a control to edit, delete, or change its completion status
    And keyboard navigation does not reach any such control for either task

  @FEAT-001 @FAC-012
  Scenario: Find new tasks under All and their initial status filters
    Given an employee starts with an empty task list
    When the employee saves one new task as active and another as completed
    And the employee chooses All
    Then both new tasks are visible
    When the employee chooses Active
    Then the new active task is visible and the new completed task is not
    When the employee chooses Completed
    Then the new completed task is visible and the new active task is not
