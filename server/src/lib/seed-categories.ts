import type { PoolClient } from 'pg';

const INCOME = [
  { name: 'Salary', color: '#22c55e', icon: 'briefcase' },
  { name: 'Freelance', color: '#10b981', icon: 'laptop' },
  { name: 'Other income', color: '#86efac', icon: 'plus.circle' },
];

const EXPENSE = [
  { name: 'Food', color: '#f97316', icon: 'fork.knife' },
  { name: 'Transport', color: '#3b82f6', icon: 'car' },
  { name: 'Bills', color: '#a855f7', icon: 'doc.text' },
  { name: 'Shopping', color: '#ec4899', icon: 'bag' },
  { name: 'Entertainment', color: '#eab308', icon: 'tv' },
  { name: 'Other', color: '#64748b', icon: 'ellipsis.circle' },
];

export async function seedDefaultCategories(client: PoolClient, userId: string) {
  await client.query('BEGIN');
  try {
    for (const row of INCOME) {
      await client.query(
        `INSERT INTO categories (user_id, name, type, color, icon)
         VALUES ($1, $2, 'income', $3, $4)
         ON CONFLICT (user_id, name, type) DO NOTHING`,
        [userId, row.name, row.color, row.icon],
      );
    }
    for (const row of EXPENSE) {
      await client.query(
        `INSERT INTO categories (user_id, name, type, color, icon)
         VALUES ($1, $2, 'expense', $3, $4)
         ON CONFLICT (user_id, name, type) DO NOTHING`,
        [userId, row.name, row.color, row.icon],
      );
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  }
}
