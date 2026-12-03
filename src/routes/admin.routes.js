const router = require('express').Router();
const isAuth = require('../middlewares/isAuth');
const hasRole = require('../middlewares/hasRole');
const validate = require('../middlewares/validate');
const { createAdminRules, updateAdminRules } = require('../validators/admin.validator');
const ctrl = require('../controllers/admin.controller');

// Mantenimiento de administradores: solo para Admin
router.use(isAuth, hasRole('Admin'));

router.get('/', ctrl.index);
router.get('/new', ctrl.newForm);
router.post('/', createAdminRules, validate, ctrl.create);
router.get('/:id/edit', ctrl.editForm);
router.post('/:id', updateAdminRules, validate, ctrl.update);
router.post('/:id/status', ctrl.updateStatus);

module.exports = router;