const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { requireAuth, requireGuest, noStore, validateRegistration, validateLogin, validatePasswordChange } = require('../middlewares/auth.middleware');
const { loginLimiter, signupLimiter } = require('../middlewares/rate-limit.middleware');

router.get('/signup', requireGuest, noStore, authController.showSignup);
router.post('/signup', requireGuest, signupLimiter, validateRegistration, authController.creerUtilisateur);

router.get('/login', requireGuest, noStore, authController.showLogin);
router.post('/login', requireGuest, loginLimiter, validateLogin, authController.creerSession);

router.post('/logout', requireAuth, authController.supprimerSession);

router.get('/account', requireAuth, noStore, authController.showAccount);
router.get('/account/password', requireAuth, noStore, authController.showPasswordForm);
router.post('/account/password', requireAuth, noStore, validatePasswordChange, authController.changerMotDePasse);

module.exports = router;