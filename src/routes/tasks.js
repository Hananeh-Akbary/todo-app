import { Router } from 'express';
import {
  DEFAULT_PRIORITY,
  ValidationError,
  parseTaskId,
  validateStatus,
  validateTaskInput,
} from '../validation.js';

function notFound(res) {
  return res.status(404).json({
    error: {
      code: 'TASK_NOT_FOUND',
      message: 'وظیفه‌ای با این شناسه یافت نشد.',
    },
  });
}

export function createTasksRouter(store) {
  const router = Router();

  router.get('/', (req, res) => {
    const tasks = store.list();
    res.json({ tasks, count: tasks.length });
  });

  router.post('/', (req, res, next) => {
    try {
      const input = validateTaskInput(req.body);
      const task = store.create({ ...input, priority: input.priority ?? DEFAULT_PRIORITY });
      res.status(201).json({ task });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', (req, res) => {
    const id = parseTaskId(req.params.id);
    if (id === null) return notFound(res);

    const task = store.get(id);
    if (!task) return notFound(res);
    res.json({ task });
  });

  router.put('/:id', (req, res, next) => {
    try {
      const id = parseTaskId(req.params.id);
      const existing = id === null ? null : store.get(id);
      if (!existing) return notFound(res);

      const input = validateTaskInput(req.body);
      // اگر اولویت فرستاده نشود، مقدار فعلی وظیفه حفظ می‌شود (سازگاری با کلاینت قدیمی).
      const task = store.update(id, {
        ...input,
        priority: input.priority ?? existing.priority,
      });
      res.json({ task });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id/status', (req, res, next) => {
    try {
      const id = parseTaskId(req.params.id);
      if (id === null || !store.get(id)) return notFound(res);

      const status = validateStatus(req.body?.status);
      const task = store.setStatus(id, status);
      res.json({ task });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', (req, res) => {
    const id = parseTaskId(req.params.id);
    if (id === null || !store.remove(id)) return notFound(res);
    res.status(204).end();
  });

  return router;
}

export { ValidationError };
