const router = require('express').Router();
const isAuth = require('../middlewares/isAuth');
const hasRole = require('../middlewares/hasRole');
const validateBack = require('../middlewares/validateBack');
const { uploadSingle } = require('../middlewares/upload');
const { categoryRules, productCreateRules, productUpdateRules } = require('../validators/orderConfig.validator');
const orders = require('../controllers/commerceOrder.controller');
const categories = require('../controllers/category.controller');
const products = require('../controllers/product.controller');

const commerce = [isAuth, hasRole('Commerce')];

router.get('/home', ...commerce, orders.index);
router.get('/orders/:id', ...commerce, orders.detail);
router.post('/orders/:id/assign-delivery', ...commerce, orders.assign);

router.get('/categories', ...commerce, categories.index);
router.get('/categories/new', ...commerce, categories.newForm);
router.post('/categories', ...commerce, categoryRules, validateBack, categories.create);
router.get('/categories/:id/edit', ...commerce, categories.editForm);
router.post('/categories/:id', ...commerce, categoryRules, validateBack, categories.update);
router.post('/categories/:id/delete', ...commerce, categories.remove);

router.get('/products', ...commerce, products.index);
router.get('/products/new', ...commerce, products.newForm);
router.post('/products', ...commerce, uploadSingle('products', 'image'), productCreateRules, validateBack, products.create);
router.get('/products/:id/edit', ...commerce, products.editForm);
router.post('/products/:id', ...commerce, uploadSingle('products', 'image'), productUpdateRules, validateBack, products.update);
router.post('/products/:id/delete', ...commerce, products.remove);

module.exports = router;
