import { expect, type Locator, type Page } from '@playwright/test';

import {
  type EditChanges,
  type SeedTask,
  openTaskList,
  scenarioTasks,
  setTaskReferenceDate,
  taskCard,
  taskScenario,
} from './taskManagementSeed';

export function editExample(facId: string, name: string) {
  const tasks = scenarioTasks(facId);
  const example = taskScenario(facId).editExamples?.[name];
  const task = tasks.find(({ id }) => id === example?.taskId);
  if (!example || !task) {
    throw new Error(`Missing edit fixture ${name} for ${facId}`);
  }
  return { tasks, task, changes: example.changes, updated: { ...task, ...example.changes } };
}

export async function openSavedTasks(page: Page, tasks: SeedTask[]) {
  await setTaskReferenceDate(page);
  await openTaskList(page, tasks);
}

export function editButton(page: Page, title: string) {
  return taskCard(page, title).getByRole('button', { name: `Edit ${title}`, exact: true });
}

export function taskEditor(page: Page) {
  const form = page.getByRole('form', { name: 'Edit task', exact: true });
  return {
    form,
    title: form.getByLabel('Edit title', { exact: true }),
    description: form.getByLabel('Edit description', { exact: true }),
    dueDate: form.getByLabel('Edit due date', { exact: true }),
    priority: form.getByLabel('Edit priority', { exact: true }),
    completed: form.getByLabel('Edit completed', { exact: true }),
    save: form.getByRole('button', { name: 'Save changes', exact: true }),
    cancel: form.getByRole('button', { name: 'Cancel', exact: true }),
  };
}

export async function fillEditDraft(editor: ReturnType<typeof taskEditor>, changes: EditChanges) {
  if (changes.title !== undefined) await editor.title.fill(changes.title);
  if (changes.description !== undefined) await editor.description.fill(changes.description);
  if (changes.dueDate !== undefined) await editor.dueDate.fill(changes.dueDate);
  if (changes.priority !== undefined) await editor.priority.selectOption(changes.priority);
  if (changes.completed !== undefined) await editor.completed.setChecked(changes.completed);
}

export async function expectSavedDraft(editor: ReturnType<typeof taskEditor>, task: SeedTask) {
  await expect(editor.title).toHaveValue(task.title);
  await expect(editor.description).toHaveValue(task.description);
  await expect(editor.dueDate).toHaveValue(task.dueDate);
  await expect(editor.priority).toHaveValue(task.priority);
  await expect(editor.completed).toBeChecked({ checked: task.completed });
}

export async function expectNoDelete(scope: Locator) {
  const name = /\b(delete|remove)\b/i;
  await expect(scope.getByRole('button', { name })
    .or(scope.getByRole('link', { name }))
    .or(scope.getByRole('menuitem', { name }))).toHaveCount(0);
}

export async function tabTo(page: Page, control: Locator) {
  await expect(control).toBeVisible();
  for (let tabs = 0; tabs < 40; tabs += 1) {
    if (await control.evaluate((element) => element === document.activeElement)) break;
    await page.keyboard.press('Tab');
  }
  await expect(control).toBeFocused();
}
