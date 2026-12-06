const mongoose = require('mongoose');
const Address = require('../models/Address');
const AppError = require('../utils/AppError');
const safeBack = require('../utils/safeBack');
const { calculateTotals } = require('../utils/money');
const { getActiveProductsByIds, getItbisRate } = require('../services/catalog.service');
const { findActiveCommerce } = require('../services/commerce.service');
const { getCart, buildCart } = require('../services/cart.service');
const { createOrder } = require('../services/order.service');

// POST /client/cart/add/:productId
exports.add = async (req, res) => {
  const { productId } = req.params;
  const product = mongoose.isValidObjectId(productId) ? (await getActiveProductsByIds([productId]))[0] : null;
  const commerce = product ? await findActiveCommerce(product.commerce) : null;
  if (!product || !commerce) {
    req.flash('error', 'El producto no está disponible');
    return res.redirect(safeBack(req, '/client/home'));
  }

  const back = safeBack(req, `/client/commerces/${commerce._id}/catalog`);
  const cart = getCart(req);

  if (cart.productIds.length && cart.commerceId !== String(commerce._id)) {
    req.flash('error', 'Tu pedido ya tiene productos de otro comercio. Vacíalo para empezar uno nuevo');
    return res.redirect(back);
  }
  if (cart.productIds.includes(String(product._id))) {
    req.flash('error', 'Ese producto ya está en tu pedido');
    return res.redirect(back);
  }

  req.session.cart = { commerceId: String(commerce._id), productIds: [...cart.productIds, String(product._id)] };
  res.redirect(back);
};

// POST /client/cart/remove/:productId
exports.remove = (req, res) => {
  const cart = getCart(req);
  const productIds = cart.productIds.filter((id) => id !== req.params.productId);
  if (productIds.length) req.session.cart = { commerceId: cart.commerceId, productIds };
  else delete req.session.cart;
  res.redirect(safeBack(req, '/client/home'));
};

// POST /client/cart/clear
exports.clear = (req, res) => {
  delete req.session.cart;
  res.redirect(safeBack(req, '/client/home'));
};

// GET /client/checkout
exports.checkout = async (req, res) => {
  const cart = await buildCart(req);
  if (cart.count === 0) {
    req.flash('error', 'Agrega al menos un producto a tu pedido para continuar');
    return res.redirect('/client/home');
  }
  const commerce = await findActiveCommerce(cart.commerceId);
  if (!commerce) {
    delete req.session.cart;
    req.flash('error', 'El comercio ya no está disponible');
    return res.redirect('/client/home');
  }

  const [addresses, rate] = await Promise.all([
    Address.find({ client: req.session.user.id }).sort({ createdAt: -1 }).lean(),
    getItbisRate(),
  ]);
  const totals = calculateTotals(cart.items.map((i) => ({ price: i.price, quantity: 1 })), rate);

  res.render('client/checkout', {
    title: 'Confirmar pedido',
    commerce: { id: String(commerce._id), name: commerce.name, logo: commerce.logo },
    cart,
    totals,
    addresses: addresses.map((a, i) => ({ ...a, checked: i === 0 })),
    hasAddresses: addresses.length > 0,
  });
};

// POST /client/checkout
exports.confirm = async (req, res) => {
  const cart = await buildCart(req);
  if (cart.count === 0) {
    req.flash('error', 'Tu pedido está vacío');
    return res.redirect('/client/home');
  }
  if (!req.body.addressId) {
    req.flash('error', 'Selecciona una dirección de entrega');
    return res.redirect('/client/checkout');
  }

  try {
    await createOrder({
      clientId: req.session.user.id,
      addressId: req.body.addressId,
      items: cart.items.map((i) => ({ productId: i.id, quantity: 1 })), // en la web cada producto va una sola vez
    });
  } catch (err) {
    if (err instanceof AppError && err.status < 500) {
      req.flash('error', err.message);
      return res.redirect('/client/checkout');
    }
    throw err;
  }

  delete req.session.cart;
  req.flash('success', 'Tu pedido fue creado correctamente');
  res.redirect('/client/orders');
};
