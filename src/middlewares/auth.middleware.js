const { validatePassword } = require('../services/password.service');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_REGEX = /^[a-zA-ZÀ-ÿ\s'-]+$/;

function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    // Mémorise la page voulue avant redirection vers /login (Q8)
    if (req.method === 'GET' && req.originalUrl.startsWith('/') && !req.originalUrl.startsWith('//')) {
      req.session.returnTo = req.originalUrl;
    }
    return res.redirect('/login');
  }
  next();
}

function requireGuest(req, res, next) {
  if (req.session && req.session.userId) {
    return res.redirect('/account');
  }
  next();
}

function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  next();
}

function validateRegistration(req, res, next) {
  const { firstName, lastName, email, password, passwordConfirm } = req.body || {};

  const errors = {};
  const values = {
    firstName: typeof firstName === 'string' ? firstName.trim() : '',
    lastName: typeof lastName === 'string' ? lastName.trim() : '',
    email: typeof email === 'string' ? email.trim().toLowerCase() : '',
  };

  // vérif nom / prenom
  if (!values.firstName) {
    errors.firstName = 'Le prénom est obligatoire.';
  } else if (!NAME_REGEX.test(values.firstName) || values.firstName.length > 100) {
    errors.firstName = 'Le prénom contient des caractères non autorisés ou est trop long.';
  }

  if (!values.lastName) {
    errors.lastName = 'Le nom est obligatoire.';
  } else if (!NAME_REGEX.test(values.lastName) || values.lastName.length > 100) {
    errors.lastName = 'Le nom contient des caractères non autorisés ou est trop long.';
  }

  // verif email
  if (!values.email) {
    errors.email = "L'email est obligatoire.";
  } else if (!EMAIL_REGEX.test(values.email) || values.email.length > 254) {
    errors.email = "Le format de l'email est invalide.";
  }

  // vérif mdp
  const passwordError = validatePassword(password);
  if (passwordError) {
    errors.password = passwordError;
  }

  if (password !== passwordConfirm) {
    errors.passwordConfirm = 'Les deux mots de passe ne correspondent pas.';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(422).render('auth/signup', { errors, values });
  }

  req.signupData = {
    ...values,
    password,
  };

  next();
}

function validateLogin(req, res, next) {
  const { email, password } = req.body || {};
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!normalizedEmail || typeof password !== 'string' || !password) {
    return res.status(401).render('auth/login', {
      error: 'Email ou mot de passe incorrect.',
      email: normalizedEmail,
    });
  }

  req.loginData = {
    email: normalizedEmail,
    password,
  };
  next();
}

function validatePasswordChange(req, res, next) {
  const { currentPassword, newPassword, newPasswordConfirm } = req.body || {};
  const errors = {};

  if (typeof currentPassword !== 'string' || !currentPassword) {
    errors.currentPassword = 'Le mot de passe actuel est obligatoire.';
  }

  const passwordError = validatePassword(newPassword);
  if (passwordError) { errors.newPassword = passwordError; }

  if (newPassword !== newPasswordConfirm) {
    errors.newPasswordConfirm = 'Les deux nouveaux mots de passe ne correspondent pas.';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(422).render('account/password', { errors });
  }

  req.passwordChangeData = { currentPassword, newPassword };
  next();
}

module.exports = {
  requireAuth,
  requireGuest,
  noStore,
  validateRegistration,
  validateLogin,
  validatePasswordChange,
};