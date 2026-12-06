const mongoose = require('mongoose');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const { ORDER_STATUSES, statusInfo } = require('../utils/orderStatus');

const STATUS_OPTIONS = Object.values(ORDER_STATUSES);

// GET /client/orders?status=Pending|InProgress|Completed
exports.index = async (req, res) => {
  const status = STATUS_OPTIONS.includes(req.query.status) ? req.query.status : '';
  const filter = { client: req.session.user.id, ...(status && { status }) };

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

  res.render('client/orders/index', {
    title: 'Mis pedidos',
    items,
    statusOptions: [{ value: '', label: 'Todos' }, ...STATUS_OPTIONS.map((s) => ({ value: s, label: statusInfo(s).label }))].map((o) => ({
      ...o,
      selected: o.value === status,
    })),
  });
};

// GET /client/orders/:id
exports.detail = async (req, res) => {
  const { id } = req.params;
  // Se filtra por cliente: un pedido ajeno responde como si no existiera
  const order = mongoose.isValidObjectId(id)
    ? await Order.findOne({ _id: id, client: req.session.user.id }).populate('commerce', 'name logo').lean()
    : null;
  if (!order) throw new AppError(404, 'El pedido no existe');

  res.render('client/orders/detail', {
    title: 'Detalle del pedido',
    order: {
      id: String(order._id),
      commerceName: order.commerce ? order.commerce.name : 'Comercio',
      logo: order.commerce && order.commerce.logo,
      status: statusInfo(order.status),
      createdAt: order.createdAt,
      items: order.items,
      subtotal: order.subtotal,
      itbis: order.itbis,
      itbisAmount: order.itbisAmount,
      total: order.total,
      address: order.addressSnapshot,
    },
  });
};
