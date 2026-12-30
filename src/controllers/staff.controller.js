const passwordResetService = require('../services/password-reset.service');

async function getResetCode(req, res) {
  const email = passwordResetService.normalizeEmail((req.body || {}).email);

  if (!email) {
    return res.status(400).json({
      erreur: { code: 'EMAIL_MANQUANT', message: "L'email du client est obligatoire." },
    });
  }

  const resetCode = await passwordResetService.findValidCode(email);

  if (!resetCode) {
    return res.status(404).json({
      erreur: { code: 'AUCUN_CODE', message: 'Aucun code valide pour cet email.' },
    });
  }

  res.set('Cache-Control', 'no-store');
  res.json({ email, code: resetCode.code, expiresAt: resetCode.expires_at });
}

module.exports = {
  getResetCode,
};
