const { Router } = require('express');
const controller = require('./cards.controller');

const router = Router();
router.get('/options', controller.getOptions);
router.get('/', controller.getAll);
router.post('/', controller.create);

module.exports = router;
