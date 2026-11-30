Feature: FEAT-002 Local Task Persistence

  @FEAT-002 @FAC-001
  Scenario: New and previously saved tasks keep their details after a refresh
    Given an employee has active and completed tasks saved in the current browser profile
    When the employee creates another task as Active and refreshes the page
    Then the new task and all previously saved tasks appear in the task list
    And each task keeps its original title, description, due date, and priority
    And each task keeps the status it had when it was created

  @FEAT-002 @FAC-003
  Scenario: Tasks do not appear in a different browser profile
    Given an employee has different tasks saved in two separate browser profiles
    When the employee opens the task list in the second profile
    Then the tasks saved in the first profile are not shown
    And the second profile shows only its own saved tasks

  @FEAT-002 @FAC-004
  Scenario: Creating, viewing, and filtering tasks does not send task data to a server
    Given an employee has active and completed tasks in the current browser profile
    When the employee creates a task with details distinct from the saved tasks
    And the employee views the task list and switches between Active, Completed, and All
    Then no task data is sent to a backend API during those actions

  @FEAT-002 @FAC-005
  Scenario: Tasks stay in the current profile and viewing or filtering does not write to storage
    Given an employee has active and completed tasks saved in the current browser profile
    When the employee creates another task in that profile
    Then the new task is saved alongside the existing tasks in the profile's usual browser storage
    When the employee refreshes the page, views the task list, and switches filters
    Then viewing and filtering do not write to browser storage or change the saved collection
    When the employee opens the task list in a separate profile with no saved tasks
    Then that profile's list is empty and the original profile still has all its saved tasks
