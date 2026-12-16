function routeInconnue(req, res) {
    res.status(404).send('404 - Page introuvable');
}

function gestionErreur(err, req, res, next) {
    console.error(err);
    if (res.headersSent) {
        return next(err);
    }
    return res.status(500).json({
        error: "Erreur interne du serveur."
    });
}

module.exports = {
    gestionErreur,
    routeInconnue
}