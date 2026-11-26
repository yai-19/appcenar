module.exports = (req, res, next) => {
  if (req.session.user) return next();
  req.flash('error', 'Debes iniciar sesión para continuar');
  res.redirect('/auth/login');
};