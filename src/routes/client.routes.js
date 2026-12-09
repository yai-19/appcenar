const router = require('express').Router();
const isAuth = require('../middlewares/isAuth');
const hasRole = require('../middlewares/hasRole');
const validate = require('../middlewares/validate');
const { addressRules } = require('../validators/address.validator');
const client = require('../controllers/client.controller');
const address = require('../controllers/address.controller');
const favorite = require('../controllers/favorite.controller');
const cart = require('../controllers/cart.controller');
const orders = require('../controllers/clientOrder.controller');

// Todo lo de este archivo es solo para el rol Client. El router se monta en /client.
router.use(isAuth, hasRole('Client'));

// Home, comercios y catalogo
router.get('/home', client.home);
router.get('/commerces', client.commerces);
router.get('/commerces/:id/catalog', client.catalog);

// Favoritos
router.get('/favorites', favorite.index);
router.post('/favorites/:commerceId', favorite.add);
router.post('/favorites/:commerceId/delete', favorite.remove);

// Direcciones
router.get('/addresses', address.index);
router.get('/addresses/new', address.newForm);
router.post('/addresses', addressRules, validate, address.create);
router.get('/addresses/:id/edit', address.editForm);
router.post('/addresses/:id', addressRules, validate, address.update);
router.post('/addresses/:id/delete', address.remove);

// Carrito y confirmacion del pedido
router.post('/cart/add/:productId', cart.add);
router.post('/cart/remove/:productId', cart.remove);
router.post('/cart/clear', cart.clear);
router.get('/checkout', cart.checkout);
router.post('/checkout', cart.confirm);

// Mis pedidos
router.get('/orders', orders.index);
router.get('/orders/:id', orders.detail);

module.exports = router;
