const service = require('./banks.service');

async function getAll(req, res, next) {
  try {
    res.json({ data: await service.getAll() });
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

module.exports = { getAll, create };
