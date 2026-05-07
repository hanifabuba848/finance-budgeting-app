import { Router } from 'express';
import { z } from 'zod';

import { pool } from '../db.js';
import { requireAuth } from '../middleware/require-auth.js';

export const categoriesRouter = Router();
categoriesRouter.use(requireAuth);

const createSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(['income', 'expense']),
  color: z.string().max(32).optional(),
  icon: z.string().max(64).optional(),
});

categoriesRouter.get('/', async (req, res) => {
  const result = await pool.query(
    `SELECT id, name, type, color, icon, created_at
     FROM categories
     WHERE user_id = $1
     ORDER BY type, name`,
    [req.user!.sub],
  );
  res.json(result.rows);
});

categoriesRouter.post('/', async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { name, type, color, icon } = parsed.data;

  try {
    const result = await pool.query(
      `INSERT INTO categories (user_id, name, type, color, icon)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, type, color, icon, created_at`,
      [req.user!.sub, name, type, color ?? null, icon ?? null],
    );
    res.status(201).json(result.rows[0]);
  } catch (err: unknown) {
    const code = (err as { code?: string }).code;
    if (code === '23505') {
      res.status(409).json({ error: 'Category already exists for this type' });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'Could not create category' });
  }
});
