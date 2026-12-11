const { Router } = require('express');
const controller = require('./transfers.controlador');

const router = Router();
router.get('/options', controller.getOptions);
router.get('/', controller.getAll);
router.post('/', controller.create);

module.exports = router;
