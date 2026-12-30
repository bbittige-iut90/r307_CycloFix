const express = require('express');
const { rateLimit } = require('express-rate-limit');
const controller = require('../controllers/password-reset.controller');

const router = express.Router();

function createLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: 'Trop de tentatives. Réessayez dans quelques minutes.',
  });
}

router.get('/forgot-password', controller.showForgotForm);
router.post('/forgot-password', createLimiter(), controller.requestCode);
router.get('/reset-password', controller.showResetForm);
router.post('/reset-password', createLimiter(), controller.resetPassword);

module.exports = router;
