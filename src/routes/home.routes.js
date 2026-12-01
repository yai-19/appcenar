const router = require('express').Router();
const isAuth = require('../middlewares/isAuth');
const hasRole = require('../middlewares/hasRole');

// TEMPORAL: Home de cada rol. Cuando alguien cree el Home real de su rol,
// borra su línea de esta lista y registra su propia ruta en routes/index.js.
const HOMES = [
  { role: 'Client', url: '/client/home' },      // Perla
  { role: 'Commerce', url: '/commerce/home' },  // Luis
  { role: 'Delivery', url: '/delivery/home' },  // Luis
  { role: 'Admin', url: '/admin/home' },        // Luis
];

HOMES.forEach(({ role, url }) =>
  router.get(url, isAuth, hasRole(role), (_req, res) => res.render('home', { title: `Home ${role}`, role }))
);

module.exports = router;