import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const url = new URL(process.env.DATABASE_URL);
url.pathname = '/postgres';

const pool = new Pool({
  connectionString: url.toString(),
});

async function run() {
  try {
    await pool.query('CREATE DATABASE financebudgeting;');
    console.log('Database financebudgeting created successfully');
  } catch (err) {
    if (err.code === '42P04') {
      console.log('Database already exists');
    } else {
      console.error(err);
      process.exit(1);
    }
  } finally {
    await pool.end();
  }
}
run();
