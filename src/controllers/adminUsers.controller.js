const mongoose = require('mongoose');
const User = require('../models/User');
const Role = require('../models/Role');
const Commerce = require('../models/Commerce');
const { ROLES } = require('../utils/constants');

// Nombres de los campos del modelo Order (Perla) que apuntan al cliente, al delivery y al comercio.
// ACORDAR con Perla: si usa otros nombres o otro estado, se cambian aquí.
// "commerce" debe guardar el _id del documento Commerce (no el del User).
const ORDER_FIELDS = { client: 'client', delivery: 'delivery', commerce: 'commerce' };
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

// Devuelve { "<id>": cantidad } para los ids del listado
const countOrders = async (field, ids, extraMatch = {}) => {
  const Order = getOrderModel();
  if (!Order || ids.length === 0) return {};
  const rows = await Order.aggregate([
    { $match: { [field]: { $in: ids }, ...extraMatch } },
    { $group: { _id: `$${field}`, total: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.total]));
};

// ---------- Clientes y delivery (misma vista) ----------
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

// ---------- Comercios ----------
// GET /admin/commerces
const listCommerces = async (_req, res) => {
  const commerces = (await Commerce.find().populate('user').sort({ createdAt: -1 })).filter((c) => c.user);
  const counts = await countOrders(ORDER_FIELDS.commerce, commerces.map((c) => c._id));

  const items = commerces.map((c) => ({
    id: c.id,
    name: c.name,
    logo: c.logo,
    phone: c.phone,
    openingTime: c.openingTime,
    closingTime: c.closingTime,
    email: c.user.email,
    isActive: c.user.isActive, // el estado vive en el usuario del comercio
    count: counts[c.id] || 0,
  }));

  res.render('users/commerces', { title: 'Comercios', items });
};

// POST /admin/commerces/:id/status   (:id es el id del Commerce)
const setCommerceStatus = async (req, res) => {
  const commerce = mongoose.isValidObjectId(req.params.id)
    ? await Commerce.findById(req.params.id).populate('user')
    : null;
  if (!commerce || !commerce.user) {
    req.flash('error', 'Comercio no encontrado');
    return res.redirect('/admin/commerces');
  }

  commerce.user.isActive = req.body.isActive === 'true';
  await commerce.user.save();

  req.flash('success', `Comercio ${commerce.user.isActive ? 'activado' : 'inactivado'}`);
  res.redirect('/admin/commerces');
};

module.exports = {
  listClients: list('clients'),
  listDeliveries: list('deliveries'),
  setClientStatus: setStatus('clients'),
  setDeliveryStatus: setStatus('deliveries'),
  listCommerces,
  setCommerceStatus,
};