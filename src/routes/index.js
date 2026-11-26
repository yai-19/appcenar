const router = require('express').Router();
const redirectIfAuth = require('../middlewares/redirectIfAuth');
const homeByRole = require('../utils/homeByRole');

router.get('/', (req, res) =>
  res.redirect(req.session.user ? homeByRole(req.session.user.role) : '/auth/login')
);

router.get('/auth/login', redirectIfAuth, (_req, res) =>
  res.render('auth/login', { title: 'Iniciar sesión' })
);

// Cada quien agrega aquí su línea:
// router.use('/auth', require('./auth.routes'));        // Yailyn
// router.use('/client', require('./client.routes'));    // Perla
// router.use('/commerce', require('./commerce.routes'));// Luis

module.exports = router;