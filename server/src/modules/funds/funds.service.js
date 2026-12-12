const repo = require('./funds.repository');
function httpError(message, status = 400) { const error = new Error(message); error.status = status; return error; }
function validDate(value) { return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + 'T00:00:00Z')) && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value; }
function amount(value, label, optional = false) {
  if (optional && (value === null || value === undefined || value === '')) return null;
  const text = String(value ?? '');
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(text) || Number(text) <= 0) throw httpError(label);
  return text;
}
async function getOverview() { return repo.findOverview(); }
async function create(input = {}) {
  const accountId = String(input.accountId ?? '');
  if (!/^[1-9]\d*$/.test(accountId)) throw httpError('Selecciona una cuenta válida.');
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name || name.length > 100) throw httpError('El nombre del apartado es obligatorio y no debe superar 100 caracteres.');
  const purpose = typeof input.purpose === 'string' ? input.purpose.trim() : '';
  if (purpose.length > 500) throw httpError('El propósito no debe superar 500 caracteres.');
  const targetAmount = amount(input.targetAmount, 'La meta debe ser mayor que cero.', true);
  try {
    const created = await repo.create({ accountId, name, purpose: purpose || null, targetAmount });
    if (!created) throw httpError('La cuenta no existe o está inactiva.', 404);
    return created;
  }
  catch (error) {
    if (error.code === '23503') throw httpError('La cuenta seleccionada no existe.');
    if (error.code === '23505') throw httpError('Ya existe un apartado con ese nombre en la cuenta.');
    throw error;
  }
}
async function allocate(input = {}) {
  const accountId = String(input.accountId ?? '');
  const fromFundId = input.fromFundId ? String(input.fromFundId) : null;
  const toFundId = input.toFundId ? String(input.toFundId) : null;
  if (!/^[1-9]\d*$/.test(accountId)) throw httpError('Selecciona una cuenta válida.');
  if (!fromFundId && !toFundId) throw httpError('Selecciona el apartado de origen o destino.');
  if ([fromFundId, toFundId].some((id) => id && !/^[1-9]\d*$/.test(id))) throw httpError('Selecciona apartados válidos.');
  if (fromFundId && toFundId && fromFundId === toFundId) throw httpError('El origen y destino deben ser distintos.');
  const value = amount(input.amount, 'El monto debe ser positivo y tener hasta dos decimales.');
  const occurredOn = String(input.occurredOn ?? '');
  if (!validDate(occurredOn)) throw httpError('Indica una fecha válida.');
  const note = typeof input.note === 'string' ? input.note.trim() : '';
  if (note.length > 500) throw httpError('La descripción no puede superar 500 caracteres.');
  try {
    const result = await repo.allocate({ accountId, fromFundId, toFundId, amount: value, occurredOn, note: note || null });
    return { id: result.id, ...(await repo.findOverview()) };
  } catch (error) {
    if (error.code === 'ACCOUNT_NOT_FOUND') throw httpError('La cuenta no existe o está inactiva.', 404);
    if (error.code === 'FUND_NOT_FOUND' || error.code === 'SOURCE_NOT_FOUND') throw httpError('El apartado no existe, está inactivo o no pertenece a esa cuenta.');
    if (error.code === 'INSUFFICIENT_FUNDS') throw httpError('El origen no tiene suficiente saldo asignado.');
    if (error.code === '23503' || error.code === '23514') throw httpError('La asignación no cumple las reglas de la base de datos.');
    throw error;
  }
}
module.exports = { getOverview, create, allocate };
