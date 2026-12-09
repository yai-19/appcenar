const router = require('express').Router();
const isAuth = require('../middlewares/isAuth');
const hasRole = require('../middlewares/hasRole');
const orders = require('../controllers/deliveryOrder.controller');

const delivery = [isAuth, hasRole('Delivery')];

// Se monta en /delivery  (el perfil lo maneja profile.routes.js de Yailyn)
router.get('/home', ...delivery, orders.index);
router.get('/orders/:id', ...delivery, orders.detail);
router.post('/orders/:id/complete', ...delivery, orders.complete);

module.exports = router;
