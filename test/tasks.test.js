import assert from 'node:assert/strict';
import test from 'node:test';
import { createTask, filterTasks, validateTask } from '../src/domain/tasks.js';
import { loadTasks, saveTasks, storageKey } from '../src/data/task-storage.js';

const fields = { title: 'Отправить письмо', description: 'Приложить файл', priority: 'medium' };

test('validation trims fields and rejects blanks, oversized input and unknown priorities', () => {
  assert.deepEqual(validateTask({ ...fields, title: '  Отправить письмо  ' }), { task: fields, errors: {} });
  assert.deepEqual(Object.keys(validateTask({ title: ' ', description: 'а'.repeat(1001), priority: 'constructor' }).errors),
    ['title', 'description', 'priority']);
});

test('status filter combines with case-insensitive title search', () => {
  const active = createTask(fields);
  const completed = { ...createTask({ ...fields, title: 'Прочитать письмо' }), completed: true };
  assert.notEqual(active.id, completed.id);
  assert.deepEqual(filterTasks([active, completed], 'all', ' ПИСЬМО '), [active, completed]);
  assert.deepEqual(filterTasks([active, completed], 'active', 'письмо'), [active]);
  assert.deepEqual(filterTasks([active, completed], 'completed', 'письмо'), [completed]);
  assert.deepEqual(filterTasks([active, completed], 'all', 'файл'), []);
});

test('storage round-trips tasks and rejects malformed or duplicated records', () => {
  const records = new Map();
  const storage = { getItem: (key) => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) };
  const task = createTask(fields);

  assert.deepEqual(loadTasks(storage), []);
  saveTasks([task], storage);
  assert.deepEqual(loadTasks(storage), [task]);
  records.set(storageKey, '{');
  assert.throws(() => loadTasks(storage), SyntaxError);
  saveTasks([task, task], storage);
  assert.throws(() => loadTasks(storage), /Некорректный формат/);
});
