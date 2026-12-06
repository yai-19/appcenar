const Favorite = require('../models/Favorite');
const Commerce = require('../models/Commerce');
const { findActiveCommerce, getActiveCommerceUserIds } = require('../services/commerce.service');
const safeBack = require('../utils/safeBack');

// GET /client/favorites
exports.index = async (req, res) => {
  const favorites = await Favorite.find({ client: req.session.user.id }).sort({ createdAt: -1 }).lean();
  const commerces = await Commerce.find({
    _id: { $in: favorites.map((f) => f.commerce) },
    user: { $in: await getActiveCommerceUserIds() }, // un comercio inactivo no se muestra
  }).lean();
  const byId = new Map(commerces.map((c) => [String(c._id), c]));

  const items = favorites
    .map((f) => byId.get(String(f.commerce)))
    .filter(Boolean)
    .map((c) => ({ id: String(c._id), name: c.name, logo: c.logo, back: '/client/favorites' }));

  res.render('client/favorites', { title: 'Mis favoritos', items });
};

// POST /client/favorites/:commerceId
exports.add = async (req, res) => {
  const back = safeBack(req, '/client/favorites');
  const commerce = await findActiveCommerce(req.params.commerceId);
  if (!commerce) {
    req.flash('error', 'El comercio no existe o no está disponible');
    return res.redirect(back);
  }
  try {
    await Favorite.create({ client: req.session.user.id, commerce: commerce._id });
    req.flash('success', `${commerce.name} se agregó a tus favoritos`);
  } catch (err) {
    if (err.code !== 11000) throw err;
    req.flash('error', 'Ese comercio ya está en tus favoritos'); // duplicado
  }
  res.redirect(back);
};

// POST /client/favorites/:commerceId/delete
exports.remove = async (req, res) => {
  const back = safeBack(req, '/client/favorites');
  // Se filtra por cliente: nadie puede quitar favoritos ajenos. Un id invalido simplemente no borra nada.
  const result = /^[a-f\d]{24}$/i.test(req.params.commerceId)
    ? await Favorite.deleteOne({ client: req.session.user.id, commerce: req.params.commerceId })
    : { deletedCount: 0 };
  if (result.deletedCount) req.flash('success', 'Comercio quitado de tus favoritos');
  else req.flash('error', 'Ese comercio no está en tus favoritos');
  res.redirect(back);
};
