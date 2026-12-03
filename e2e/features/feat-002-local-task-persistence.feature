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
  Scenario: Creating, viewing, filtering, and editing tasks keeps task data in the browser
    Given an employee has active and completed tasks in the current browser profile
    And outgoing browser requests are observed during the task journey
    When the employee creates a task with details distinct from the saved tasks
    And the employee views the task list and switches between Active, Completed, and All
    And the employee cancels a draft edit to a saved task
    And the browser rejects a later attempt to save an edit to that task
    And the employee then successfully saves a different edit to that task
    Then no outgoing request sends saved task details, new task details, or unsaved draft details to any network service
    And no task data is sent to an API, analytics, or telemetry service during the journey

  @FEAT-002 @FAC-005
  Scenario: Tasks stay in the current profile and viewing or filtering does not write to storage
    Given an employee has active and completed tasks saved in the current browser profile
    When the employee creates another task in that profile
    Then the new task is saved alongside the existing tasks in the profile's usual browser storage
    When the employee refreshes the page, views the task list, and switches filters
    Then viewing and filtering do not write to browser storage or change the saved collection
    When the employee opens the task list in a separate profile with no saved tasks
    Then that profile's list is empty and the original profile still has all its saved tasks

  @FEAT-002 @FAC-006
  Scenario: A saved edit survives a refresh without creating a copy
    Given an employee has active and completed tasks saved in the current browser profile
    When the employee edits an existing task's title, description, due date, priority, and status
    And the employee saves the changes and refreshes the page in the same browser profile
    Then the edited task appears exactly once with the updated values
    And the same task is still stored under the usual browser storage key in the existing record format
    And all other saved tasks remain unchanged

  @FEAT-002 @FAC-007
  Scenario: Draft changes, an invalid save, and cancellation leave saved tasks alone
    Given an employee has active and completed tasks saved in the current browser profile
    And browser storage writes are observed after the saved tasks are in place
    When the employee opens a saved task for editing and changes its title and description
    Then opening the editor and changing the draft do not write to browser storage
    When the employee clears the title and tries to save
    Then the editor explains that a title is required and no storage write occurs
    When the employee cancels the edit
    Then cancellation does not write to browser storage and the saved collection is unchanged
    When the employee refreshes the page in the same browser profile
    Then the original saved values appear, not the draft changes

  @FEAT-002 @FAC-008
  Scenario: A failed edit save leaves the previous values available after refresh
    Given an employee has active and completed tasks saved in the current browser profile
    And the browser can still read those tasks but rejects the next attempt to save them
    When the employee changes a saved task and tries to save the edit
    Then the editor explains that the edit could not be saved instead of showing success
    And the draft remains in the open editor so the employee can retry or cancel
    And the saved collection still contains the previous values
    When the employee cancels and refreshes the page in the same browser profile
    Then the original saved values appear and the failed edit does not appear
