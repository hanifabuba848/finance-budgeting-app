import fs from 'fs';
import path from 'path';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const files = [
  '../lib/format.ts',
  '../app/transaction/add.tsx',
  '../app/(tabs)/transactions.tsx',
  '../app/(tabs)/reports.tsx',
  '../app/(tabs)/index.tsx',
  '../app/(tabs)/budget.tsx',
  './sql/schema.sql'
];

for(let f of files) {
  let p = path.join(process.cwd(), f);
  if(fs.existsSync(p)) {
    let text = fs.readFileSync(p, 'utf8');
    text = text.replace(/'USD'/g, "'NGN'");
    text = text.replace(/USD/g, 'NGN'); // in case it's not quoted
    fs.writeFileSync(p, text, 'utf8');
    console.log('Updated ' + f);
  }
}

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function run() {
  try {
    await pool.query("UPDATE users SET currency = 'NGN';");
    console.log("Updated user currencies in DB to NGN.");
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

run();
