const mongoose = require('mongoose');
const CommerceType = require('../models/CommerceType');
const Commerce = require('../models/Commerce');
const Favorite = require('../models/Favorite');
const escapeRegex = require('../utils/escapeRegex');
const { getActiveCommerceUserIds, findActiveCommerce } = require('../services/commerce.service');
const { getCatalog } = require('../services/catalog.service');
const { buildCart } = require('../services/cart.service');

// GET /client/home  -> tipos de comercio activos
exports.home = async (_req, res) => {
  const types = await CommerceType.find({ isActive: { $ne: false } }).sort({ name: 1 }).lean();
  res.render('client/home', { title: 'Inicio', types });
};

// GET /client/commerces?type=<id>&search=<texto>
exports.commerces = async (req, res) => {
  const { type: typeId } = req.query;
  const type = mongoose.isValidObjectId(typeId)
    ? await CommerceType.findOne({ _id: typeId, isActive: { $ne: false } }).lean()
    : null;
  if (!type) {
    req.flash('error', 'Selecciona un tipo de comercio');
    return res.redirect('/client/home');
  }

  const search = String(req.query.search || '').trim();
  const filter = { commerceType: type._id, user: { $in: await getActiveCommerceUserIds() } };
  if (search) filter.name = { $regex: escapeRegex(search), $options: 'i' };

  const commerces = await Commerce.find(filter).sort({ name: 1 }).lean();
  const favIds = new Set(
    (await Favorite.find({ client: req.session.user.id, commerce: { $in: commerces.map((c) => c._id) } }).lean()).map((f) =>
      String(f.commerce)
    )
  );

  const back = req.originalUrl;
  const items = commerces.map((c) => ({ id: String(c._id), name: c.name, logo: c.logo, isFavorite: favIds.has(String(c._id)), back }));

  res.render('client/commerces', {
    title: type.name,
    type: { id: String(type._id), name: type.name },
    search,
    items,
    count: items.length,
    countText: items.length === 1 ? '1 comercio encontrado' : `${items.length} comercios encontrados`,
  });
};

// GET /client/commerces/:id/catalog
exports.catalog = async (req, res) => {
  const commerce = await findActiveCommerce(req.params.id);
  if (!commerce) {
    req.flash('error', 'El comercio no existe o no está disponible');
    return res.redirect('/client/home');
  }

  const [categories, cart, favorite] = await Promise.all([
    getCatalog(commerce._id),
    buildCart(req),
    Favorite.exists({ client: req.session.user.id, commerce: commerce._id }),
  ]);

  const commerceId = String(commerce._id);
  const cartOther = cart.count > 0 && cart.commerceId !== commerceId; // el pedido actual es de otro comercio
  const inCart = new Set(cart.items.map((i) => i.id));
  categories.forEach((c) => c.products.forEach((p) => (p.inCart = inCart.has(p.id))));

  res.render('client/catalog', {
    title: commerce.name,
    commerce: {
      id: commerceId,
      name: commerce.name,
      logo: commerce.logo,
      openingTime: commerce.openingTime,
      closingTime: commerce.closingTime,
      typeId: String(commerce.commerceType),
    },
    isFavorite: Boolean(favorite),
    categories,
    hasProducts: categories.length > 0,
    cart,
    cartOther,
    back: req.originalUrl,
  });
};
