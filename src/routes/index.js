const router = require('express').Router();
const homeByRole = require('../utils/homeByRole');

router.get('/', (req, res) =>
  res.redirect(req.session.user ? homeByRole(req.session.user.role) : '/auth/login')
);

router.use('/auth', require('./auth.routes'));            // Yailyn
router.use('/', require('./profile.routes'));             // Yailyn
router.use('/admin/admins', require('./admin.routes'));   // Yailyn
router.use('/admin', require('./adminUsers.routes'));     // Yailyn

router.use('/admin/commerce-types', require('./commerceType.routes')); // Perla
router.use('/client', require('./client.routes'));        // Perla

router.use('/commerce', require('./commerce.routes'));    // Luis (home, pedidos, categorías y productos)
router.use('/delivery', require('./delivery.routes'));    // Luis (home y pedidos)
router.use('/admin', require('./adminPanel.routes'));     // Luis (dashboard y configuración)

module.exports = router;