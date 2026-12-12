const pool = require('../../db/pool');

const transactionSelect = 'SELECT t.id, t.occurred_on AS "occurredOn", t.kind, t.amount, t.description, t.account_id AS "accountId", a.name AS "accountName", t.credit_card_id AS "creditCardId", cc.name AS "creditCardName", t.fund_id AS "fundId", f.name AS "fundName", COALESCE(a.currency, \'GTQ\') AS currency, t.category_id AS "categoryId", cat.name AS "categoryName" FROM transactions t LEFT JOIN accounts a ON a.id = t.account_id LEFT JOIN cards cc ON cc.id = t.credit_card_id LEFT JOIN funds f ON f.id = t.fund_id LEFT JOIN categories cat ON cat.id = t.category_id';

async function findAll(limit = 100) {
  const { rows } = await pool.query(
    transactionSelect + " WHERE t.kind IN ('income', 'expense') ORDER BY t.occurred_on DESC, t.id DESC LIMIT $1",
    [limit]
  );
  return rows;
}

async function findById(id) {
  const { rows } = await pool.query(transactionSelect + ' WHERE t.id = $1', [id]);
  return rows[0] ?? null;
}

async function findOptions() {
  const [accounts, creditCards, funds, categories] = await Promise.all([
    pool.query('SELECT id, name, type, currency FROM accounts WHERE is_active = TRUE ORDER BY name'),
    pool.query("SELECT id, name FROM cards WHERE is_active = TRUE AND type = 'credit' ORDER BY name"),
    pool.query('SELECT id, account_id AS "accountId", name FROM funds WHERE is_active = TRUE ORDER BY name'),
    pool.query('SELECT id, parent_id AS "parentId", name, kind FROM categories ORDER BY parent_id NULLS FIRST, name')
  ]);
  return { accounts: accounts.rows, creditCards: creditCards.rows, funds: funds.rows, categories: categories.rows };
}

async function findCategoryById(id) {
  const { rows } = await pool.query('SELECT id, kind FROM categories WHERE id = $1', [id]);
  return rows[0] ?? null;
}

async function findCreditCardById(id) {
  const { rows } = await pool.query("SELECT id, name, type, is_active AS \"isActive\" FROM cards WHERE id = $1", [id]);
  return rows[0] ?? null;
}

async function findFundById(id) {
  const { rows } = await pool.query('SELECT id, account_id AS "accountId", is_active AS "isActive" FROM funds WHERE id = $1', [id]);
  return rows[0] ?? null;
}

async function create(transaction) {
  const { rows } = await pool.query(
    'INSERT INTO transactions (occurred_on, kind, amount, description, account_id, credit_card_id, fund_id, category_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id',
    [transaction.occurredOn, transaction.kind, transaction.amount, transaction.description, transaction.accountId, transaction.creditCardId, transaction.fundId, transaction.categoryId]
  );
  return findById(rows[0].id);
}

module.exports = { findAll, findById, findOptions, findCategoryById, findCreditCardById, findFundById, create };
