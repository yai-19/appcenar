const router = require('express').Router();
const redirectIfAuth = require('../middlewares/redirectIfAuth');
const isAuth = require('../middlewares/isAuth');
const validate = require('../middlewares/validate');
const { loginRules } = require('../validators/auth.validator');
const ctrl = require('../controllers/auth.controller');

// Si ya hay sesión, se redirige al Home del rol 
router.get('/login', redirectIfAuth, (_req, res) => res.render('auth/login', { title: 'Iniciar sesión' }));
router.post('/login', redirectIfAuth, loginRules, validate, ctrl.login);

router.post('/logout', isAuth, ctrl.logout);

module.exports = router;