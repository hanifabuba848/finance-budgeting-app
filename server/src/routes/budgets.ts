import { Router } from 'express';
import { z } from 'zod';

import { pool } from '../db.js';
import { parseMonthParam } from '../lib/dates.js';
import { requireAuth } from '../middleware/require-auth.js';

export const budgetsRouter = Router();
budgetsRouter.use(requireAuth);

const upsertSchema = z.object({
  category_id: z.string().uuid(),
  month: z.string().regex(/^\d{4}-\d{2}-01$/),
  limit_amount: z.number().nonnegative(),
});

budgetsRouter.get('/', async (req, res) => {
  const month = parseMonthParam(typeof req.query.month === 'string' ? req.query.month : undefined);

  const result = await pool.query(
    `SELECT b.id, b.month, b.limit_amount::float AS limit_amount,
            c.id AS category_id, c.name AS category_name, c.color AS category_color,
            COALESCE(spent.total, 0)::float AS spent
     FROM budgets b
     JOIN categories c ON c.id = b.category_id AND c.user_id = b.user_id
     LEFT JOIN (
       SELECT category_id, SUM(amount) AS total
       FROM transactions
       WHERE user_id = $1 AND type = 'expense'
         AND occurred_at >= $2::date
         AND occurred_at < ($2::date + INTERVAL '1 month')
       GROUP BY category_id
     ) spent ON spent.category_id = b.category_id
     WHERE b.user_id = $1 AND b.month = $2::date
     ORDER BY c.name`,
    [req.user!.sub, month],
  );

  const rows = result.rows.map((r) => ({
    id: r.id,
    month: r.month,
    limit_amount: Number(r.limit_amount),
    category_id: r.category_id,
    category_name: r.category_name,
    category_color: r.category_color,
    spent: Number(r.spent),
    remaining: Number(r.limit_amount) - Number(r.spent),
  }));

  res.json(rows);
});

budgetsRouter.post('/', async (req, res) => {
  const parsed = upsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { category_id, month, limit_amount } = parsed.data;

  const cat = await pool.query(
    `SELECT id FROM categories WHERE id = $1 AND user_id = $2 AND type = 'expense'`,
    [category_id, req.user!.sub],
  );
  if (!cat.rowCount) {
    res.status(400).json({ error: 'Expense category required' });
    return;
  }

  const result = await pool.query(
    `INSERT INTO budgets (user_id, category_id, month, limit_amount)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, category_id, month)
     DO UPDATE SET limit_amount = EXCLUDED.limit_amount
     RETURNING id, month, limit_amount::float AS limit_amount, category_id`,
    [req.user!.sub, category_id, month, limit_amount],
  );

  res.status(201).json(result.rows[0]);
});

budgetsRouter.delete('/:id', async (req, res) => {
  const result = await pool.query(`DELETE FROM budgets WHERE id = $1 AND user_id = $2`, [
    req.params.id,
    req.user!.sub,
  ]);
  if (!result.rowCount) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.status(204).send();
});
