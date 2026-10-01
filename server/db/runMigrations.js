const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('Error: DATABASE_URL is not set in environment or .env file');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: (connectionString && (connectionString.includes('supabase.co') || connectionString.includes('sslmode=require'))) || process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false } 
    : false
});

async function run() {
  const client = await pool.connect();
  try {
    console.log('Connecting to database...');
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
    console.log('Applying schema.sql...');
    await client.query(schemaSql);
    console.log('Schema successfully applied!');

    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf-8');
    console.log('Applying seed.sql...');
    await client.query(seedSql);
    console.log('Seed permissions successfully applied!');
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
