import { Router } from 'express';
import { pool as db } from '../db.js';
import { requireAuth } from '../middleware/require-auth.js';

export const goalsRouter = Router();
goalsRouter.use(requireAuth);

// Get all goals
goalsRouter.get('/', async (req, res) => {
  const userId = req.user!.sub;
  try {
    const { rows } = await db.query(
      'SELECT * FROM goals WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create goal
goalsRouter.post('/', async (req, res) => {
  const userId = req.user!.sub;
  const { name, target_amount, color, deadline } = req.body;

  if (!name || typeof target_amount !== 'number' || target_amount <= 0) {
    res.status(400).json({ error: 'Invalid name or target_amount' });
    return;
  }

  try {
    const { rows } = await db.query(
      `INSERT INTO goals (user_id, name, target_amount, color, deadline)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [userId, name, target_amount, color || null, deadline || null]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update goal saved amount
goalsRouter.patch('/:id/add-funds', async (req, res) => {
  const userId = req.user!.sub;
  const { id } = req.params;
  const { amount } = req.body;

  if (typeof amount !== 'number' || amount <= 0) {
    res.status(400).json({ error: 'Invalid amount' });
    return;
  }

  try {
    const { rows } = await db.query(
      `UPDATE goals SET saved_amount = saved_amount + $1 
       WHERE id = $2 AND user_id = $3 RETURNING *`,
      [amount, id, userId]
    );
    if (rows.length === 0) {
      res.status(404).json({ error: 'Goal not found' });
      return;
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete goal
goalsRouter.delete('/:id', async (req, res) => {
  const userId = req.user!.sub;
  const { id } = req.params;

  try {
    const { rowCount } = await db.query(
      'DELETE FROM goals WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    if (rowCount === 0) {
      res.status(404).json({ error: 'Goal not found' });
      return;
    }
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});
