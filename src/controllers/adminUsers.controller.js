const mongoose = require('mongoose');
const User = require('../models/User');
const Role = require('../models/Role');
const { ROLES } = require('../utils/constants');

// Nombres de los campos del modelo Order (Perla) que apuntan al cliente y al delivery.
// ACORDAR con Perla: si usa otros nombres o otro estado, se cambian aquí.
const ORDER_FIELDS = { client: 'client', delivery: 'delivery' };
const DELIVERED_STATUS = 'Completed';

// El modelo Order lo crea Perla. Mientras no exista, las cantidades salen en 0.
const getOrderModel = () => {
  try {
    return require('../models/Order');
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND' && err.message.split('\n')[0].includes('../models/Order')) return null;
    throw err;
  }
};

// Devuelve { "<userId>": cantidad } para los usuarios del listado
const countOrders = async (field, userIds, extraMatch = {}) => {
  const Order = getOrderModel();
  if (!Order || userIds.length === 0) return {};
  const rows = await Order.aggregate([
    { $match: { [field]: { $in: userIds }, ...extraMatch } },
    { $group: { _id: `$${field}`, total: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.total]));
};

// Configuración de cada listado (clientes y delivery usan la misma vista)
const SECTIONS = {
  clients: {
    role: ROLES.CLIENT,
    title: 'Clientes',
    countLabel: 'Pedidos realizados',
    count: (ids) => countOrders(ORDER_FIELDS.client, ids),
  },
  deliveries: {
    role: ROLES.DELIVERY,
    title: 'Delivery',
    countLabel: 'Pedidos entregados',
    count: (ids) => countOrders(ORDER_FIELDS.delivery, ids, { status: DELIVERED_STATUS }),
  },
};

// GET /admin/clients  y  GET /admin/deliveries
const list = (key) => async (req, res) => {
  const s = SECTIONS[key];
  const role = await Role.findOne({ name: s.role });
  const users = await User.find({ role: role._id }).sort({ createdAt: -1 });
  const counts = await s.count(users.map((u) => u._id));

  const items = users.map((u) => ({
    id: u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    phone: u.phone,
    email: u.email,
    isActive: u.isActive,
    count: counts[u.id] || 0,
  }));

  res.render('users/list', { title: s.title, countLabel: s.countLabel, base: key, items });
};

// POST /admin/clients/:id/status  y  POST /admin/deliveries/:id/status
const setStatus = (key) => async (req, res) => {
  const s = SECTIONS[key];
  const back = `/admin/${key}`;

  const role = await Role.findOne({ name: s.role });
  const user = mongoose.isValidObjectId(req.params.id)
    ? await User.findOne({ _id: req.params.id, role: role._id })
    : null;
  if (!user) {
    req.flash('error', 'Usuario no encontrado');
    return res.redirect(back);
  }

  user.isActive = req.body.isActive === 'true';
  await user.save();

  req.flash('success', `Usuario ${user.isActive ? 'activado' : 'inactivado'}`);
  res.redirect(back);
};

module.exports = {
  listClients: list('clients'),
  listDeliveries: list('deliveries'),
  setClientStatus: setStatus('clients'),
  setDeliveryStatus: setStatus('deliveries'),
};