const mongoose = require('mongoose');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const { ORDER_STATUSES, statusInfo } = require('../utils/orderStatus');
const { completeOrder } = require('../services/orderOps.service');

const STATUS_OPTIONS = Object.values(ORDER_STATUSES);

// GET /delivery/home?status=...   (pedidos asignados a este delivery, mas reciente primero)
exports.index = async (req, res) => {
  const status = STATUS_OPTIONS.includes(req.query.status) ? req.query.status : '';
  const filter = { delivery: req.session.user.id, ...(status && { status }) };

  const orders = await Order.find(filter).sort({ createdAt: -1 }).populate('commerce', 'name logo').lean();
  const items = orders.map((o) => ({
    id: String(o._id),
    commerceName: o.commerce ? o.commerce.name : 'Comercio',
    logo: o.commerce && o.commerce.logo,
    status: statusInfo(o.status),
    total: o.total,
    productsCount: o.items.reduce((n, l) => n + l.quantity, 0),
    createdAt: o.createdAt,
  }));

  res.render('delivery/orders/index', {
    title: 'Mis entregas',
    items,
    statusOptions: [{ value: '', label: 'Todos' }, ...STATUS_OPTIONS.map((s) => ({ value: s, label: statusInfo(s).label }))].map((o) => ({
      ...o,
      selected: o.value === status,
    })),
  });
};

// GET /delivery/orders/:id
exports.detail = async (req, res) => {
  const { id } = req.params;
  const order = mongoose.isValidObjectId(id)
    ? await Order.findOne({ _id: id, delivery: req.session.user.id }).populate('commerce', 'name logo').lean()
    : null;
  if (!order) throw new AppError(404, 'El pedido no existe');

  const inProgress = order.status === ORDER_STATUSES.IN_PROGRESS;
  res.render('delivery/orders/detail', {
    title: 'Detalle del pedido',
    order: {
      id: String(order._id),
      commerceName: order.commerce ? order.commerce.name : 'Comercio',
      logo: order.commerce && order.commerce.logo,
      status: statusInfo(order.status),
      createdAt: order.createdAt,
      items: order.items,
      total: order.total,
      // La direccion solo se muestra mientras el pedido esta en proceso
      address: inProgress ? order.addressSnapshot : null,
    },
    canComplete: inProgress,
  });
};

// POST /delivery/orders/:id/complete
exports.complete = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'El pedido no existe');

  try {
    await completeOrder({ orderId: id, userId: req.session.user.id });
    req.flash('success', 'Pedido completado. Ya estás disponible para nuevos pedidos');
  } catch (err) {
    if (err.status === 400) req.flash('error', 'Solo se pueden completar pedidos que estén en proceso');
    else if (err.status === 404) throw err;
    else throw err;
  }
  res.redirect(`/delivery/orders/${id}`);
};
