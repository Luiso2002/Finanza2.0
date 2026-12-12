const service = require('./funds.service');
async function getOverview(req, res, next) { try { res.json({ data: await service.getOverview() }); } catch (error) { next(error); } }
async function create(req, res, next) { try { res.status(201).json({ data: await service.create(req.body) }); } catch (error) { next(error); } }
async function allocate(req, res, next) { try { res.status(201).json({ data: await service.allocate(req.body) }); } catch (error) { next(error); } }
module.exports = { getOverview, create, allocate };
