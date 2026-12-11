const { Router } = require('express');
const controller = require('./transactions.controller');

const router = Router();
router.get('/options', controller.getOptions);
router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.post('/', controller.create);

module.exports = router;
