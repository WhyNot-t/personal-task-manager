export const priorities = Object.freeze({
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
});

export const limits = Object.freeze({ title: 120, description: 1000 });

export function validateTask(fields) {
  const task = {
    title: fields.title.trim(),
    description: fields.description.trim(),
    priority: fields.priority,
  };
  const errors = {};

  if (!task.title) errors.title = 'Введите название задачи.';
  else if (task.title.length > limits.title) errors.title = 'Введите не больше 120 символов.';

  if (!task.description) errors.description = 'Добавьте описание задачи.';
  else if (task.description.length > limits.description) errors.description = 'Введите не больше 1000 символов.';

  if (!Object.hasOwn(priorities, task.priority)) errors.priority = 'Выберите приоритет.';

  return { task, errors };
}

export function createTask(fields) {
  return { ...fields, id: crypto.randomUUID(), completed: false };
}

export function filterTasks(tasks, status, search) {
  const query = search.trim().toLocaleLowerCase('ru');

  return tasks.filter((task) => {
    const matchesStatus = status === 'all' || task.completed === (status === 'completed');
    return matchesStatus && task.title.toLocaleLowerCase('ru').includes(query);
  });
}

export function isStoredTask(task) {
  return task !== null && typeof task === 'object'
    && typeof task.id === 'string' && task.id.length > 0
    && typeof task.completed === 'boolean'
    && typeof task.title === 'string' && typeof task.description === 'string'
    && Object.keys(validateTask(task).errors).length === 0;
}
