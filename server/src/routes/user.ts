import { Router } from 'express';

import { pool } from '../db.js';
import { parseMonthParam } from '../lib/dates.js';
import { requireAuth } from '../middleware/require-auth.js';

export const userRouter = Router();
userRouter.use(requireAuth);

userRouter.get('/me', async (req, res) => {
  const result = await pool.query(
    `SELECT id, email, name, currency, created_at FROM users WHERE id = $1`,
    [req.user!.sub],
  );
  const user = result.rows[0];
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json(user);
});

/** Monthly totals + expense breakdown for dashboard */
userRouter.get('/summary', async (req, res) => {
  const month = parseMonthParam(typeof req.query.month === 'string' ? req.query.month : undefined);
  const userId = req.user!.sub;

  const totals = await pool.query(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
     FROM transactions
     WHERE user_id = $1
       AND occurred_at >= $2::date
       AND occurred_at < ($2::date + INTERVAL '1 month')`,
    [userId, month],
  );

  const byCategory = await pool.query(
    `SELECT c.id AS category_id, c.name, c.color, COALESCE(SUM(t.amount), 0)::float AS spent
     FROM categories c
     LEFT JOIN transactions t
       ON t.category_id = c.id AND t.user_id = c.user_id AND t.type = 'expense'
       AND t.occurred_at >= $2::date
       AND t.occurred_at < ($2::date + INTERVAL '1 month')
     WHERE c.user_id = $1 AND c.type = 'expense'
     GROUP BY c.id, c.name, c.color
     ORDER BY spent DESC`,
    [userId, month],
  );

  const income = Number(totals.rows[0]?.income ?? 0);
  const expense = Number(totals.rows[0]?.expense ?? 0);

  res.json({
    month,
    income,
    expense,
    balance: income - expense,
    expenseByCategory: byCategory.rows.map((r) => ({
      category_id: r.category_id,
      name: r.name,
      color: r.color,
      spent: Number(r.spent),
    })),
  });
});
