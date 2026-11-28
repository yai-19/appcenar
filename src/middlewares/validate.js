const fs = require('fs');
const { validationResult } = require('express-validator');

module.exports = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  // Si ya se había subido una imagen, se borra para no dejar archivos huérfanos
  if (req.file) fs.unlink(req.file.path, () => {});

  req.flash('error', errors.array().map((e) => e.msg));
  const { password, confirmPassword, ...old } = req.body;
  req.session.old = old;
  res.redirect(req.get('Referer') || '/');
};