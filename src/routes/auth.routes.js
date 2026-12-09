const router = require('express').Router();
const redirectIfAuth = require('../middlewares/redirectIfAuth');
const isAuth = require('../middlewares/isAuth');
const validate = require('../middlewares/validate');
const { uploadSingle } = require('../middlewares/upload');
const { loginRules, registerRules, forgotRules, resetRules } = require('../validators/auth.validator');
const ctrl = require('../controllers/auth.controller');
const { registerCommerceRules } = require('../validators/commerceRegister.validator');
const commerceRegister = require('../controllers/commerceRegister.controller');

// Login (si ya hay sesión, se redirige al Home del rol)
router.get('/login', redirectIfAuth, (_req, res) => res.render('auth/login', { title: 'Iniciar sesión' }));
router.post('/login', redirectIfAuth, loginRules, validate, ctrl.login);
router.post('/logout', isAuth, ctrl.logout);

// Registro de cliente o delivery (Multer va antes de las reglas porque es quien lee el formulario)
router.get('/register', redirectIfAuth, ctrl.showRegister);
router.post('/register', redirectIfAuth, uploadSingle('profiles', 'profileImage'), registerRules, validate, ctrl.register);

// Activación de cuenta (enlace del correo)
router.get('/activate/:token', ctrl.activate);

// Restablecer contraseña
router.get('/forgot-password', redirectIfAuth, ctrl.showForgot);
router.post('/forgot-password', redirectIfAuth, forgotRules, validate, ctrl.forgotPassword);
router.get('/reset-password/:token', redirectIfAuth, ctrl.showReset);
router.post('/reset-password/:token', redirectIfAuth, resetRules, validate, ctrl.resetPassword);

// Registro de comercio (Multer va antes de las reglas porque es quien lee el formulario)
router.get('/register-commerce', redirectIfAuth, commerceRegister.showRegisterCommerce);
router.post('/register-commerce', redirectIfAuth, uploadSingle('logos', 'logo'), registerCommerceRules, validate, commerceRegister.registerCommerce);

module.exports = router;