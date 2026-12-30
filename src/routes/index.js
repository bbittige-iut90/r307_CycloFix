const express = require('express');
const router = express.Router();
const authRoutes = require('./auth.routes');

router.get('/', (req, res) => {
  res.render('home');
});

router.use(authRoutes);

module.exports = router;