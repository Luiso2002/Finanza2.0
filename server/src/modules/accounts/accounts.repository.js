const pool = require('../../db/pool');

async function findAll() {
  const { rows } = await pool.query('SELECT * FROM accounts ORDER BY id');
  return rows;
}

async function findById(id) {
  const { rows } = await pool.query('SELECT * FROM accounts WHERE id = $1', [id]);
  return rows[0];
}

async function create({ name, balance }) {
  const { rows } = await pool.query(
    'INSERT INTO accounts (name, balance) VALUES ($1, $2) RETURNING *',
    [name, balance]
  );
  return rows[0];
}

module.exports = { findAll, findById, create };