const repo = require('./accounts.repository');

const accountTypes = new Set([
  'savings',
  'checking',
  'payroll',
  'investment',
  'cash',
  'other'
]);

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function getAll() {
  return repo.findAll();
}

async function getById(id) {
  if (!/^[1-9]\d*$/.test(id)) {
    throw httpError('El id debe ser un entero positivo.');
  }

  const account = await repo.findById(id);
  if (!account) {
    throw httpError('Cuenta no encontrada.', 404);
  }

  return account;
}

async function create(input = {}) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name) {
    throw httpError('El nombre de la cuenta es obligatorio.');
  }

  const bankId = String(input.bankId ?? '');
  if (!/^[1-9]\d*$/.test(bankId)) {
    throw httpError('bankId debe ser un entero positivo.');
  }

  if (!accountTypes.has(input.type)) {
    throw httpError('El tipo de cuenta no es válido.');
  }

  const accountLast4 = input.accountLast4 ?? null;
  if (accountLast4 !== null &&
      (typeof accountLast4 !== 'string' || !/^\d{4}$/.test(accountLast4))) {
    throw httpError('accountLast4 debe contener exactamente cuatro dígitos.');
  }

  const currency = String(input.currency ?? 'GTQ').toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw httpError('currency debe ser un código de tres letras, como GTQ.');
  }

  const openingBalance = String(input.openingBalance ?? '0');
  if (!/^-?\d{1,12}(\.\d{1,2})?$/.test(openingBalance)) {
    throw httpError('openingBalance debe ser un monto con hasta dos decimales, enviado como texto.');
  }

  try {
    return await repo.create({
      bankId,
      name,
      type: input.type,
      accountLast4,
      currency,
      openingBalance
    });
  } catch (error) {
    if (error.code === '23503') {
      throw httpError('El banco indicado no existe.');
    }
    if (error.code === '23505') {
      throw httpError('Ya existe una cuenta con ese nombre en ese banco.', 409);
    }
    throw error;
  }
}

module.exports = { getAll, getById, create };
