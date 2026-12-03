const router = require('express').Router();
const isAuth = require('../middlewares/isAuth');
const hasRole = require('../middlewares/hasRole');
const validate = require('../middlewares/validate');
const { uploadSingle } = require('../middlewares/upload');
const { commerceTypeRules } = require('../validators/commerceType.validator');
const ctrl = require('../controllers/commerceType.controller');

const adminOnly = [isAuth, hasRole('Admin')];

// El icono se valida en el controller porque llega como req.file.
const fieldsRules = commerceTypeRules.slice(0, 2);

router.get('/', ...adminOnly, ctrl.index);

router.get('/new', ...adminOnly, ctrl.newForm);
router.post(
  '/',
  ...adminOnly,
  uploadSingle('commerce-types', 'icon'),
  ...fieldsRules,
  validate,
  ctrl.create
);

router.get('/:id/edit', ...adminOnly, ctrl.editForm);
router.post(
  '/:id',
  ...adminOnly,
  uploadSingle('commerce-types', 'icon'),
  ...fieldsRules,
  validate,
  ctrl.update
);

router.post('/:id/delete', ...adminOnly, ctrl.remove);

module.exports = router;
