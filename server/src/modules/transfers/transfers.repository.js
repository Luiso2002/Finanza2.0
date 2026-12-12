const pool = require('../../db/pool');

const transferSelect = `
    SELECT tr.id,
           tr.occurred_on AS "occurredOn",
           tr.amount,
           tr.note,
           outgoing.account_id AS "fromAccountId",
           source.name AS "fromAccountName",
           incoming.account_id AS "toAccountId",
           destination.name AS "toAccountName",
           incoming.credit_card_id AS "toCardId",
           target_card.name AS "toCardName",
           source.currency
    FROM transfers tr
    JOIN transactions outgoing
      ON outgoing.transfer_id = tr.id AND outgoing.kind = 'transfer_out'
    JOIN transactions incoming
      ON incoming.transfer_id = tr.id AND incoming.kind = 'transfer_in'
    LEFT JOIN accounts source ON source.id = outgoing.account_id
    LEFT JOIN accounts destination ON destination.id = incoming.account_id
    LEFT JOIN cards target_card ON target_card.id = incoming.credit_card_id
`;

async function findAll() {
    const { rows } = await pool.query(
        transferSelect + ' ORDER BY tr.occurred_on DESC, tr.id DESC'
    );
    return rows;
}

async function findAccountsByIds(ids) {
    const { rows } = await pool.query(
        'SELECT id, name, currency FROM accounts WHERE id = ANY($1::bigint[]) AND is_active = TRUE',
        [ids]
    );
    return rows;
}

async function findOptions() {
    const [accounts, creditCards] = await Promise.all([
        pool.query('SELECT id, name, currency FROM accounts WHERE is_active = TRUE ORDER BY name'),
        pool.query("SELECT id, name FROM cards WHERE is_active = TRUE AND type = 'credit' ORDER BY name")
    ]);
    return { accounts: accounts.rows, creditCards: creditCards.rows };
}

async function findCreditCardById(id) {
    const { rows } = await pool.query("SELECT id, name, type, is_active AS \"isActive\" FROM cards WHERE id = $1", [id]);
    return rows[0] ?? null;
}

async function create({ fromAccountId, toAccountId, toCardId, amount, occurredOn, note }) {
    const { rows } = await pool.query(
        'SELECT create_transfer($1::bigint, $2::bigint, $3::bigint, $4::numeric, $5::date, $6::text, NULL::bigint, NULL::bigint) AS "transferId"',
        [fromAccountId, toAccountId, toCardId, amount, occurredOn, note]
    );
    return rows[0].transferId;
}

async function findById(id) {
    const { rows } = await pool.query(transferSelect + ' WHERE tr.id = $1', [id]);
    return rows[0] ?? null;
}

module.exports = { findAll, findAccountsByIds, findCreditCardById, findOptions, create, findById };
