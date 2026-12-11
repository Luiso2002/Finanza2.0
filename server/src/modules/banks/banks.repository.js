const pool = require('../../db/pool');

async function findAll() {
  const { rows } = await pool.query(
    'SELECT id, name, notes, created_at AS "createdAt" FROM banks ORDER BY name'
  );
  return rows;
}

async function create({ name, notes }) {
  const { rows } = await pool.query(
    'INSERT INTO banks (name, notes) VALUES ($1, $2) RETURNING id, name, notes, created_at AS "createdAt"',
    [name, notes]
  );
  return rows[0];
}

module.exports = { findAll, create };
