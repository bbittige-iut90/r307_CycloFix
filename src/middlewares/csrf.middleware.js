const crypto = require('crypto');
const { afficherErreur } = require('./error');
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function csrfProtection(req, res, next) {
  if (req.path.startsWith('/api/')) { return next(); }
  if (!req.session) { return next(new Error('express-session doit être chargé avant csrfProtection.')); }
  if (!req.session.csrfToken) { req.session.csrfToken = crypto.randomBytes(32).toString('hex'); }

  res.locals.csrfToken = req.session.csrfToken;
  if (SAFE_METHODS.has(req.method)) { return next(); }

  const providedToken = (req.body && typeof req.body._csrf === 'string' ? req.body._csrf : '') || req.get('X-CSRF-Token') ||'';

  const expectedBuf = Buffer.from(req.session.csrfToken, 'utf8');
  const providedBuf = Buffer.from(providedToken, 'utf8');

  if ( !providedToken || expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf) ) {
    return afficherErreur(res, 403, 'Requête invalide ou expirée. Rechargez la page et réessayez.');
  }
  next();
}

module.exports = { csrfProtection };