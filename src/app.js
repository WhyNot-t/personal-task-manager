import { loadTasks, saveTasks, storageKey } from './data/task-storage.js';
import { createTask, validateTask } from './domain/tasks.js';
import { focusTaskAction, renderTasks } from './ui/task-list.js';

const search = document.querySelector('#search');
const editor = document.querySelector('#editor');
const form = document.querySelector('#task-form');
const editorError = document.querySelector('#editor-error');
const deleteDialog = document.querySelector('#delete-dialog');
const deleteError = document.querySelector('#delete-error');
const storageError = document.querySelector('#storage-error');
const statusMessage = document.querySelector('#status');
const fieldNames = ['title', 'description', 'priority'];

let tasks = [];
let status = 'all';
let editingId = null;
let deletingId = null;

function showMessage(element, message = '') {
  element.textContent = message;
  element.hidden = !message;
}

function render() {
  renderTasks(tasks, status, search.value);
}

function refreshTasks() {
  try {
    tasks = loadTasks();
    showMessage(storageError);
  } catch {
    showMessage(storageError, 'Не удалось прочитать сохранённые задачи. Проверьте доступ браузера к локальному хранилищу.');
  }
  render();
}

function updateTasks(change, errorElement, message) {
  let latest;
  try {
    latest = loadTasks();
  } catch {
    showMessage(errorElement, 'Не удалось прочитать сохранённые задачи. Изменения не записаны.');
    return false;
  }

  const updated = change(latest);
  if (!updated) {
    tasks = latest;
    render();
    showMessage(errorElement, 'Задача уже удалена в другой вкладке.');
    return false;
  }

  try {
    saveTasks(updated);
  } catch {
    showMessage(errorElement, 'Не удалось сохранить изменения. Проверьте доступное место и разрешения браузера.');
    return false;
  }

  tasks = updated;
  showMessage(storageError);
  statusMessage.textContent = message;
  render();
  return true;
}

function setFieldErrors(errors = {}) {
  for (const name of fieldNames) {
    const input = form.elements.namedItem(name);
    const error = document.querySelector(`#${name}-error`);
    if (errors[name]) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    showMessage(error, errors[name]);
  }
}

function openEditor(task = null) {
  editingId = task?.id ?? null;
  form.reset();
  setFieldErrors();
  showMessage(editorError);
  document.querySelector('#editor-title').textContent = task ? 'Редактировать задачу' : 'Новая задача';
  document.querySelector('#save-task').textContent = task ? 'Сохранить' : 'Создать задачу';

  if (task) {
    for (const name of fieldNames) form.elements.namedItem(name).value = task[name];
  }
  editor.showModal();
}

function openDelete(task) {
  deletingId = task.id;
  document.querySelector('#delete-description').textContent = `Задача «${task.title}» будет удалена.`;
  showMessage(deleteError);
  deleteDialog.showModal();
}

function updateTask(id, change, errorElement, message) {
  return updateTasks((latest) => {
    if (!latest.some((task) => task.id === id)) return null;
    return change(latest);
  }, errorElement, message);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const { task, errors } = validateTask(Object.fromEntries(new FormData(form)));
  setFieldErrors(errors);
  const firstError = Object.keys(errors)[0];
  if (firstError) {
    form.elements.namedItem(firstError).focus();
    return;
  }

  const id = editingId;
  const saved = id
    ? updateTask(id, (latest) => latest.map((item) => item.id === id ? { ...item, ...task } : item), editorError, 'Задача сохранена.')
    : updateTasks((latest) => [createTask(task), ...latest], editorError, 'Задача создана.');

  if (saved) {
    editor.close();
    if (id) focusTaskAction(id, 'edit');
    else document.querySelector('#new-task').focus();
  }
});

form.addEventListener('input', (event) => {
  const { name } = event.target;
  if (event.target.hasAttribute('aria-invalid')) {
    event.target.removeAttribute('aria-invalid');
    showMessage(document.querySelector(`#${name}-error`));
  }
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  if (button.dataset.filter) {
    status = button.dataset.filter;
    render();
    return;
  }

  const action = button.dataset.action;
  const id = button.closest('.task')?.dataset.id;
  const task = tasks.find((item) => item.id === id);

  switch (action) {
    case 'create': openEditor(); break;
    case 'edit': openEditor(task); break;
    case 'delete': openDelete(task); break;
    case 'close-editor': editor.close(); break;
    case 'close-delete': deleteDialog.close(); break;
    case 'confirm-delete':
      if (updateTask(deletingId, (latest) => latest.filter((item) => item.id !== deletingId), deleteError, 'Задача удалена.')) {
        deleteDialog.close();
        focusTaskAction(deletingId, 'delete');
      }
      break;
    case 'toggle': {
      const completed = !task.completed;
      updateTask(id, (latest) => latest.map((item) => item.id === id ? { ...item, completed } : item),
        storageError, completed ? 'Задача выполнена.' : 'Задача снова активна.');
      break;
    }
    case 'clear-search':
      search.value = '';
      render();
      search.focus();
      break;
    case 'show-all':
      status = 'all';
      render();
      document.querySelector('[data-filter="all"]').focus();
      break;
  }
});

search.addEventListener('input', render);
window.addEventListener('storage', (event) => {
  if (event.key === storageKey || event.key === null) refreshTasks();
});

refreshTasks();
