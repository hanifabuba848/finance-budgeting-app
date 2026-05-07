import { Router } from 'express';
import { z } from 'zod';

import { pool } from '../db.js';
import { seedDefaultCategories } from '../lib/seed-categories.js';
import {
  generateRefreshToken,
  hashPassword,
  hashRefreshToken,
  signAccessToken,
  verifyPassword,
} from '../lib/tokens.js';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1).max(120),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

export const authRouter = Router();

async function issueTokens(userId: string, email: string) {
  const accessToken = signAccessToken({ sub: userId, email });
  const rawRefresh = generateRefreshToken();
  const tokenHash = hashRefreshToken(rawRefresh);
  const days = Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS ?? '14');
  const expiresAt = new Date(Date.now() + days * 86400_000);

  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt.toISOString()],
  );

  return { accessToken, refreshToken: rawRefresh, expiresAt };
}

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { email, password, name } = parsed.data;

  const client = await pool.connect();
  try {
    const existing = await client.query(`SELECT id FROM users WHERE lower(email) = lower($1)`, [
      email,
    ]);
    if (existing.rowCount) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }

    const passwordHash = await hashPassword(password);
    const userResult = await client.query(
      `INSERT INTO users (email, password_hash, name)
       VALUES ($1, $2, $3)
       RETURNING id, email, name, currency, created_at`,
      [email.toLowerCase(), passwordHash, name],
    );
    const user = userResult.rows[0] as {
      id: string;
      email: string;
      name: string;
      currency: string;
      created_at: string;
    };

    await seedDefaultCategories(client, user.id);

    const tokens = await issueTokens(user.id, user.email);
    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        currency: user.currency,
        created_at: user.created_at,
      },
      ...tokens,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
  } finally {
    client.release();
  }
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { email, password } = parsed.data;

  const result = await pool.query(
    `SELECT id, email, password_hash, name, currency, created_at FROM users WHERE lower(email) = lower($1)`,
    [email],
  );
  const row = result.rows[0] as
    | {
        id: string;
        email: string;
        password_hash: string;
        name: string;
        currency: string;
        created_at: string;
      }
    | undefined;

  if (!row || !(await verifyPassword(password, row.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const tokens = await issueTokens(row.id, row.email);
  res.json({
    user: {
      id: row.id,
      email: row.email,
      name: row.name,
      currency: row.currency,
      created_at: row.created_at,
    },
    ...tokens,
  });
});

authRouter.post('/refresh', async (req, res) => {
  const parsed = refreshSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const tokenHash = hashRefreshToken(parsed.data.refreshToken);

  const found = await pool.query(
    `SELECT rt.id, rt.user_id, u.email
     FROM refresh_tokens rt
     JOIN users u ON u.id = rt.user_id
     WHERE rt.token_hash = $1 AND rt.expires_at > NOW()`,
    [tokenHash],
  );

  const session = found.rows[0] as { id: string; user_id: string; email: string } | undefined;
  if (!session) {
    res.status(401).json({ error: 'Invalid refresh token' });
    return;
  }

  await pool.query(`DELETE FROM refresh_tokens WHERE id = $1`, [session.id]);

  const tokens = await issueTokens(session.user_id, session.email);
  res.json(tokens);
});

authRouter.post('/logout', async (req, res) => {
  const parsed = refreshSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const tokenHash = hashRefreshToken(parsed.data.refreshToken);
  await pool.query(`DELETE FROM refresh_tokens WHERE token_hash = $1`, [tokenHash]);
  res.status(204).send();
});
