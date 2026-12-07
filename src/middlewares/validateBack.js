const fs = require('fs');
const { validationResult } = require('express-validator');

// Si el formulario es invalido: avisa con flash, conserva lo escrito y vuelve a la pantalla anterior
module.exports = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  if (req.file) fs.unlink(req.file.path, () => {});
  req.flash('error', errors.array().map((e) => e.msg));
  req.session.old = { ...req.body };
  res.redirect(req.get('Referer') || '/');
};
