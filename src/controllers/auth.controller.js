const pool = require('../db/db');
const { hashPassword, verifyPassword, verifyDummy } = require('../services/password.service');
const { regenerateSession, destroyCurrentSession } = require('../services/session.service');

function showSignup(req, res) {
  res.render('auth/signup', {
    errors: {},
    values: { firstName: '', lastName: '', email: '' },
  });
}

async function creerUtilisateur(req, res, next) {
  const { firstName, lastName, email, password } = req.signupData;

  try {
    const hashedPassword = await hashPassword(password);

    const result = await pool.query(
    `
      INSERT INTO users (first_name, last_name, email, password_hash)
      VALUES ($1, $2, $3, $4)
      RETURNING id, first_name, last_name, email
    `, [firstName, lastName, email, hashedPassword]);
    const user = result.rows[0];

    await regenerateSession(req);
    req.session.userId = user.id;
    req.session.loginAt = Date.now();
    req.session.user = {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
    };
    req.session.loginAt = Date.now();

    return res.redirect('/account');
  } catch (error) {
    if (error.code === '23505') {
      return res.status(422).render('auth/signup', {
        errors: { email: 'Un compte existe déjà avec cet email.' },
        values: { firstName, lastName, email },
      });
    }
    next(error);
  }
}

function showLogin(req, res) {
  res.render('auth/login', {
    error: null,
    email: '',
  });
}

async function creerSession(req, res, next) {
  const { email, password } = req.loginData;
  try {
    const result = await pool.query(
      'SELECT id, first_name, last_name, email, password_hash FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      await verifyDummy(password);
      return res.status(401).render('auth/login', {
        error: 'Email ou mot de passe incorrect.',
        email,
      });
    }

    const user = result.rows[0];
    const isPasswordValid = await verifyPassword(user.password_hash, password);

    if (!isPasswordValid) {
      return res.status(401).render('auth/login', {
        error: 'Email ou mot de passe incorrect.',
        email,
      });
    }

    const returnTo = typeof req.session.returnTo === 'string' && req.session.returnTo.startsWith('/') && !req.session.returnTo.startsWith('//')
        ? req.session.returnTo : '/account';

    await regenerateSession(req);
    req.session.userId = user.id;
    req.session.user = {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
    };
    req.session.loginAt = Date.now();

    return res.redirect(returnTo);
  } catch (error) {
    next(error);
  }
}

async function supprimerSession(req, res, next) {
  try {
    await destroyCurrentSession(req, res);
    return res.redirect('/login?msg=logged_out');
  } catch (error) {
    next(error);
  }
}

async function showAccount(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT id, first_name, last_name, email, created_at FROM users WHERE id = $1',
      [req.session.userId]
    );

    if (result.rows.length === 0) {
      await destroyCurrentSession(req, res);
      return res.redirect('/login');
    }

    return res.render('account/index', {
      account: result.rows[0],
      passwordChanged: req.query.changed === '1',
    });
  } catch (error) {
    next(error);
  }
}

function showPasswordForm(req, res) {
  res.render('account/password', { errors: {} });
}

async function changerMotDePasse(req, res, next) {
  const { currentPassword, newPassword } = req.passwordChangeData;

  try {
    const result = await pool.query(
      'SELECT id, first_name, last_name, email, password_hash FROM users WHERE id = $1',
      [req.session.userId]
    );

    if (result.rows.length === 0) {
      await destroyCurrentSession(req, res);
      return res.redirect('/login');
    }

    const user = result.rows[0];
    const isCurrentValid = await verifyPassword(user.password_hash, currentPassword);

    if (!isCurrentValid) {
      return res.status(422).render('account/password', {
        errors: { currentPassword: 'Le mot de passe actuel est incorrect.' },
      });
    }

    const isSamePassword = await verifyPassword(user.password_hash, newPassword);
    if (isSamePassword) {
      return res.status(422).render('account/password', {
        errors: { newPassword: 'Choisissez un mot de passe différent du mot de passe actuel.' },
      });
    }

    const newHash = await hashPassword(newPassword);
    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, user.id]);
    const { loginAt } = req.session;

    await regenerateSession(req);
    req.session.userId = user.id;
    req.session.user = {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
    };
    req.session.loginAt = loginAt;

    await pool.query(
      "DELETE FROM session WHERE sess::jsonb->>'userId' = $1 AND sid <> $2",
      [String(user.id), req.sessionID]
    );

    return res.redirect('/account?changed=1');
  } catch (error) {
    next(error);
  }
}

module.exports = {
  showSignup,
  creerUtilisateur,
  showLogin,
  creerSession,
  supprimerSession,
  showAccount,
  showPasswordForm,
  changerMotDePasse,
};