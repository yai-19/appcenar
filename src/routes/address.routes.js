const router = require('express').Router();

const isAuth = require('../middlewares/isAuth');
const hasRole = require('../middlewares/hasRole');
const validate = require('../middlewares/validate');

const { addressRules } = require('../validators/address.validator');

const ctrl = require('../controllers/address.controller');

const clientOnly = [isAuth, hasRole('Client')];

router.get('/', ...clientOnly, ctrl.index);

router.get('/new', ...clientOnly, ctrl.newForm);

router.post(
  '/',
  ...clientOnly,
  addressRules,
  validate,
  ctrl.create
);

router.get(
  '/:id/edit',
  ...clientOnly,
  ctrl.editForm
);

router.post(
  '/:id',
  ...clientOnly,
  addressRules,
  validate,
  ctrl.update
);

router.post(
  '/:id/delete',
  ...clientOnly,
  ctrl.remove
);

module.exports = router;