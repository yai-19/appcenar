const router = require('express').Router();
const isAuth = require('../middlewares/isAuth');
const hasRole = require('../middlewares/hasRole');
const validate = require('../middlewares/validate');
const { uploadSingle } = require('../middlewares/upload');
const { profileRules } = require('../validators/profile.validator');
const ctrl = require('../controllers/profile.controller');

// Mi perfil de Client y de Delivery (el de Commerce tiene otros campos y se hace aparte)
['Client', 'Delivery'].forEach((role) => {
  const url = `/${role.toLowerCase()}/profile`;
  router.get(url, isAuth, hasRole(role), ctrl.show);
  // Multer va antes de las reglas porque es quien lee el formulario
  router.post(url, isAuth, hasRole(role), uploadSingle('profiles', 'profileImage'), profileRules, validate, ctrl.update);
});

module.exports = router;