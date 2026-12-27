const els = {
  addForm: document.getElementById('add-form'),
  title: document.getElementById('title'),
  description: document.getElementById('description'),
  submitBtn: document.getElementById('submit-btn'),
  taskList: document.getElementById('task-list'),
  emptyState: document.getElementById('empty-state'),
  stats: document.getElementById('stats'),
  refreshBtn: document.getElementById('refresh-btn'),
  toast: document.getElementById('toast'),
  titleError: document.getElementById('title-error'),
  descriptionError: document.getElementById('description-error'),
  priority: document.getElementById('priority'),
  priorityError: document.getElementById('priority-error'),
  descCounter: document.getElementById('desc-counter'),
  taskCount: document.getElementById('task-count'),
  clockDate: document.getElementById('clock-date'),
  clockTime: document.getElementById('clock-time'),
  progressRing: document.getElementById('progress-ring'),
  progressPercent: document.getElementById('progress-percent'),
};

const STATUS_LABELS = { todo: 'انجام‌نشده', done: 'انجام‌شده' };
const PRIORITY_VALUES = ['low', 'medium', 'high'];
const PRIORITY_LABELS = { low: 'کم', medium: 'متوسط', high: 'زیاد' };
const PRIORITY_NAMES = { low: 'Low', medium: 'Medium', high: 'High' };
const DESCRIPTION_MAX = 1000;
const RING_RADIUS = 54;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const ICONS = {
  edit: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/></svg>',
  trash:
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M6.5 7l.8 11.2A2 2 0 0 0 9.3 20h5.4a2 2 0 0 0 2-1.8L17.5 7"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
};

const faNumber = new Intl.NumberFormat('fa-IR');

let tasks = [];
let editingId = null;
let toastTimer;

async function request(url, options = {}) {
  const init = { ...options, headers: {} };
  if (options.body) {
    init.headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(url, init);
  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.error?.message || 'خطا در ارتباط با سرور');
    error.code = data?.error?.code;
    error.fields = data?.error?.fields || {};
    throw error;
  }
  return data;
}

function showToast(message, type = 'success') {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.className = `toast toast--${type}`;
  els.toast.hidden = false;
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 3200);
}

function formatDate(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

function formatClock(date = new Date()) {
  try {
    const day = new Intl.DateTimeFormat('fa-IR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date);
    const time = new Intl.DateTimeFormat('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
    return { day, time };
  } catch {
    return { day: date.toLocaleDateString(), time: date.toLocaleTimeString() };
  }
}

function startClock() {
  const tick = () => {
    const { day, time } = formatClock();
    els.clockDate.textContent = day;
    els.clockTime.textContent = time;
  };
  tick();
  setInterval(tick, 1000);
}

function taskCode(task) {
  return task.code || `TSK-${String(task.id).padStart(4, '0')}`;
}

function updateDescriptionCounter() {
  const length = els.description.value.length;
  els.descCounter.textContent = `${faNumber.format(length)} از ${faNumber.format(DESCRIPTION_MAX)}`;
}

function clearFieldErrors() {
  const fields = [
    [els.title, els.titleError],
    [els.description, els.descriptionError],
    [els.priority, els.priorityError],
  ];
  for (const [inputEl, errorEl] of fields) {
    errorEl.textContent = '';
    inputEl.removeAttribute('aria-invalid');
  }
}

function showFieldErrors(fields = {}) {
  clearFieldErrors();
  if (fields.title) {
    els.titleError.textContent = fields.title;
    els.title.setAttribute('aria-invalid', 'true');
  }
  if (fields.description) {
    els.descriptionError.textContent = fields.description;
    els.description.setAttribute('aria-invalid', 'true');
  }
  if (fields.priority) {
    els.priorityError.textContent = fields.priority;
    els.priority.setAttribute('aria-invalid', 'true');
  }
  if (fields.title) els.title.focus();
}

async function loadTasks({ silent = false, animate = false } = {}) {
  try {
    const data = await request('/api/tasks');
    tasks = data.tasks;
    render({ animate });
    if (!silent) showToast('فهرست وظایف به‌روز شد.');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function renderStats() {
  const done = tasks.filter((task) => task.status === 'done').length;
  const todo = tasks.length - done;
  const percent = tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100);

  els.taskCount.textContent = faNumber.format(tasks.length);
  els.progressPercent.textContent = `${faNumber.format(percent)}٪`;
  els.progressRing.style.strokeDasharray = String(RING_CIRCUMFERENCE);
  els.progressRing.style.strokeDashoffset = String(
    RING_CIRCUMFERENCE * (1 - percent / 100),
  );

  els.stats.replaceChildren(
    createMetric('کل وظایف', tasks.length, 'violet'),
    createMetric('انجام‌نشده', todo, 'amber'),
    createMetric('انجام‌شده', done, 'mint'),
  );
}

function createMetric(label, value, tone) {
  const item = document.createElement('li');
  item.className = 'metric';

  const labelEl = document.createElement('span');
  labelEl.className = 'metric__label';
  const dot = document.createElement('span');
  dot.className = `dot dot--${tone}`;
  labelEl.append(dot, label);

  const strong = document.createElement('b');
  strong.textContent = faNumber.format(value);

  item.append(labelEl, strong);
  return item;
}

function render({ animate = false } = {}) {
  renderStats();
  els.taskList.replaceChildren();
  els.emptyState.hidden = tasks.length > 0;

  tasks.forEach((task, index) => {
    const item =
      editingId === task.id ? renderEditItem(task) : renderTaskItem(task, index, animate);
    els.taskList.append(item);
  });
}

function createIconButton({ label, icon, danger = false, onClick }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `icon-btn${danger ? ' icon-btn--danger' : ''}`;
  button.setAttribute('aria-label', label);
  button.title = label;
  button.innerHTML = ICONS[icon];
  button.addEventListener('click', onClick);
  return button;
}

function createCodeChip(task) {
  const code = document.createElement('span');
  code.className = 'task__code';
  code.textContent = taskCode(task);
  code.title = 'شناسه یکتای وظیفه';
  return code;
}

function createBadge(task) {
  const badge = document.createElement('span');
  badge.className = `badge badge--${task.status}`;
  if (task.status === 'todo') {
    const dot = document.createElement('span');
    dot.className = 'dot dot--amber';
    badge.append(dot);
  }
  badge.append(STATUS_LABELS[task.status] ?? task.status);
  return badge;
}

function createPriorityBadge(task) {
  const priority = Object.hasOwn(PRIORITY_LABELS, task.priority) ? task.priority : 'medium';
  const badge = document.createElement('span');
  badge.className = `priority priority--${priority}`;
  badge.dataset.priority = priority;
  badge.textContent = `اولویت: ${PRIORITY_LABELS[priority]}`;
  return badge;
}

function renderTaskItem(task, index = 0, animate = false) {
  const isDone = task.status === 'done';

  const item = document.createElement('li');
  item.className = `task${isDone ? ' task--done' : ''}${animate ? ' task--enter' : ''}`;
  item.dataset.id = String(task.id);
  if (animate) item.style.setProperty('--i', String(index));

  const checkWrap = document.createElement('div');
  checkWrap.className = 'task__check';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = isDone;
  checkbox.id = `status-${task.id}`;
  checkbox.setAttribute(
    'aria-label',
    `${isDone ? 'برگرداندن به انجام‌نشده' : 'علامت‌زدن به عنوان انجام‌شده'}: ${task.title}`,
  );
  checkbox.addEventListener('change', () => toggleStatus(task, checkbox));
  const box = document.createElement('span');
  checkWrap.append(checkbox, box);

  const body = document.createElement('div');
  body.className = 'task__body';

  const top = document.createElement('div');
  top.className = 'task__top';
  top.append(createCodeChip(task), createBadge(task), createPriorityBadge(task));

  const row = document.createElement('div');
  row.className = 'task__row';

  const title = document.createElement('h3');
  title.className = 'task__title';
  title.textContent = task.title;

  const actions = document.createElement('div');
  actions.className = 'task__actions';
  actions.append(
    createIconButton({
      label: `ویرایش ${taskCode(task)}`,
      icon: 'edit',
      onClick: () => startEditing(task),
    }),
    createIconButton({
      label: `حذف ${taskCode(task)}`,
      icon: 'trash',
      danger: true,
      onClick: () => deleteTask(task),
    }),
  );

  row.append(title, actions);
  body.append(top, row);

  if (task.description) {
    const desc = document.createElement('p');
    desc.className = 'task__desc';
    desc.textContent = task.description;
    body.append(desc);
  }

  const meta = document.createElement('div');
  meta.className = 'task__meta';

  const created = document.createElement('span');
  created.textContent = `ایجاد: ${formatDate(task.createdAt)}`;
  meta.append(created);

  if (task.updatedAt && task.updatedAt !== task.createdAt) {
    const sep = document.createElement('span');
    sep.className = 'task__meta-sep';
    sep.setAttribute('aria-hidden', 'true');
    const updated = document.createElement('span');
    updated.textContent = `آخرین ویرایش: ${formatDate(task.updatedAt)}`;
    meta.append(sep, updated);
  }
  body.append(meta);

  item.append(checkWrap, body);
  return item;
}

function startEditing(task) {
  editingId = task.id;
  render();
  const input = els.taskList.querySelector(`#edit-title-${task.id}`);
  if (input) {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }
}

function renderEditItem(task) {
  const item = document.createElement('li');
  item.className = 'task task--editing';
  item.dataset.id = String(task.id);

  const body = document.createElement('div');
  body.className = 'task__body';

  const top = document.createElement('div');
  top.className = 'task__top';
  const badge = document.createElement('span');
  badge.className = 'badge badge--editing';
  badge.textContent = 'در حال ویرایش';
  top.append(createCodeChip(task), badge);

  const form = document.createElement('form');
  form.className = 'task__edit';
  form.noValidate = true;

  const titleField = document.createElement('div');
  titleField.className = 'field';
  titleField.style.marginBottom = '0';
  const titleLabel = document.createElement('label');
  titleLabel.className = 'field__label';
  titleLabel.htmlFor = `edit-title-${task.id}`;
  titleLabel.textContent = 'عنوان';
  const titleInput = document.createElement('input');
  titleInput.className = 'field__input';
  titleInput.id = `edit-title-${task.id}`;
  titleInput.type = 'text';
  titleInput.maxLength = 120;
  titleInput.value = task.title;
  titleInput.required = true;
  const titleError = document.createElement('small');
  titleError.className = 'field__error';

  const descField = document.createElement('div');
  descField.className = 'field';
  descField.style.marginBottom = '0';
  const descLabel = document.createElement('label');
  descLabel.className = 'field__label';
  descLabel.htmlFor = `edit-desc-${task.id}`;
  descLabel.textContent = 'توضیحات (اختیاری)';
  const descInput = document.createElement('textarea');
  descInput.className = 'field__input field__input--area';
  descInput.id = `edit-desc-${task.id}`;
  descInput.rows = 2;
  descInput.maxLength = 1000;
  descInput.value = task.description || '';
  const descError = document.createElement('small');
  descError.className = 'field__error';

  titleField.append(titleLabel, titleInput, titleError);
  descField.append(descLabel, descInput, descError);

  const priorityField = document.createElement('div');
  priorityField.className = 'field';
  priorityField.style.marginBottom = '0';
  const priorityLabel = document.createElement('label');
  priorityLabel.className = 'field__label';
  priorityLabel.htmlFor = `edit-priority-${task.id}`;
  priorityLabel.textContent = 'اولویت';
  const prioritySelect = document.createElement('select');
  prioritySelect.className = 'field__input field__input--select';
  prioritySelect.id = `edit-priority-${task.id}`;
  for (const value of PRIORITY_VALUES) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = `${PRIORITY_LABELS[value]} (${PRIORITY_NAMES[value]})`;
    prioritySelect.append(option);
  }
  prioritySelect.value = Object.hasOwn(PRIORITY_LABELS, task.priority) ? task.priority : 'medium';
  const priorityError = document.createElement('small');
  priorityError.className = 'field__error';
  priorityField.append(priorityLabel, prioritySelect, priorityError);

  const actionRow = document.createElement('div');
  actionRow.className = 'task__edit-actions';

  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.className = 'btn btn--primary btn--small';
  saveBtn.textContent = 'ذخیره تغییرات';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn btn--soft btn--small';
  cancelBtn.textContent = 'انصراف';
  cancelBtn.addEventListener('click', () => {
    editingId = null;
    render();
  });

  actionRow.append(saveBtn, cancelBtn);
  form.append(titleField, descField, priorityField, actionRow);
  body.append(top, form);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    titleError.textContent = '';
    descError.textContent = '';
    titleInput.removeAttribute('aria-invalid');
    priorityError.textContent = '';
    prioritySelect.removeAttribute('aria-invalid');

    const newTitle = titleInput.value.trim();
    if (!newTitle) {
      titleError.textContent = 'عنوان وظیفه الزامی است و نمی‌تواند خالی باشد.';
      titleInput.setAttribute('aria-invalid', 'true');
      titleInput.focus();
      return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = 'در حال ذخیره...';
    try {
      const data = await request(`/api/tasks/${task.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: newTitle,
          description: descInput.value,
          priority: prioritySelect.value,
        }),
      });
      tasks = tasks.map((item) => (item.id === task.id ? data.task : item));
      editingId = null;
      render();
      showToast('تغییرات وظیفه ذخیره شد.');
    } catch (error) {
      if (error.fields?.title) titleError.textContent = error.fields.title;
      if (error.fields?.description) descError.textContent = error.fields.description;
      if (error.fields?.priority) priorityError.textContent = error.fields.priority;
      if (error.code === 'TASK_NOT_FOUND') {
        editingId = null;
        await loadTasks({ silent: true });
      }
      showToast(error.message, 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'ذخیره تغییرات';
    }
  });

  item.append(body);
  return item;
}

async function toggleStatus(task, checkbox) {
  const nextStatus = task.status === 'done' ? 'todo' : 'done';
  checkbox.disabled = true;
  try {
    const data = await request(`/api/tasks/${task.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    tasks = tasks.map((item) => (item.id === task.id ? data.task : item));
    render();
    showToast(nextStatus === 'done' ? 'وظیفه انجام شد.' : 'وظیفه به حالت انجام‌نشده برگشت.');
  } catch (error) {
    checkbox.checked = task.status === 'done';
    checkbox.disabled = false;
    if (error.code === 'TASK_NOT_FOUND') await loadTasks({ silent: true });
    showToast(error.message, 'error');
  }
}

async function deleteTask(task) {
  const confirmed = window.confirm(
    `وظیفه ${taskCode(task)} — «${task.title}» حذف شود؟ این عمل قابل بازگشت نیست.`,
  );
  if (!confirmed) return;

  try {
    await request(`/api/tasks/${task.id}`, { method: 'DELETE' });
    tasks = tasks.filter((item) => item.id !== task.id);
    if (editingId === task.id) editingId = null;
    render();
    showToast('وظیفه حذف شد.');
  } catch (error) {
    if (error.code === 'TASK_NOT_FOUND') await loadTasks({ silent: true });
    showToast(error.message, 'error');
  }
}

els.addForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearFieldErrors();

  const title = els.title.value.trim();
  if (!title) {
    showFieldErrors({ title: 'عنوان وظیفه الزامی است و نمی‌تواند خالی باشد.' });
    return;
  }

  els.submitBtn.disabled = true;
  els.submitBtn.textContent = 'در حال ذخیره...';
  try {
    const data = await request('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({
        title,
        description: els.description.value,
        priority: els.priority.value,
      }),
    });
    tasks = [data.task, ...tasks];
    els.addForm.reset();
    updateDescriptionCounter();
    render({ animate: true });
    showToast('وظیفه جدید اضافه شد.');
    els.title.focus();
  } catch (error) {
    showFieldErrors(error.fields);
    showToast(error.message, 'error');
  } finally {      els.submitBtn.disabled = false;
      els.submitBtn.innerHTML = `${ICONS.plus} افزودن وظیفه`;
  }
});

els.addForm.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    els.addForm.requestSubmit();
  }
});

els.refreshBtn.addEventListener('click', () => loadTasks({ animate: true }));

els.title.addEventListener('input', () => {
  if (els.titleError.textContent) clearFieldErrors();
});

els.description.addEventListener('input', updateDescriptionCounter);

startClock();
els.progressRing.style.strokeDasharray = String(RING_CIRCUMFERENCE);
updateDescriptionCounter();
loadTasks({ silent: true, animate: true });
