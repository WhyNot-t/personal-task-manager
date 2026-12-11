import { filterTasks, priorities } from '../domain/tasks.js';

const list = document.querySelector('#task-list');
const template = document.querySelector('#task-template');
const empty = document.querySelector('#empty');
const emptyAction = document.querySelector('#empty-action');
const filters = [...document.querySelectorAll('[data-filter]')];

function renderTask(task) {
  const row = template.content.firstElementChild.cloneNode(true);
  row.dataset.id = task.id;
  row.classList.toggle('is-completed', task.completed);
  row.querySelector('h3').textContent = task.title;
  row.querySelector('p').textContent = task.description;

  const priority = row.querySelector('.priority');
  priority.dataset.priority = task.priority;
  priority.textContent = priorities[task.priority];
  priority.setAttribute('aria-label', `Приоритет: ${priorities[task.priority]}`);

  const toggle = row.querySelector('[data-action="toggle"]');
  toggle.setAttribute('aria-label', `Выполнение задачи «${task.title}»`);
  toggle.setAttribute('aria-pressed', task.completed);
  row.querySelector('[data-action="edit"]').setAttribute('aria-label', `Редактировать задачу «${task.title}»`);
  row.querySelector('[data-action="delete"]').setAttribute('aria-label', `Удалить задачу «${task.title}»`);
  return row;
}

function renderEmpty(tasks, status, search) {
  let title = 'Задач пока нет';
  let description = 'Добавьте первую задачу, чтобы начать.';
  let action = 'Добавить задачу';
  let actionName = 'create';

  if (search.trim()) {
    title = 'Ничего не найдено';
    description = 'Измените запрос или очистите поиск.';
    action = 'Очистить поиск';
    actionName = 'clear-search';
  } else if (tasks.length) {
    title = status === 'active' ? 'Нет активных задач' : 'Нет выполненных задач';
    description = 'Все задачи доступны в общем списке.';
    action = 'Показать все';
    actionName = 'show-all';
  }

  document.querySelector('#empty-title').textContent = title;
  document.querySelector('#empty-description').textContent = description;
  emptyAction.textContent = action;
  emptyAction.dataset.action = actionName;
  emptyAction.hidden = false;
}

export function renderTasks(tasks, status, search) {
  const activeElement = document.activeElement;
  const focusedRow = activeElement.closest('.task');
  const focusedAction = activeElement.dataset.action;
  const visible = filterTasks(tasks, status, search);
  const completed = tasks.filter((task) => task.completed).length;
  const counts = { all: tasks.length, active: tasks.length - completed, completed };

  for (const button of filters) {
    const filter = button.dataset.filter;
    button.setAttribute('aria-pressed', filter === status);
    button.querySelector('span').textContent = counts[filter];
  }

  const progress = document.querySelector('#task-progress');
  progress.max = tasks.length || 1;
  progress.value = completed;
  document.querySelector('#progress-label').textContent = `Выполнено ${completed} из ${tasks.length}`;

  list.replaceChildren(...visible.map(renderTask));
  list.hidden = visible.length === 0;
  empty.hidden = visible.length > 0;
  if (!empty.hidden) renderEmpty(tasks, status, search);
  document.querySelector('#results').textContent = `В списке задач: ${visible.length}`;

  if (focusedRow) focusTaskAction(focusedRow.dataset.id, focusedAction);
}

export function focusTaskAction(id, action) {
  const row = [...list.children].find((item) => item.dataset.id === id);
  const button = row && [...row.querySelectorAll('button')].find((item) => item.dataset.action === action);
  (button ?? filters.find((filter) => filter.getAttribute('aria-pressed') === 'true')).focus();
}
