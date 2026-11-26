const homeByRole = require('../utils/homeByRole');

// Uso: router.get('/client/home', isAuth, hasRole('Client'), controlador)
module.exports = (...roles) => (req, res, next) => {
  const user = req.session.user;
  if (user && roles.includes(user.role)) return next();
  req.flash('error', 'No tienes permiso para acceder a esa sección');
  res.redirect(user ? homeByRole(user.role) : '/auth/login');
};