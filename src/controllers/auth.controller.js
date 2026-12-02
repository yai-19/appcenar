const fs = require('fs');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Role = require('../models/Role');
const homeByRole = require('../utils/homeByRole');
const { appUrl } = require('../config/env');
const { filePath } = require('../middlewares/upload');
const { createToken, peekToken, consumeToken } = require('../services/token.service');
const { sendActivationEmail, sendResetPasswordEmail } = require('../services/mail.service');

const removeFile = (file) => {
  if (file) fs.unlink(file.path, () => {});
};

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

// GET /auth/register
const showRegister = (_req, res) => res.render('auth/register', { title: 'Crear cuenta' });

// POST /auth/register  (cliente o delivery)
const register = async (req, res) => {
  const { firstName, lastName, phone, email, userName, role: roleName, password } = req.body;

  // Si algo falla, se vuelve al formulario conservando lo escrito (menos las contraseñas)
  const back = (message) => {
    removeFile(req.file);
    req.flash('error', message);
    const { password: _p, confirmPassword: _c, ...old } = req.body;
    req.session.old = old;
    return res.redirect('/auth/register');
  };

  const exists = await User.findOne({
    $or: [{ userName: userName.trim().toLowerCase() }, { email: email.trim().toLowerCase() }],
  });
  if (exists) return back('El nombre de usuario o el correo ya están registrados');

  const role = await Role.findOne({ name: roleName });
  if (!role) return back('No se encontraron los roles. Ejecuta: npm run seed');

  let user;
  try {
    user = await User.create({
      firstName,
      lastName,
      phone,
      email,
      userName,
      password: await bcrypt.hash(password, 10),
      profileImage: filePath(req.file, 'profiles'),
      role: role._id,
      isActive: false, // todo usuario nace inactivo
      isAvailable: true, // solo importa para Delivery: nace libre
    });
  } catch (err) {
    if (err.code === 11000) return back('El nombre de usuario o el correo ya están registrados');
    throw err;
  }

  // Token de activación (24 horas) y correo con el enlace. Si el correo falla, el registro igual se completa.
  try {
    const token = await createToken(user.id, 'activation', 60 * 24);
    await sendActivationEmail(user.email, user.firstName, `${appUrl}/auth/activate/${token}`);
  } catch (err) {
    console.error('No se pudo enviar el correo de activación:', err.message);
  }

  req.flash('success', 'Cuenta creada. Revisa tu correo para activarla');
  res.redirect('/auth/login');
};

// GET /auth/activate/:token  (enlace del correo)
const activate = async (req, res) => {
  try {
    const doc = await consumeToken(req.params.token, 'activation');
    await User.findByIdAndUpdate(doc.user, { isActive: true });
    req.flash('success', 'Tu cuenta fue activada. Ya puedes iniciar sesión');
  } catch (err) {
    if (!err.status) throw err; // errores inesperados van al manejador general
    req.flash('error', err.message); // enlace inválido, usado o expirado
  }
  res.redirect('/auth/login');
};

// GET /auth/forgot-password
const showForgot = (_req, res) => res.render('auth/forgot-password', { title: 'Restablecer contraseña' });

// POST /auth/forgot-password
// Siempre muestra el mismo mensaje: así no se revela qué usuarios existen.
const forgotPassword = async (req, res) => {
  const id = req.body.userNameOrEmail.trim().toLowerCase();
  const user = await User.findOne({ $or: [{ userName: id }, { email: id }] });

  if (user) {
    try {
      const token = await createToken(user.id, 'reset', 60); // vale 1 hora
      await sendResetPasswordEmail(user.email, user.firstName, `${appUrl}/auth/reset-password/${token}`);
    } catch (err) {
      console.error('No se pudo enviar el correo de recuperación:', err.message);
    }
  }

  req.flash('success', 'Si el usuario existe, te enviamos un correo con el enlace para restablecer tu contraseña');
  res.redirect('/auth/login');
};

// GET /auth/reset-password/:token  (enlace del correo)
const showReset = async (req, res) => {
  try {
    await peekToken(req.params.token, 'reset'); // solo verifica, no gasta el token
  } catch (err) {
    if (!err.status) throw err;
    req.flash('error', err.message);
    return res.redirect('/auth/login');
  }
  res.render('auth/reset-password', { title: 'Nueva contraseña', token: req.params.token });
};

// POST /auth/reset-password/:token
const resetPassword = async (req, res) => {
  let doc;
  try {
    doc = await consumeToken(req.params.token, 'reset'); // el token queda inutilizable
  } catch (err) {
    if (!err.status) throw err;
    req.flash('error', err.message);
    return res.redirect('/auth/login');
  }

  await User.findByIdAndUpdate(doc.user, { password: await bcrypt.hash(req.body.password, 10) });
  req.flash('success', 'Contraseña actualizada. Ya puedes iniciar sesión');
  res.redirect('/auth/login');
};

module.exports = {
  login,
  logout,
  showRegister,
  register,
  activate,
  showForgot,
  forgotPassword,
  showReset,
  resetPassword,
};