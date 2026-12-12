const repo = require('./transactions.repository');

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function getAll() {
  return repo.findAll();
}

async function getById(id) {
  if (!/^[1-9]\d*$/.test(String(id))) throw httpError('El id debe ser un entero positivo.');
  const transaction = await repo.findById(id);
  if (!transaction) throw httpError('Movimiento no encontrado.', 404);
  return transaction;
}

async function getOptions() {
  return repo.findOptions();
}

async function create(input = {}) {
  const kind = input.kind;
  if (!['income', 'expense'].includes(kind)) {
    throw httpError('kind debe ser income o expense.');
  }

  const accountId = input.accountId ? String(input.accountId) : null;
  const creditCardId = input.creditCardId ? String(input.creditCardId) : null;
  const fundId = input.fundId ? String(input.fundId) : null;
  if (Boolean(accountId) === Boolean(creditCardId)) throw httpError('Selecciona una cuenta o una tarjeta de crédito.');
  if (kind === 'income' && creditCardId) throw httpError('Los ingresos deben registrarse en una cuenta.');
  if ((accountId && !/^[1-9]\d*$/.test(accountId)) || (creditCardId && !/^[1-9]\d*$/.test(creditCardId))) throw httpError('Selecciona un destino válido.');
  if (creditCardId) {
    const card = await repo.findCreditCardById(creditCardId);
    if (!card || !card.isActive || card.type !== 'credit') throw httpError('Selecciona una tarjeta de crédito activa.');
  }
  if (fundId) {
    if (!/^[1-9]\d*$/.test(fundId) || !accountId) throw httpError('Los apartados se usan con movimientos de una cuenta.');
    const fund = await repo.findFundById(fundId);
    if (!fund || !fund.isActive || String(fund.accountId) !== accountId) throw httpError('El apartado debe pertenecer a la cuenta seleccionada.');
  }

  const amount = String(input.amount ?? '');
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
    throw httpError('El monto debe ser mayor que cero y tener hasta dos decimales.');
  }

  const occurredOn = String(input.occurredOn ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(occurredOn) ||
      Number.isNaN(Date.parse(occurredOn + 'T00:00:00Z')) ||
      new Date(occurredOn + 'T00:00:00Z').toISOString().slice(0, 10) !== occurredOn) {
    throw httpError('Indica una fecha válida.');
  }

  const categoryId = input.categoryId ? String(input.categoryId) : null;
  if (categoryId && !/^[1-9]\d*$/.test(categoryId)) {
    throw httpError('Selecciona una categoría válida.');
  }
  if (categoryId) {
    const category = await repo.findCategoryById(categoryId);
    if (!category) throw httpError('La categoría no existe.');
    if (category.kind !== kind) {
      throw httpError('La categoría debe coincidir con el tipo de movimiento.');
    }
  }

  const description = typeof input.description === 'string' ? input.description.trim() : '';
  if (description.length > 500) throw httpError('La descripción no puede superar 500 caracteres.');

  try {
    return await repo.create({ occurredOn, kind, amount, description, accountId, creditCardId, fundId, categoryId });
  } catch (error) {
    if (error.code === '23503') throw httpError('La cuenta o categoría seleccionada ya no existe.');
    if (error.code === '23514') throw httpError('Los datos no cumplen las reglas de la base de datos.');
    if (error.code === '22P02') throw httpError('Uno de los datos enviados no tiene un formato válido.');
    throw error;
  }
}

module.exports = { getAll, getById, getOptions, create };
