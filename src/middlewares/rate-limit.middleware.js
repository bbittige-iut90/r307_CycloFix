const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    return res.status(429).render('auth/login', {
      error: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.',
      email,
    });
  },
});

const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, 
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    const values = {
      firstName: typeof req.body?.firstName === 'string' ? req.body.firstName.trim() : '',
      lastName: typeof req.body?.lastName === 'string' ? req.body.lastName.trim() : '',
      email: typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '',
    };
    return res.status(429).render('auth/signup', {
      errors: { email: 'Trop de tentatives d’inscription. Réessayez plus tard.' },
      values,
    });
  },
});

module.exports = {
  loginLimiter,
  signupLimiter,
};