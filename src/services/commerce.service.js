const mongoose = require('mongoose');
const User = require('../models/User');
const Role = require('../models/Role');
const Commerce = require('../models/Commerce');
const { ROLES } = require('../utils/constants');

// El estado de un comercio vive en su usuario (User.isActive), igual que en los listados de Yailyn.
const getActiveCommerceUserIds = async () => {
  const role = await Role.findOne({ name: ROLES.COMMERCE });
  return role ? User.distinct('_id', { role: role._id, isActive: true }) : [];
};

// Devuelve el comercio (lean) solo si existe y su usuario esta activo
const findActiveCommerce = async (id) => {
  if (!mongoose.isValidObjectId(id)) return null;
  const commerce = await Commerce.findById(id).populate('user', 'isActive').lean();
  return commerce && commerce.user && commerce.user.isActive ? commerce : null;
};

module.exports = { getActiveCommerceUserIds, findActiveCommerce };
