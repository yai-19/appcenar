const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Commerce = require('../models/Commerce');
const { filePath } = require('../middlewares/upload');

const PROFILE = '/commerce/profile';

const removeUploaded = (publicPath) => {
  if (publicPath) fs.unlink(path.join(__dirname, '..', '..', 'public', publicPath), () => {});
};

// GET /commerce/profile
const show = async (req, res) => {
  const [user, commerce] = await Promise.all([
    User.findById(req.session.user.id),
    Commerce.findOne({ user: req.session.user.id }),
  ]);
  if (!user || !commerce) {
    req.flash('error', 'No se encontró el perfil del comercio');
    return res.redirect('/');
  }
  const old = res.locals.old || {};
  res.render('commerce/profile', {
    title: 'Mi perfil',
    name: commerce.name,
    logo: commerce.logo,
    // Si la validación falló, se muestra lo que escribió; si no, los valores guardados
    email: old.email ?? user.email,
    phone: old.phone ?? commerce.phone,
    openingTime: old.openingTime ?? commerce.openingTime,
    closingTime: old.closingTime ?? commerce.closingTime,
    homeUrl: '/commerce/home',
  });
};

// POST /commerce/profile
const update = async (req, res) => {
  try {
    const [user, commerce] = await Promise.all([
      User.findById(req.session.user.id),
      Commerce.findOne({ user: req.session.user.id }),
    ]);
    if (!user || !commerce) {
      if (req.file) fs.unlink(req.file.path, () => {});
      req.flash('error', 'No se encontró el perfil del comercio');
      return res.redirect('/');
    }

    const email = req.body.email.trim().toLowerCase();
    if (await User.findOne({ email, _id: { $ne: user._id } })) {
      if (req.file) fs.unlink(req.file.path, () => {});
      req.flash('error', 'Ese correo ya está registrado');
      req.session.old = req.body;
      return res.redirect(PROFILE);
    }

    const oldLogo = commerce.logo;
    user.email = email;
    commerce.phone = req.body.phone;
    commerce.openingTime = req.body.openingTime;
    commerce.closingTime = req.body.closingTime;
    if (req.file) commerce.logo = filePath(req.file, 'logos'); // el logo es opcional

    await user.save();
    await commerce.save();
    if (req.file) removeUploaded(oldLogo); // solo se borra el logo anterior si todo se guardó bien

    req.flash('success', 'Perfil actualizado correctamente');
    res.redirect(PROFILE);
  } catch (err) {
    if (req.file) fs.unlink(req.file.path, () => {}); // no dejar el logo nuevo huérfano
    throw err;
  }
};

module.exports = { show, update };