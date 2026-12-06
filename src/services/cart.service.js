const { getActiveProductsByIds } = require('./catalog.service');
const { round2 } = require('../utils/money');

// El carrito vive en la sesion: { commerceId, productIds: [] }. Solo guarda ids;
// nombres y precios se leen siempre de la base de datos.
const getCart = (req) => {
  const c = req.session.cart;
  return c && Array.isArray(c.productIds) ? c : { commerceId: null, productIds: [] };
};

// Carrito listo para mostrar. Quita lo que ya no existe o se inactivo.
const buildCart = async (req) => {
  const cart = getCart(req);
  const products = cart.productIds.length ? await getActiveProductsByIds(cart.productIds) : [];
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const items = cart.productIds
    .map((id) => byId.get(id))
    .filter(Boolean)
    .map((p) => ({ id: String(p._id), name: p.name, price: round2(p.price), image: p.image }));

  if (items.length !== cart.productIds.length) {
    if (items.length) req.session.cart = { commerceId: cart.commerceId, productIds: items.map((i) => i.id) };
    else delete req.session.cart;
  }

  return {
    commerceId: items.length ? cart.commerceId : null,
    items,
    count: items.length,
    subtotal: round2(items.reduce((s, i) => s + i.price, 0)),
  };
};

module.exports = { getCart, buildCart };
