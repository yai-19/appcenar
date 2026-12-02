const homeByRole = require('../utils/homeByRole');

// Para login/registro/reset: si ya inició sesión, va directo al Home de su rol.
// Los mensajes flash ya fueron leídos por el middleware global de app.js; se vuelven a guardar
// para que no se pierdan en esta redirección y se muestren en el Home.
module.exports = (req, res, next) => {
  if (!req.session.user) return next();
  (res.locals.errorMessages || []).forEach((m) => req.flash('error', m));
  (res.locals.successMessages || []).forEach((m) => req.flash('success', m));
  res.redirect(homeByRole(req.session.user.role));
};