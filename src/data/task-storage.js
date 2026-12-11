import { isStoredTask } from '../domain/tasks.js';

export const storageKey = 'personal-task-manager.tasks.v1';

export function loadTasks(storage = window.localStorage) {
  const stored = storage.getItem(storageKey);
  if (stored === null) return [];

  const tasks = JSON.parse(stored);
  if (!Array.isArray(tasks) || !tasks.every(isStoredTask)
    || new Set(tasks.map((task) => task.id)).size !== tasks.length) {
    throw new Error('Некорректный формат сохранённых задач.');
  }
  return tasks;
}

export function saveTasks(tasks, storage = window.localStorage) {
  storage.setItem(storageKey, JSON.stringify(tasks));
}
