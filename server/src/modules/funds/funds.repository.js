const pool = require('../../db/pool');

async function findOverview() {
  const [accounts, funds, allocations] = await Promise.all([
    pool.query('SELECT ab.id, ab.account AS name, ab.bank, a.currency, ab.total_balance AS "totalBalance", ab.in_funds AS "inFunds", ab.unassigned FROM v_account_summary ab JOIN accounts a ON a.id = ab.id WHERE a.is_active = TRUE ORDER BY ab.bank, ab.account'),
    pool.query('SELECT f.id, f.account_id AS "accountId", f.name, f.purpose, f.target_amount AS "targetAmount", f.is_active AS "isActive", a.currency, fb.balance FROM funds f JOIN accounts a ON a.id = f.account_id JOIN v_fund_balances fb ON fb.id = f.id ORDER BY f.is_active DESC, f.name'),
    pool.query('SELECT fa.id, fa.account_id AS "accountId", fa.from_fund_id AS "fromFundId", ff.name AS "fromFundName", fa.to_fund_id AS "toFundId", tf.name AS "toFundName", fa.amount, fa.occurred_on AS "occurredOn", fa.note, a.currency FROM fund_allocations fa JOIN accounts a ON a.id = fa.account_id LEFT JOIN funds ff ON ff.id = fa.from_fund_id LEFT JOIN funds tf ON tf.id = fa.to_fund_id ORDER BY fa.occurred_on DESC, fa.id DESC LIMIT 50')
  ]);
  return { accounts: accounts.rows, funds: funds.rows, allocations: allocations.rows };
}

async function create({ accountId, name, purpose, targetAmount }) {
  const { rows } = await pool.query('INSERT INTO funds (account_id, name, purpose, target_amount) SELECT id, $2, $3, $4 FROM accounts WHERE id = $1 AND is_active = TRUE RETURNING id', [accountId, name, purpose, targetAmount]);
  return rows[0];
}

async function allocate({ accountId, fromFundId, toFundId, amount, occurredOn, note }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const account = await client.query('SELECT id FROM accounts WHERE id = $1 AND is_active = TRUE FOR UPDATE', [accountId]);
    if (!account.rowCount) { const error = new Error('ACCOUNT_NOT_FOUND'); error.code = 'ACCOUNT_NOT_FOUND'; throw error; }
    const fundIds = [fromFundId, toFundId].filter(Boolean);
    if (fundIds.length) {
      const validFunds = await client.query('SELECT id FROM funds WHERE account_id = $1 AND is_active = TRUE AND id = ANY($2::bigint[])', [accountId, fundIds]);
      if (validFunds.rowCount !== new Set(fundIds.map(String)).size) { const error = new Error('FUND_NOT_FOUND'); error.code = 'FUND_NOT_FOUND'; throw error; }
    }
    const available = fromFundId
      ? await client.query('SELECT balance AS available FROM v_fund_balances WHERE id = $1', [fromFundId])
      : await client.query('SELECT unassigned AS available FROM v_account_summary WHERE id = $1', [accountId]);
    if (!available.rowCount) { const error = new Error('SOURCE_NOT_FOUND'); error.code = 'SOURCE_NOT_FOUND'; throw error; }
    const check = await client.query('SELECT $1::numeric <= $2::numeric AS allowed', [amount, available.rows[0].available]);
    if (!check.rows[0].allowed) { const error = new Error('INSUFFICIENT_FUNDS'); error.code = 'INSUFFICIENT_FUNDS'; throw error; }
    const result = await client.query('INSERT INTO fund_allocations (account_id, from_fund_id, to_fund_id, amount, occurred_on, note) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id', [accountId, fromFundId, toFundId, amount, occurredOn, note]);
    await client.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}

module.exports = { findOverview, create, allocate };
