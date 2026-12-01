const router = require('express').Router();
const redirectIfAuth = require('../middlewares/redirectIfAuth');
const isAuth = require('../middlewares/isAuth');
const validate = require('../middlewares/validate');
const { uploadSingle } = require('../middlewares/upload');
const { loginRules, registerRules } = require('../validators/auth.validator');
const ctrl = require('../controllers/auth.controller');

// Login (si ya hay sesión, se redirige al Home del rol)
router.get('/login', redirectIfAuth, (_req, res) => res.render('auth/login', { title: 'Iniciar sesión' }));
router.post('/login', redirectIfAuth, loginRules, validate, ctrl.login);
router.post('/logout', isAuth, ctrl.logout);

// Registro de cliente o delivery
router.get('/register', redirectIfAuth, ctrl.showRegister);
router.post(
  '/register',
  redirectIfAuth,
  uploadSingle('profiles', 'profileImage'),
  registerRules,
  validate,
  ctrl.register
);

// Activación de cuenta (enlace del correo)
router.get('/activate/:token', ctrl.activate);

module.exports = router;