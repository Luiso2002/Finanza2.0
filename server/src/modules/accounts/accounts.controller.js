const service = require('./accounts.service');

async function getAll(req, res, next) {
  try {
    res.json({ data: await service.getAll() });
  } catch (error) {
    next(error);
  }
}

async function getById(req, res, next) {
  try {
    res.json({ data: await service.getById(req.params.id) });
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    const account = await service.create(req.body);
    res.status(201).json({ data: account });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAll, getById, create };
