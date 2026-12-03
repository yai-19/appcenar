const router = require('express').Router();
const isAuth = require('../middlewares/isAuth');
const hasRole = require('../middlewares/hasRole');
const ctrl = require('../controllers/adminUsers.controller');

// Listados de clientes y de delivery (solo Admin). El router se monta en /admin.
const admin = [isAuth, hasRole('Admin')];

router.get('/clients', admin, ctrl.listClients);
router.post('/clients/:id/status', admin, ctrl.setClientStatus);

router.get('/deliveries', admin, ctrl.listDeliveries);
router.post('/deliveries/:id/status', admin, ctrl.setDeliveryStatus);

module.exports = router;