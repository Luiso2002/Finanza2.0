const express = require('express');
const cors = require('cors');
const pool = require('./db/pool');
const accountsRoutes = require('./modules/accounts/accounts.routes');
const cardsRoutes = require('./modules/cards/cards.routes');
const banksRoutes = require('./modules/banks/banks.routes');
const transactionsRoutes = require('./modules/transactions/transactions.routes');
const transfersRoutes = require('./modules/transfers/transfers.route');
const fundsRoutes = require('./modules/funds/funds.routes');

const app = express();
const dbUnavailableCodes = new Set([
  '28P01', '3D000', '57P03',
  'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN'
]);

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    console.error('Health check PostgreSQL falló. Código:', error.code || 'unknown');
    res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});

app.use('/api/accounts', accountsRoutes);
app.use('/api/cards', cardsRoutes);
app.use('/api/banks', banksRoutes);
app.use('/api/transactions', transactionsRoutes);
app.use('/api/transfers', transfersRoutes);
app.use('/api/funds', fundsRoutes);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status || (dbUnavailableCodes.has(error.code) ? 503 : 500);
  if (status >= 500) console.error('Error de API. Código:', error.code || 'unknown');
  res.status(status).json({
    error: status === 503
      ? 'No hay conexión disponible con PostgreSQL.'
      : status >= 500
        ? 'Error interno del servidor.'
        : error.message
  });
});

module.exports = app;


