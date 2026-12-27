export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 1000;
export const TASK_STATUSES = ['todo', 'done'];
export const TASK_PRIORITIES = ['low', 'medium', 'high'];
export const DEFAULT_PRIORITY = 'medium';

export class ValidationError extends Error {
  constructor(fields) {
    super('داده‌های ورودی معتبر نیستند.');
    this.name = 'ValidationError';
    this.statusCode = 400;
    this.code = 'VALIDATION_ERROR';
    this.fields = fields;
  }
}

const INVISIBLE_CHARS = /[\u200B\u200E\u200F\u2060\uFEFF]/g;

function normalizeText(value) {
  if (typeof value !== 'string') return value;
  return value
    .replace(/\r\n/g, '\n')
    .replace(INVISIBLE_CHARS, '')
    .replace(/\u00A0/g, ' ')
    .trim();
}

export function validateTaskInput(payload) {
  const fields = {};
  const body = payload && typeof payload === 'object' ? payload : {};

  const title = normalizeText(body.title);
  if (title === undefined || title === null || title === '') {
    fields.title = 'عنوان وظیفه الزامی است و نمی‌تواند خالی باشد.';
  } else if (typeof title !== 'string') {
    fields.title = 'عنوان وظیفه باید متن باشد.';
  } else if (title.length > TITLE_MAX_LENGTH) {
    fields.title = `عنوان وظیفه نمی‌تواند بیش از ${TITLE_MAX_LENGTH} کاراکتر باشد.`;
  }

  let description = normalizeText(body.description);
  if (description === undefined || description === null) {
    description = '';
  } else if (typeof description !== 'string') {
    fields.description = 'توضیحات وظیفه باید متن باشد.';
  } else if (description.length > DESCRIPTION_MAX_LENGTH) {
    fields.description = `توضیحات وظیفه نمی‌تواند بیش از ${DESCRIPTION_MAX_LENGTH} کاراکتر باشد.`;
  }

  // اولویت اختیاری است؛ اگر فرستاده نشود، مسیر API مقدار پیش‌فرض یا مقدار فعلی را می‌گذارد.
  let priority;
  if (body.priority !== undefined) {
    if (!TASK_PRIORITIES.includes(body.priority)) {
      fields.priority = `اولویت وظیفه باید یکی از مقادیر ${TASK_PRIORITIES.join('، ')} باشد.`;
    } else {
      priority = body.priority;
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError(fields);
  }

  return { title, description, priority };
}

export function validateStatus(value) {
  if (!TASK_STATUSES.includes(value)) {
    throw new ValidationError({
      status: `وضعیت وظیفه باید یکی از مقادیر ${TASK_STATUSES.join(' یا ')} باشد.`,
    });
  }
  return value;
}

export function parseTaskId(rawId) {
  if (typeof rawId !== 'string' || !/^[1-9]\d{0,15}$/.test(rawId)) {
    return null;
  }
  const id = Number(rawId);
  return Number.isSafeInteger(id) ? id : null;
}
