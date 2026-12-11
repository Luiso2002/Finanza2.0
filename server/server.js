const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = require('./src/app');
const pool = require('./src/db/pool');

const port = Number(process.env.PORT || 3001);
pool.query('SELECT NOW()')
  .then(r => console.log('PostgreSQL OK:', r.rows[0].now))
  .catch(e => console.error('PostgreSQL FALLÓ:', e.code, e.message));
const server = app.listen(port, () => {
  console.log('API lista en http://localhost:' + port);
});

let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);