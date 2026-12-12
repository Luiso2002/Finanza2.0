const repo = require('./transfers.repository');

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value + 'T00:00:00Z')) &&
    new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
}

async function getAll() {
  return repo.findAll();
}

async function getOptions() {
  return repo.findOptions();
}

async function create(input = {}) {
  const fromAccountId = String(input.fromAccountId ?? '');
  const toAccountId = input.toAccountId ? String(input.toAccountId) : null;
  const toCardId = input.toCardId ? String(input.toCardId) : null;

  if (!/^[1-9]\d*$/.test(fromAccountId) || Boolean(toAccountId) === Boolean(toCardId)) {
    throw httpError('Selecciona una cuenta de origen y una cuenta o tarjeta de destino.');
  }
  if ((toAccountId && !/^[1-9]\d*$/.test(toAccountId)) || (toCardId && !/^[1-9]\d*$/.test(toCardId))) {
    throw httpError('Selecciona un destino válido.');
  }
  if (fromAccountId === toAccountId) {
    throw httpError('La cuenta de origen y destino deben ser distintas.');
  }

  const amount = String(input.amount ?? '');
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
    throw httpError('El monto debe ser positivo y tener hasta dos decimales.');
  }

  const occurredOn = String(input.occurredOn ?? '');
  if (!validDate(occurredOn)) throw httpError('Indica una fecha válida.');

  const note = typeof input.note === 'string' ? input.note.trim() : '';
  if (note.length > 500) throw httpError('La descripción no puede superar 500 caracteres.');

  const accounts = await repo.findAccountsByIds(toAccountId ? [fromAccountId, toAccountId] : [fromAccountId]);
  const source = accounts.find((account) => String(account.id) === fromAccountId);
  if (!source || (toAccountId && !accounts.some((account) => String(account.id) === toAccountId))) {
    throw httpError('No se encontraron las cuentas activas seleccionadas.');
  }
  if (toAccountId) {
    const destination = accounts.find((account) => String(account.id) === toAccountId);
    if (source.currency !== destination.currency) {
      throw httpError('Por ahora las transferencias requieren cuentas en la misma moneda.');
    }
  }
  if (toCardId) {
    const card = await repo.findCreditCardById(toCardId);
    if (!card || !card.isActive || card.type !== 'credit') throw httpError('Selecciona una tarjeta de crédito activa.');
  }

  try {
    const transferId = await repo.create({
      fromAccountId,
      toAccountId,
      toCardId,
      amount,
      occurredOn,
      note: note || null
    });
    return repo.findById(transferId);
  } catch (error) {
    if (error.code === '23503') throw httpError('Una de las cuentas o tarjetas ya no existe.');
    if (error.code === '23514' || error.code === '22P02') {
      throw httpError('Los datos de la transferencia no son válidos.');
    }
    if (error.code === 'P0001') throw httpError('PostgreSQL rechazó esta transferencia.');
    throw error;
  }
}

module.exports = { getAll, getOptions, create };
