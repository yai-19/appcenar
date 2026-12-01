const bcrypt = require('bcryptjs');
const User = require('../models/User');
require('../models/Role'); // necesario para populate('role')
const homeByRole = require('../utils/homeByRole');

const login = async (req, res, next) => {
  const id = req.body.userNameOrEmail.trim().toLowerCase();
  const user = await User.findOne({ $or: [{ userName: id }, { email: id }] })
    .select('+password')
    .populate('role');

  const validPassword = user && (await bcrypt.compare(req.body.password, user.password));
  if (!validPassword) {
    req.flash('error', 'Usuario o contraseña incorrectos');
    req.session.old = { userNameOrEmail: req.body.userNameOrEmail };
    return res.redirect('/auth/login');
  }

  // Cuenta inactiva: no entra aunque la contraseña sea correcta
  if (!user.isActive) {
    req.flash('error', 'Tu cuenta está inactiva. Revisa tu correo para activarla o contacta a un administrador');
    return res.redirect('/auth/login');
  }

  const sessionUser = {
    id: user.id,
    firstName: user.firstName,
    userName: user.userName,
    role: user.role.name,
  };

  // Se crea una sesión nueva al iniciar sesión (evita reutilizar una sesión anterior)
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.user = sessionUser;
    req.session.save((err2) => (err2 ? next(err2) : res.redirect(homeByRole(sessionUser.role))));
  });
};

const logout = (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    res.redirect('/auth/login');
  });
};

module.exports = { login, logout };