const path = require('path');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);

const env = require('./config/env');
const pool = require('./db/db');
const routes = require('./routes/index');
const passwordResetRoutes = require('./routes/password-reset.routes');
const staffRoutes = require('./routes/staff.routes');
const apiDocs = require('./docs/swagger');
const { routeInconnue, gestionErreur } = require('./middlewares/error');
const { csrfProtection } = require('./middlewares/csrf.middleware');

const app = express();

if (env.isProd) {
  app.set('trust proxy', 1);
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(helmet());
app.use(express.urlencoded({ extended: true, limit: '50kb' }));
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, '../public')));

app.use(
  session({
    store: new pgSession({
      pool,
      tableName: 'session',
    }),
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProd,
      maxAge: env.sessionMaxAgeMs,
    },
  })
);

app.use((req, res, next) => {
  const { userId, loginAt } = req.session;
  if (userId && (!loginAt || Date.now() - loginAt > env.sessionMaxAgeMs)) {
    return req.session.regenerate(next);
  }
  next();
});

const INFO_MESSAGES = {
  logged_out: 'Vous êtes déconnecté',
  password_reset: 'Mot de passe changé, connectez-vous.',
  password_changed: 'Votre mot de passe a bien été modifié.',
  code_requested: 'Si un compte existe avec cet email, un code a été créé. Appelez-nous au 03 84 00 00 00.',
};

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.infoMessage = INFO_MESSAGES[req.query.msg] || null;
  next();
});

app.use('/api-docs', apiDocs);
app.use(csrfProtection);

app.use('/', routes);
app.use('/', passwordResetRoutes);
app.use('/', staffRoutes);

app.use(routeInconnue);
app.use(gestionErreur);

if (require.main === module) {
  app.listen(env.port, () => {
    console.log(`Serveur démarré sur http://localhost:${env.port}`);
  });
}

module.exports = app;