const passwordResetService = require('../services/password-reset.service');
const { validatePassword } = require('../services/password.service');

function showForgotForm(req, res) {
  res.render('reset/forgot', { error: null });
}

async function requestCode(req, res) {
  const email = passwordResetService.normalizeEmail((req.body || {}).email);

  if (!email) {
    return res.status(400).render('reset/forgot', { error: 'Indiquez votre adresse email.' });
  }

  await passwordResetService.requestCode(email);
  res.redirect('/reset-password?msg=code_requested');
}

function showResetForm(req, res) {
  res.render('reset/reset', { errors: {}, values: {} });
}

async function resetPassword(req, res) {
  const body = req.body || {};
  const email = passwordResetService.normalizeEmail(body.email);
  const code = typeof body.code === 'string' ? body.code.replace(/\s/g, '') : '';
  const values = { email, code };
  const errors = {};

  if (!email) {
    errors.email = 'Indiquez votre adresse email.';
  }
  if (!/^\d{6}$/.test(code)) {
    errors.code = 'Le code contient 6 chiffres.';
  }

  const passwordError = validatePassword(body.newPassword);
  if (passwordError) {
    errors.newPassword = passwordError;
  } else if (body.newPassword !== body.newPasswordConfirm) {
    errors.newPasswordConfirm = 'Les deux mots de passe ne sont pas identiques.';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).render('reset/reset', { errors, values });
  }

  const changed = await passwordResetService.resetPassword(email, code, body.newPassword);

  if (!changed) {
    return res.status(400).render('reset/reset', {
      errors: { global: 'Code invalide ou expiré.' },
      values,
    });
  }

  res.redirect('/login?msg=password_reset');
}

module.exports = {
  showForgotForm,
  requestCode,
  showResetForm,
  resetPassword,
};
