const service = require('./transactions.service');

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

async function getOptions(req, res, next) {
  try {
    res.json({ data: await service.getOptions() });
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    res.status(201).json({ data: await service.create(req.body) });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAll, getById, getOptions, create };
