const crypto = require('crypto');
const env = require('../config/env');

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest();
}

function requireStaffKey(req, res, next) {
  const key = req.get('X-API-Key') || '';

  if (!crypto.timingSafeEqual(sha256(key), sha256(env.counterApiKey))) {
    return res.status(401).json({
      erreur: { code: 'NON_AUTHENTIFIE', message: 'Clé du comptoir absente ou incorrecte.' },
    });
  }

  next();
}

module.exports = {
  requireStaffKey,
};
