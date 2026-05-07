import { Router } from 'express';
import { z } from 'zod';

import { pool } from '../db.js';
import { parseMonthParam } from '../lib/dates.js';
import { requireAuth } from '../middleware/require-auth.js';

export const transactionsRouter = Router();
transactionsRouter.use(requireAuth);

const createSchema = z.object({
  category_id: z.string().uuid(),
  amount: z.number().positive(),
  type: z.enum(['income', 'expense']),
  note: z.string().max(500).optional(),
  occurred_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const updateSchema = createSchema.partial();

transactionsRouter.get('/', async (req, res) => {
  const month = parseMonthParam(typeof req.query.month === 'string' ? req.query.month : undefined);

  const result = await pool.query(
    `SELECT t.id, t.amount::float AS amount, t.type, t.note, t.occurred_at, t.created_at,
            c.id AS category_id, c.name AS category_name, c.color AS category_color
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     WHERE t.user_id = $1
       AND t.occurred_at >= $2::date
       AND t.occurred_at < ($2::date + INTERVAL '1 month')
     ORDER BY t.occurred_at DESC, t.created_at DESC`,
    [req.user!.sub, month],
  );
  res.json(result.rows);
});

transactionsRouter.post('/', async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { category_id, amount, type, note, occurred_at } = parsed.data;

  const cat = await pool.query(
    `SELECT id, type FROM categories WHERE id = $1 AND user_id = $2`,
    [category_id, req.user!.sub],
  );
  const category = cat.rows[0] as { id: string; type: string } | undefined;
  if (!category || category.type !== type) {
    res.status(400).json({ error: 'Category does not match transaction type' });
    return;
  }

  const insert = await pool.query(
    `INSERT INTO transactions (user_id, category_id, amount, type, note, occurred_at)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, amount::float AS amount, type, note, occurred_at, created_at`,
    [req.user!.sub, category_id, amount, type, note ?? null, occurred_at],
  );

  res.status(201).json({
    ...insert.rows[0],
    category_id,
    category_name: (
      await pool.query(`SELECT name FROM categories WHERE id = $1`, [category_id])
    ).rows[0]?.name,
    category_color: (
      await pool.query(`SELECT color FROM categories WHERE id = $1`, [category_id])
    ).rows[0]?.color,
  });
});

transactionsRouter.patch('/:id', async (req, res) => {
  const id = req.params.id;
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await pool.query(`SELECT id FROM transactions WHERE id = $1 AND user_id = $2`, [
    id,
    req.user!.sub,
  ]);
  if (!existing.rowCount) {
    res.status(404).json({ error: 'Not found' });
    return;
  }

  const data = parsed.data;
  let category_id = data.category_id;
  const type = data.type;

  if (category_id || type) {
    const current = await pool.query(
      `SELECT category_id, type FROM transactions WHERE id = $1 AND user_id = $2`,
      [id, req.user!.sub],
    );
    const row = current.rows[0] as { category_id: string; type: string };
    const nextType = type ?? row.type;
    const nextCat = category_id ?? row.category_id;
    const cat = await pool.query(
      `SELECT id, type FROM categories WHERE id = $1 AND user_id = $2`,
      [nextCat, req.user!.sub],
    );
    const category = cat.rows[0] as { id: string; type: string } | undefined;
    if (!category || category.type !== nextType) {
      res.status(400).json({ error: 'Category does not match transaction type' });
      return;
    }
    category_id = nextCat;
  }

  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  if (data.amount !== undefined) {
    fields.push(`amount = $${i++}`);
    values.push(data.amount);
  }
  if (data.type !== undefined) {
    fields.push(`type = $${i++}`);
    values.push(data.type);
  }
  if (data.note !== undefined) {
    fields.push(`note = $${i++}`);
    values.push(data.note);
  }
  if (data.occurred_at !== undefined) {
    fields.push(`occurred_at = $${i++}`);
    values.push(data.occurred_at);
  }
  if (data.category_id !== undefined) {
    fields.push(`category_id = $${i++}`);
    values.push(data.category_id);
  }

  if (!fields.length) {
    res.status(400).json({ error: 'No updates' });
    return;
  }

  values.push(id, req.user!.sub);
  await pool.query(
    `UPDATE transactions SET ${fields.join(', ')} WHERE id = $${i++} AND user_id = $${i}`,
    values,
  );

  const result = await pool.query(
    `SELECT t.id, t.amount::float AS amount, t.type, t.note, t.occurred_at, t.created_at,
            c.id AS category_id, c.name AS category_name, c.color AS category_color
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     WHERE t.id = $1`,
    [id],
  );
  res.json(result.rows[0]);
});

transactionsRouter.delete('/:id', async (req, res) => {
  const result = await pool.query(`DELETE FROM transactions WHERE id = $1 AND user_id = $2`, [
    req.params.id,
    req.user!.sub,
  ]);
  if (!result.rowCount) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.status(204).send();
});
