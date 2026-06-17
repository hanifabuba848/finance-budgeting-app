import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';

import { authRouter } from './routes/auth.js';
import { budgetsRouter } from './routes/budgets.js';
import { categoriesRouter } from './routes/categories.js';
import { transactionsRouter } from './routes/transactions.js';
import { userRouter } from './routes/user.js';
import { goalsRouter } from './routes/goals.js';
import { billsRouter } from './routes/bills.js';

dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? '3000');

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/auth', authRouter);
app.use('/', userRouter);
app.use('/categories', categoriesRouter);
app.use('/transactions', transactionsRouter);
app.use('/budgets', budgetsRouter);
app.use('/goals', goalsRouter);
app.use('/bills', billsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
