const repo = require('./cards.repository');

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function positiveAmount(value, label, allowZero = false) {
  const amount = String(value ?? '');
  const valid = /^\d{1,12}(\.\d{1,2})?$/.test(amount);
  if (!valid || (allowZero ? Number(amount) < 0 : Number(amount) <= 0)) {
    throw httpError(label);
  }
  return amount;
}

function optionalDay(value, label) {
  if (value === undefined || value === null || value === '') return null;
  const day = Number(value);
  if (!Number.isInteger(day) || day < 1 || day > 31) throw httpError(label);
  return day;
}

async function getAll() {
  return repo.findAll();
}

async function getOptions() {
  return repo.findOptions();
}

async function create(input = {}) {
  const bankId = String(input.bankId ?? '');
  if (!/^[1-9]\d*$/.test(bankId)) throw httpError('Selecciona un banco válido.');

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name) throw httpError('El nombre de la tarjeta es obligatorio.');
  if (name.length > 120) throw httpError('El nombre no puede superar 120 caracteres.');

  const type = input.type;
  if (!['debit', 'credit'].includes(type)) throw httpError('El tipo debe ser débito o crédito.');

  const last4 = input.last4 ?? null;
  if (last4 !== null && (typeof last4 !== 'string' || !/^\d{4}$/.test(last4))) {
    throw httpError('Los últimos dígitos deben ser exactamente cuatro números.');
  }

  let accountId = null;
  let creditLimit = null;
  let statementDay = null;
  let dueDay = null;
  let interestRate = null;
  let openingDebt = '0';

  if (type === 'debit') {
    accountId = String(input.accountId ?? '');
    if (!/^[1-9]\d*$/.test(accountId)) throw httpError('Selecciona la cuenta asociada a la tarjeta de débito.');

    const account = await repo.findAccountById(accountId);
    if (!account || !account.isActive) throw httpError('La cuenta asociada no existe o está inactiva.');
    if (String(account.bankId) !== bankId) {
      throw httpError('La tarjeta y la cuenta deben pertenecer al mismo banco.');
    }
  } else {
    creditLimit = positiveAmount(input.creditLimit, 'El límite de crédito debe ser mayor que cero.');
    openingDebt = positiveAmount(input.openingDebt ?? '0', 'La deuda inicial no es válida.', true);
    statementDay = optionalDay(input.statementDay, 'El día de corte debe estar entre 1 y 31.');
    dueDay = optionalDay(input.dueDay, 'El día de pago debe estar entre 1 y 31.');

    if (input.interestRate !== undefined && input.interestRate !== null && input.interestRate !== '') {
      const rate = String(input.interestRate);
      if (!/^\d{1,3}(\.\d{1,3})?$/.test(rate) || Number(rate) > 999.999) {
        throw httpError('La tasa de interés debe tener hasta tres decimales.');
      }
      interestRate = rate;
    }
  }

  try {
    return await repo.create({
      bankId, name, type, last4, accountId, creditLimit,
      statementDay, dueDay, interestRate, openingDebt
    });
  } catch (error) {
    if (error.code === '23503') throw httpError('El banco indicado no existe.');
    if (error.code === '23514' || error.code === '22P02') {
      throw httpError('Los datos de la tarjeta no cumplen las reglas de la base de datos.');
    }
    throw error;
  }
}

module.exports = { getAll, getOptions, create };
