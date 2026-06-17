import { Router } from 'express';
import { pool as db } from '../db.js';
import { requireAuth } from '../middleware/require-auth.js';

export const billsRouter = Router();
billsRouter.use(requireAuth);

billsRouter.get('/', async (req, res) => {
  const userId = req.user!.sub;
  try {
    const { rows } = await db.query(
      'SELECT * FROM bills WHERE user_id = $1 ORDER BY due_date ASC',
      [userId]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

billsRouter.post('/', async (req, res) => {
  const userId = req.user!.sub;
  const { name, amount, due_date } = req.body;

  if (!name || typeof amount !== 'number' || amount <= 0 || !due_date) {
    res.status(400).json({ error: 'Invalid data' });
    return;
  }

  try {
    const { rows } = await db.query(
      `INSERT INTO bills (user_id, name, amount, due_date)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [userId, name, amount, new Date(due_date)]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

billsRouter.delete('/:id', async (req, res) => {
  const userId = req.user!.sub;
  const { id } = req.params;

  try {
    const { rowCount } = await db.query(
      'DELETE FROM bills WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    if (rowCount === 0) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});
