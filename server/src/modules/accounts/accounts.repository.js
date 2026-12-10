const pool = require('../../db/pool');

const accountSelect = `
  SELECT
    a.id,
    a.bank_id AS "bankId",
    b.name AS "bankName",
    a.name,
    a.type,
    NULLIF(BTRIM(a.account_last4), '') AS "accountLast4",
    a.currency,
    a.opening_balance AS "openingBalance",
    a.is_active AS "isActive",
    COALESCE(v.balance, a.opening_balance) AS balance
  FROM accounts a
  JOIN banks b ON b.id = a.bank_id
  LEFT JOIN v_account_balances v ON v.id = a.id
`;

async function findAll() {
  const { rows } = await pool.query(
    `${accountSelect} ORDER BY b.name, a.name`
  );

  return rows;
}

async function findById(id) {
  const { rows } = await pool.query(
    `${accountSelect} WHERE a.id = $1`,
    [id]
  );

  return rows[0] ?? null;
}

async function create({
  bankId,
  name,
  type,
  accountLast4 = null,
  currency = 'GTQ',
  openingBalance = '0'
}) {
  const { rows } = await pool.query(
    `INSERT INTO accounts
       (bank_id, name, type, account_last4, currency, opening_balance)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [bankId, name, type, accountLast4, currency, openingBalance]
  );

  return findById(rows[0].id);
}

module.exports = { findAll, findById, create };