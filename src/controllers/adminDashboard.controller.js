const Order = require('../models/Order');
const Product = require('../models/Product');
const Role = require('../models/Role');
const User = require('../models/User');
const { ROLES } = require('../utils/constants');

// Republica Dominicana es UTC-4 todo el año. "Hoy" = 00:00 a 24:00 hora dominicana.
const DR_OFFSET_MS = 4 * 60 * 60 * 1000;
const todayRange = () => {
  const local = new Date(Date.now() - DR_OFFSET_MS);
  const start = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) + DR_OFFSET_MS);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
};

// GET /admin/home
exports.home = async (_req, res) => {
  const { start, end } = todayRange();
  const roles = await Role.find({ name: { $in: [ROLES.COMMERCE, ROLES.CLIENT, ROLES.DELIVERY] } });
  const nameById = new Map(roles.map((r) => [String(r._id), r.name]));

  const [ordersTotal, ordersToday, productsTotal, userRows] = await Promise.all([
    Order.countDocuments({}),
    Order.countDocuments({ createdAt: { $gte: start, $lt: end } }),
    Product.countDocuments({}),
    User.aggregate([
      { $match: { role: { $in: roles.map((r) => r._id) } } },
      { $group: { _id: { role: '$role', active: '$isActive' }, n: { $sum: 1 } } },
    ]),
  ]);

  const counts = (roleName) => {
    const out = { active: 0, inactive: 0 };
    for (const r of userRows) {
      if (nameById.get(String(r._id.role)) !== roleName) continue;
      out[r._id.active ? 'active' : 'inactive'] += r.n;
    }
    return out;
  };

  res.render('admin/dashboard', {
    title: 'Dashboard',
    stats: {
      orders: { total: ordersTotal, today: ordersToday },
      commerces: counts(ROLES.COMMERCE),
      clients: counts(ROLES.CLIENT),
      deliveries: counts(ROLES.DELIVERY),
      products: productsTotal,
    },
  });
};
