const { Router } = require('express');
const controller = require('./funds.controller');
const router = Router();
router.get('/', controller.getOverview);
router.post('/', controller.create);
router.post('/allocations', controller.allocate);
module.exports = router;
