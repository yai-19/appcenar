const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const homeByRole = require('../utils/homeByRole');
const { filePath } = require('../middlewares/upload');

// Borra del disco una imagen guardada (ruta tipo "/uploads/profiles/xxx.png")
const removeUploaded = (publicPath) => {
  if (publicPath) fs.unlink(path.join(__dirname, '..', '..', 'public', publicPath), () => {});
};

const profileUrl = (role) => `/${role.toLowerCase()}/profile`;

// GET /client/profile  y  GET /delivery/profile
const show = async (req, res) => {
  const user = await User.findById(req.session.user.id);
  const old = res.locals.old || {};
  res.render('profile/edit', {
    title: 'Mi perfil',
    profileImage: user.profileImage,
    // Si la validación falló, se muestra lo que el usuario había escrito; si no, los valores guardados
    firstName: old.firstName ?? user.firstName,
    lastName: old.lastName ?? user.lastName,
    phone: old.phone ?? user.phone,
    action: profileUrl(req.session.user.role),
    homeUrl: homeByRole(req.session.user.role),
  });
};

// POST /client/profile  y  POST /delivery/profile
const update = async (req, res) => {
  try {
    const user = await User.findById(req.session.user.id);
    const oldImage = user.profileImage;

    user.firstName = req.body.firstName;
    user.lastName = req.body.lastName;
    user.phone = req.body.phone;
    if (req.file) user.profileImage = filePath(req.file, 'profiles'); // la foto es opcional

    await user.save();
    if (req.file) removeUploaded(oldImage); // solo se borra la foto anterior si todo se guardó bien

    req.session.user.firstName = user.firstName; // para que el saludo se actualice
    req.flash('success', 'Perfil actualizado correctamente');
    res.redirect(profileUrl(req.session.user.role));
  } catch (err) {
    if (req.file) fs.unlink(req.file.path, () => {}); // no dejar la foto nueva huérfana
    throw err;
  }
};

module.exports = { show, update };