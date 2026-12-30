const express = require('express');
const { requireStaffKey } = require('../middlewares/staff.middleware');
const controller = require('../controllers/staff.controller');

const router = express.Router();

router.post('/api/staff/reset-code', requireStaffKey, controller.getResetCode);

module.exports = router;
