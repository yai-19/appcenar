const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Role = require('../models/Role');
const { ROLES } = require('../utils/constants');
const { appUrl } = require('../config/env');
const { createToken } = require('../services/token.service');
const { sendActivationEmail } = require('../services/mail.service');

const LIST = '/admin/admins';

const adminRole = () => Role.findOne({ name: ROLES.ADMIN });

const findAdmin = async (id) => {
  if (!mongoose.isValidObjectId(id)) return null;
  const role = await adminRole();
  return User.findOne({ _id: id, role: role._id });
};

// Reglas del PDF: el admin logueado no se edita ni se inactiva a sí mismo; el admin por defecto no lo modifica nadie.
// Devuelve true si se puede continuar; si no, ya redirigió con un mensaje.
const canModify = (req, res, admin) => {
  let msg;
  if (!admin) msg = 'Administrador no encontrado';
  else if (admin.isDefault) msg = 'El administrador por defecto no puede modificarse';
  else if (admin.id === req.session.user.id) msg = 'No puedes editar ni inactivar tu propio usuario';
  if (!msg) return true;
  req.flash('error', msg);
  res.redirect(LIST);
  return false;
};

// Vuelve al formulario con un mensaje, conservando lo escrito (menos las contraseñas)
const failForm = (req, res, msg, to) => {
  req.flash('error', msg);
  const { password, confirmPassword, ...old } = req.body;
  req.session.old = old;
  return res.redirect(to);
};

// GET /admin/admins
const index = async (req, res) => {
  const role = await adminRole();
  const admins = await User.find({ role: role._id }).sort({ createdAt: 1 });
  const items = admins.map((a) => ({
    id: a.id,
    firstName: a.firstName,
    lastName: a.lastName,
    userName: a.userName,
    cedula: a.cedula,
    email: a.email,
    isActive: a.isActive,
    isDefault: a.isDefault,
    isSelf: a.id === req.session.user.id,
    canModify: !a.isDefault && a.id !== req.session.user.id,
  }));
  res.render('admins/index', { title: 'Administradores', items });
};

// GET /admin/admins/new
const newForm = (_req, res) =>
  res.render('admins/form', {
    title: 'Crear administrador',
    isEdit: false,
    action: LIST,
    values: res.locals.old || {},
  });

// POST /admin/admins
const create = async (req, res) => {
  const { firstName, lastName, cedula, email, userName, password } = req.body;
  const back = `${LIST}/new`;

  const exists = await User.findOne({
    $or: [{ userName: userName.trim().toLowerCase() }, { email: email.trim().toLowerCase() }],
  });
  if (exists) return failForm(req, res, 'El nombre de usuario o el correo ya están registrados', back);

  const role = await adminRole();
  let user;
  try {
    user = await User.create({
      firstName,
      lastName,
      cedula,
      email,
      userName,
      password: await bcrypt.hash(password, 10),
      role: role._id,
      isActive: false, // como todo usuario nace inactivo; se activa por correo o con el botón Activar del listado
    });
  } catch (err) {
    if (err.code === 11000) return failForm(req, res, 'El nombre de usuario o el correo ya están registrados', back);
    throw err;
  }

  try {
    const token = await createToken(user.id, 'activation', 60 * 24);
    await sendActivationEmail(user.email, user.firstName, `${appUrl}/auth/activate/${token}`);
  } catch (err) {
    console.error('No se pudo enviar el correo de activación:', err.message);
  }

  req.flash('success', 'Administrador creado. Puedes activarlo desde el listado o por el correo que se le envió');
  res.redirect(LIST);
};

// GET /admin/admins/:id/edit
const editForm = async (req, res) => {
  const admin = await findAdmin(req.params.id);
  if (!canModify(req, res, admin)) return;
  const old = res.locals.old || {};
  res.render('admins/form', {
    title: 'Editar administrador',
    isEdit: true,
    action: `${LIST}/${admin.id}`,
    values: {
      firstName: old.firstName ?? admin.firstName,
      lastName: old.lastName ?? admin.lastName,
      cedula: old.cedula ?? admin.cedula,
      email: old.email ?? admin.email,
      userName: old.userName ?? admin.userName,
    },
  });
};

// POST /admin/admins/:id
const update = async (req, res) => {
  const admin = await findAdmin(req.params.id);
  if (!canModify(req, res, admin)) return;

  const { firstName, lastName, cedula, email, userName, password } = req.body;
  const back = `${LIST}/${admin.id}/edit`;

  const exists = await User.findOne({
    $or: [{ userName: userName.trim().toLowerCase() }, { email: email.trim().toLowerCase() }],
    _id: { $ne: admin._id },
  });
  if (exists) return failForm(req, res, 'El nombre de usuario o el correo ya están registrados', back);

  Object.assign(admin, { firstName, lastName, cedula, email, userName });
  if (password) admin.password = await bcrypt.hash(password, 10);
  try {
    await admin.save();
  } catch (err) {
    if (err.code === 11000) return failForm(req, res, 'El nombre de usuario o el correo ya están registrados', back);
    throw err;
  }

  req.flash('success', 'Administrador actualizado');
  res.redirect(LIST);
};

// POST /admin/admins/:id/status
const updateStatus = async (req, res) => {
  const admin = await findAdmin(req.params.id);
  if (!canModify(req, res, admin)) return;

  admin.isActive = req.body.isActive === 'true';
  await admin.save();

  req.flash('success', `Administrador ${admin.isActive ? 'activado' : 'inactivado'}`);
  res.redirect(LIST);
};

module.exports = { index, newForm, create, editForm, update, updateStatus };