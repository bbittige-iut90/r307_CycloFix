function afficherErreur(res, status, message) {
  if (res.req.originalUrl.startsWith('/api/')) {
    return res.status(status).json({ erreur: { code: 'ERREUR', message } });
  }
  res.locals.user ??= null;
  res.locals.infoMessage ??= null;
  res.locals.csrfToken ??= '';
  return res.status(status).render('error', { status, message });
}

function routeInconnue(req, res) {
    return afficherErreur(res, 404, 'Page introuvable.');
}

function gestionErreur(err, req, res, next) {
    console.error(err);
    if (res.headersSent) {
        return next(err);
    }
    return afficherErreur(res, 500, 'Erreur interne du serveur.');
}

module.exports = {
    gestionErreur,
    routeInconnue,
    afficherErreur
}