const pool = require('../../db/pool');

const cardSelect = [
  'SELECT c.id, c.bank_id AS "bankId", b.name AS "bankName", c.name, c.type,',
  'NULLIF(BTRIM(c.last4), \'\') AS "last4", c.account_id AS "accountId", a.name AS "accountName",',
  'c.credit_limit AS "creditLimit", c.statement_day AS "statementDay", c.due_day AS "dueDay",',
  'c.interest_rate AS "interestRate", c.opening_debt AS "openingDebt", c.is_active AS "isActive",',
  'COALESCE(s.current_debt, c.opening_debt) AS "currentDebt", s.available_credit AS "availableCredit",',
  'cy.statement_balance_due AS "statementBalanceDue", cy.due_date AS "dueDate", cy.days_to_due AS "daysToDue"',
  'FROM cards c JOIN banks b ON b.id = c.bank_id',
  'LEFT JOIN accounts a ON a.id = c.account_id',
  'LEFT JOIN v_credit_card_status s ON s.id = c.id',
  'LEFT JOIN v_credit_card_cycle cy ON cy.id = c.id'
].join(' ');

async function findAll() {
  const { rows } = await pool.query(cardSelect + ' ORDER BY b.name, c.name');
  return rows;
}

async function findById(id) {
  const { rows } = await pool.query(cardSelect + ' WHERE c.id = $1', [id]);
  return rows[0] ?? null;
}

async function findOptions() {
  const [banks, accounts] = await Promise.all([
    pool.query('SELECT id, name FROM banks ORDER BY name'),
    pool.query('SELECT id, bank_id AS "bankId", name, currency FROM accounts WHERE is_active = TRUE ORDER BY name')
  ]);
  return { banks: banks.rows, accounts: accounts.rows };
}

async function findAccountById(id) {
  const { rows } = await pool.query(
    'SELECT id, bank_id AS "bankId", currency, is_active AS "isActive" FROM accounts WHERE id = $1',
    [id]
  );
  return rows[0] ?? null;
}

async function create(card) {
  const { rows } = await pool.query(
    'INSERT INTO cards (bank_id, name, type, last4, account_id, credit_limit, statement_day, due_day, interest_rate, opening_debt) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id',
    [card.bankId, card.name, card.type, card.last4, card.accountId, card.creditLimit, card.statementDay, card.dueDay, card.interestRate, card.openingDebt]
  );
  return findById(rows[0].id);
}

module.exports = { findAll, findById, findOptions, findAccountById, create };
