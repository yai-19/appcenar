const router = require('express').Router();
const redirectIfAuth = require('../middlewares/redirectIfAuth');
const isAuth = require('../middlewares/isAuth');
const validate = require('../middlewares/validate');
const { uploadSingle } = require('../middlewares/upload');
const { loginRules, registerRules, forgotRules, resetRules } = require('../validators/auth.validator');
const ctrl = require('../controllers/auth.controller');
const { registerCommerceRules } = require('../validators/commerceRegister.validator');
const commerceRegister = require('../controllers/commerceRegister.controller');
const createRateLimit = require('../middlewares/rateLimit');

// Límite de intentos por IP: 10 logins FALLIDOS cada 15 minutos y 30 registros/recuperaciones por hora
const tooManyAttempts = (req, res) => {
  req.flash('error', 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo');
  res.redirect(req.originalUrl);
};
const loginLimit = createRateLimit({ windowMs: 15 * 60 * 1000, max: 10, onLimit: tooManyAttempts, isSuccess: (_req, res) => /\/home$/.test(res.get('Location') || '') });
const accountLimit = createRateLimit({ windowMs: 60 * 60 * 1000, max: 30, onLimit: tooManyAttempts });

// Login (si ya hay sesión, se redirige al Home del rol)
router.get('/login', redirectIfAuth, (_req, res) => res.render('auth/login', { title: 'Iniciar sesión' }));
router.post('/login', redirectIfAuth, loginLimit, loginRules, validate, ctrl.login);
router.post('/logout', isAuth, ctrl.logout);

// Registro de cliente o delivery (Multer va antes de las reglas porque es quien lee el formulario)
router.get('/register', redirectIfAuth, ctrl.showRegister);
router.post('/register', redirectIfAuth, accountLimit, uploadSingle('profiles', 'profileImage'), registerRules, validate, ctrl.register);

// Activación de cuenta (enlace del correo)
router.get('/activate/:token', ctrl.activate);

// Restablecer contraseña
router.get('/forgot-password', redirectIfAuth, ctrl.showForgot);
router.post('/forgot-password', redirectIfAuth, accountLimit, forgotRules, validate, ctrl.forgotPassword);
router.get('/reset-password/:token', redirectIfAuth, ctrl.showReset);
router.post('/reset-password/:token', redirectIfAuth, accountLimit, resetRules, validate, ctrl.resetPassword);

// Registro de comercio (Multer va antes de las reglas porque es quien lee el formulario)
router.get('/register-commerce', redirectIfAuth, commerceRegister.showRegisterCommerce);
router.post('/register-commerce', redirectIfAuth, accountLimit, uploadSingle('logos', 'logo'), registerCommerceRules, validate, commerceRegister.registerCommerce);

module.exports = router;