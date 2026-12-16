const fs = require('fs');
const path = require('path');
const pool = require('../src/db/db');

async function initDb() {
  try {
    const sql = fs.readFileSync(path.resolve(__dirname, '../db/schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('Tables créées avec succès.');
  } catch (err) {
    console.error('Erreur lors de la création des tables :', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

initDb();