const repo = require('./banks.repository');

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function getAll() {
  return repo.findAll();
}

async function create(input = {}) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name) throw httpError('El nombre del banco es obligatorio.');
  const notes = typeof input.notes === 'string' && input.notes.trim()
    ? input.notes.trim()
    : null;

  try {
    return await repo.create({ name, notes });
  } catch (error) {
    if (error.code === '23505') {
      throw httpError('Ya existe un banco con ese nombre.', 409);
    }
    throw error;
  }
}

module.exports = { getAll, create };
