const router = require('express').Router();
const isAuth = require('../middlewares/isAuth');
const hasRole = require('../middlewares/hasRole');
const validateBack = require('../middlewares/validateBack');
const { configRules } = require('../validators/orderConfig.validator');
const dashboard = require('../controllers/adminDashboard.controller');
const configuration = require('../controllers/configuration.controller');

const admin = [isAuth, hasRole('Admin')];

// Se monta en /admin
router.get('/home', ...admin, dashboard.home);

router.get('/configuration', ...admin, configuration.index);
router.get('/configuration/edit', ...admin, configuration.editForm);
router.post('/configuration', ...admin, configRules, validateBack, configuration.update);

module.exports = router;
