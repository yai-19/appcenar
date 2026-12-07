const mongoose = require('mongoose');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const { ORDER_STATUSES, statusInfo } = require('../utils/orderStatus');
const { getMyCommerce, assignDelivery } = require('../services/orderOps.service');

const STATUS_OPTIONS = Object.values(ORDER_STATUSES);

// GET /commerce/home?status=...   (pedidos del comercio, mas reciente primero)
exports.index = async (req, res) => {
  const commerce = await getMyCommerce(req.session.user.id);
  const status = STATUS_OPTIONS.includes(req.query.status) ? req.query.status : '';
  const filter = { commerce: commerce._id, ...(status && { status }) };

  const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
  const items = orders.map((o) => ({
    id: String(o._id),
    commerceName: commerce.name,
    logo: commerce.logo,
    status: statusInfo(o.status),
    total: o.total,
    productsCount: o.items.reduce((n, l) => n + l.quantity, 0),
    createdAt: o.createdAt,
  }));

  res.render('commerce/orders/index', {
    title: 'Pedidos del comercio',
    items,
    statusOptions: [{ value: '', label: 'Todos' }, ...STATUS_OPTIONS.map((s) => ({ value: s, label: statusInfo(s).label }))].map((o) => ({
      ...o,
      selected: o.value === status,
    })),
  });
};

// GET /commerce/orders/:id
exports.detail = async (req, res) => {
  const commerce = await getMyCommerce(req.session.user.id);
  const { id } = req.params;
  // Se filtra por comercio: un pedido de otro comercio responde como si no existiera
  const order = mongoose.isValidObjectId(id) ? await Order.findOne({ _id: id, commerce: commerce._id }).lean() : null;
  if (!order) throw new AppError(404, 'El pedido no existe');

  res.render('commerce/orders/detail', {
    title: 'Detalle del pedido',
    order: {
      id: String(order._id),
      commerceName: commerce.name,
      logo: commerce.logo,
      status: statusInfo(order.status),
      createdAt: order.createdAt,
      items: order.items,
      subtotal: order.subtotal,
      itbis: order.itbis,
      itbisAmount: order.itbisAmount,
      total: order.total,
    },
    canAssign: order.status === ORDER_STATUSES.PENDING,
  });
};

// POST /commerce/orders/:id/assign-delivery
exports.assign = async (req, res) => {
  const { id } = req.params;
  const back = `/commerce/orders/${id}`;
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'El pedido no existe');

  try {
    await assignDelivery({ orderId: id, userId: req.session.user.id });
    req.flash('success', 'Delivery asignado. El pedido ahora está en proceso');
  } catch (err) {
    if (err.status === 409) req.flash('error', 'No hay delivery disponible en este momento, intente más tarde');
    else if (err.status === 400) req.flash('error', 'Solo se pueden asignar pedidos que estén pendientes');
    else throw err;
  }
  res.redirect(back);
};
