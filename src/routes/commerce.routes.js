const router = require('express').Router();
const isAuth = require('../middlewares/isAuth');
const hasRole = require('../middlewares/hasRole');
const orders = require('../controllers/commerceOrder.controller');

const commerce = [isAuth, hasRole('Commerce')];

// Se monta en /commerce  (el perfil lo maneja profile.routes.js de Yailyn)
router.get('/home', ...commerce, orders.index);
router.get('/orders/:id', ...commerce, orders.detail);
router.post('/orders/:id/assign-delivery', ...commerce, orders.assign);

module.exports = router;
