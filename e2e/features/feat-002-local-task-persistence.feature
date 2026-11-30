Feature: FEAT-002 Local Task Persistence

  @FEAT-002 @FAC-001
  Scenario: New and previously saved tasks remain available after refresh
    Given the employee's browser profile has saved tasks with active and completed statuses
    When the employee creates another task and refreshes the page
    Then the new task and all previously saved tasks appear in the task list
    And each task keeps its original title, description, due date, priority, and status set at creation

  @FEAT-002 @FAC-003
  Scenario: Tasks do not appear in a different browser profile
    Given the employee has saved different tasks in two separate browser profiles
    When the employee opens the task list in the second browser profile
    Then tasks saved in the first browser profile are not available there
    And the second browser profile shows only its own tasks

  @FEAT-002 @FAC-004
  Scenario: Creating, viewing, and filtering tasks sends no task data to a backend API
    Given the employee's browser profile has saved tasks with distinct details
    When the employee creates a task, views the task list, and switches between Active, Completed, and All
    Then none of those actions sends any task data to a backend API

  @FEAT-002 @FAC-005
  Scenario: Created tasks stay in the current browser profile and viewing does not rewrite them
    Given the employee's current browser profile has saved tasks and a separate browser profile has none
    When the employee creates a task in the current browser profile
    Then the task is saved only in the current browser profile's existing local task storage
    When the employee refreshes the page to view the list and switches between Active, Completed, and All
    Then viewing the list and changing filters make no writes to local task storage
    And the stored task collection remains unchanged
    And the separate browser profile still has no saved tasks when the employee opens the list there
