const fs = require('fs');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Role = require('../models/Role');
const Commerce = require('../models/Commerce');
const CommerceType = require('../models/CommerceType');
const { ROLES } = require('../utils/constants');
const { appUrl } = require('../config/env');
const { filePath } = require('../middlewares/upload');
const { createToken } = require('../services/token.service');
const { sendActivationEmail } = require('../services/mail.service');

const removeFile = (file) => {
  if (file) fs.unlink(file.path, () => {});
};

// GET /auth/register-commerce
const showRegisterCommerce = async (_req, res) => {
  const old = res.locals.old || {};
  const types = await CommerceType.find({ isActive: { $ne: false } }).sort({ name: 1 }).lean();
  res.render('auth/register-commerce', {
    title: 'Registrar comercio',
    types: types.map((t) => ({ id: String(t._id), name: t.name, selected: String(t._id) === old.commerceType })),
  });
};

// POST /auth/register-commerce
const registerCommerce = async (req, res) => {
  const { name, phone, email, userName, openingTime, closingTime, commerceType, password } = req.body;

  // Si algo falla, se vuelve al formulario conservando lo escrito (menos las contraseñas)
  const back = (message) => {
    removeFile(req.file);
    req.flash('error', message);
    const { password: _p, confirmPassword: _c, ...old } = req.body;
    req.session.old = old;
    return res.redirect('/auth/register-commerce');
  };

  const exists = await User.findOne({
    $or: [{ userName: userName.trim().toLowerCase() }, { email: email.trim().toLowerCase() }],
  });
  if (exists) return back('El nombre de usuario o el correo ya están registrados');

  if (!(await CommerceType.exists({ _id: commerceType, isActive: { $ne: false } }))) {
    return back('El tipo de comercio seleccionado no existe');
  }

  const role = await Role.findOne({ name: ROLES.COMMERCE });
  if (!role) return back('No se encontraron los roles. Ejecuta: npm run seed');

  let user;
  try {
    user = await User.create({
      firstName: name, // el saludo del sistema usa firstName
      userName,
      email,
      password: await bcrypt.hash(password, 10),
      role: role._id,
      isActive: false, // todo usuario nace inactivo
    });
    await Commerce.create({
      user: user._id,
      name,
      phone,
      openingTime,
      closingTime,
      commerceType,
      logo: filePath(req.file, 'logos'),
    });
  } catch (err) {
    if (user) await User.deleteOne({ _id: user._id }); // no dejar un usuario sin comercio
    if (err.code === 11000) return back('El nombre de usuario o el correo ya están registrados');
    removeFile(req.file);
    throw err;
  }

  try {
    const token = await createToken(user.id, 'activation', 60 * 24);
    await sendActivationEmail(user.email, name, `${appUrl}/auth/activate/${token}`);
  } catch (err) {
    console.error('No se pudo enviar el correo de activación:', err.message);
  }

  req.flash('success', 'Comercio registrado. Revisa tu correo para activar la cuenta');
  res.redirect('/auth/login');
};

module.exports = { showRegisterCommerce, registerCommerce };