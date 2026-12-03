const router = require('express').Router();
const isAuth = require('../middlewares/isAuth');
const hasRole = require('../middlewares/hasRole');
const validate = require('../middlewares/validate');
const { uploadSingle } = require('../middlewares/upload');
const { profileRules } = require('../validators/profile.validator');
const { commerceProfileRules } = require('../validators/commerceRegister.validator');
const ctrl = require('../controllers/profile.controller');
const commerceCtrl = require('../controllers/commerceProfile.controller');

// Mi perfil de Client y de Delivery
['Client', 'Delivery'].forEach((role) => {
  const url = `/${role.toLowerCase()}/profile`;
  router.get(url, isAuth, hasRole(role), ctrl.show);
  // Multer va antes de las reglas porque es quien lee el formulario
  router.post(url, isAuth, hasRole(role), uploadSingle('profiles', 'profileImage'), profileRules, validate, ctrl.update);
});

// Mi perfil de Commerce (logo, horario, teléfono y correo)
router.get('/commerce/profile', isAuth, hasRole('Commerce'), commerceCtrl.show);
router.post(
  '/commerce/profile',
  isAuth,
  hasRole('Commerce'),
  uploadSingle('logos', 'logo'),
  commerceProfileRules,
  validate,
  commerceCtrl.update
);

module.exports = router;