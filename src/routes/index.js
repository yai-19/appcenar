const router = require('express').Router();
const homeByRole = require('../utils/homeByRole');

router.get('/', (req, res) =>
  res.redirect(req.session.user ? homeByRole(req.session.user.role) : '/auth/login')
);

router.use('/auth', require('./auth.routes'));  // Yailyn
router.use('/', require('./home.routes'));      // TEMPORAL (Homes de cada rol)
router.use('/', require('./profile.routes'));  // Yailyn
router.use('/admin/admins', require('./admin.routes'));  // Yailyn
router.use('/admin', require('./adminUsers.routes'));  // Yailyn


router.use('/admin/commerce-types', require('./commerceType.routes')); // Perla
router.use('/client', require('./client.routes')); // Perla (home, comercios, favoritos, direcciones, carrito, pedidos)
// Cada quien agrega aquí su línea:
// router.use('/commerce', require('./commerce.routes'));// Luis

module.exports = router;