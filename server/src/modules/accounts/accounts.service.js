const repo = require('./accounts.repository');

async function getAll() {
  return repo.findAll();
}

async function getById(id) {
  const account = await repo.findById(id);
  if (!account) {
    const err = new Error('Cuenta no encontrada');
    err.status = 404;
    throw err;
  }
  return account;
}

async function create({ name, balance = 0 }) {
  if (!name) {
    const err = new Error('El nombre es obligatorio');
    err.status = 400;
    throw err;
  }
  return repo.create({ name, balance });
}

module.exports = { getAll, getById, create };